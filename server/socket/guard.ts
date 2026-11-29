import { Socket } from "socket.io";
import { EVENTS } from "../../shared/event";
import { REQUEST_ERRORS, ROOM_ERRORS } from "../../shared/error";
import { RATE_LIMITS, RateLimitName } from "../config/rateLimits";
import { getSocketPlayerId } from "../utils/broadcastRoom";
import { createLogger } from "../utils/logger";
import { RateLimiter } from "../utils/rateLimiter";
import { PayloadParser } from "../validation/payloads";

export interface GuardOptions<T> {
    parse: PayloadParser<T>;
    rateLimit: RateLimitName;
    /**
     * Drop rejections without emitting an error back. Used for high-frequency
     * events (canvas strokes) where a rejection is an expected no-op.
     */
    silent?: boolean;
    /**
     * Only run for sockets that hold a seat; the handler then receives that
     * seat's stable player id (never the socket id, which changes on reconnect).
     */
    requirePlayer?: boolean;
}

/**
 * Registers a socket listener that is rate-limited, payload-validated and
 * exception-safe. The handler only ever receives a parsed, typed payload.
 */
export interface GuardedOn {
    <T>(
        event: string,
        options: GuardOptions<T> & { requirePlayer: true },
        handler: (data: T, playerId: string) => void
    ): void;
    <T>(event: string, options: GuardOptions<T>, handler: (data: T) => void): void;
}

const log = createLogger("socket");

export function createGuardedOn(
    socket: Socket,
    limiter: RateLimiter
): GuardedOn {
    return (<T>(
        event: string,
        { parse, rateLimit, silent = false, requirePlayer = false }: GuardOptions<T>,
        handler: (data: T, playerId: string) => void
    ) => {
        const reject = (error: string) => {
            if (!silent) {
                socket.emit(EVENTS.ERROR, { success: false, error });
            }
        };

        socket.on(event, (payload: unknown) => {
            // Rate limit before parsing so a flood of junk costs almost nothing.
            const decision = limiter.consume(rateLimit, RATE_LIMITS[rateLimit]);

            if (!decision.allowed) {
                if (decision.shouldNotify) {
                    reject(REQUEST_ERRORS.RATE_LIMITED);
                }
                return;
            }

            try {
                const parsed = parse(payload);

                if (!parsed.success || parsed.data == null) {
                    reject(parsed.error ?? REQUEST_ERRORS.INVALID_PAYLOAD);
                    return;
                }

                const playerId = getSocketPlayerId(socket);

                if (requirePlayer && !playerId) {
                    reject(ROOM_ERRORS.PLAYER_NOT_FOUND);
                    return;
                }

                handler(parsed.data, playerId ?? "");
            } catch (error) {
                log.error(`"${event}" handler failed`, error);
                reject(REQUEST_ERRORS.INTERNAL_ERROR);
            }
        });
    }) as GuardedOn;
}
