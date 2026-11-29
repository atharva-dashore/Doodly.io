import { RateLimitRule } from "../utils/rateLimiter";

/**
 * Per-socket token buckets. `capacity` is the burst size, `refillPerSecond`
 * the sustained rate. Events sharing a rule share one bucket.
 */
export const RATE_LIMITS = {
    /** create-room / join-room / quick-join */
    ROOM_ACTION: { capacity: 5, refillPerSecond: 0.5 },
    /** get-room (also fired on every tab refocus) */
    SYNC: { capacity: 10, refillPerSecond: 2 },
    /** toggle-ready / start-game / select-word / leave-room */
    LOBBY_ACTION: { capacity: 10, refillPerSecond: 2 },
    CHAT: { capacity: 6, refillPerSecond: 1.5 },
    /** start/draw/end-stroke — pointer events on 120Hz+ displays */
    STROKE: { capacity: 300, refillPerSecond: 150 },
    CANVAS_CLEAR: { capacity: 3, refillPerSecond: 0.5 },
} as const satisfies Record<string, RateLimitRule>;

export type RateLimitName = keyof typeof RATE_LIMITS;
