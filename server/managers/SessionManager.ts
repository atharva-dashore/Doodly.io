import { randomBytes, randomUUID } from "crypto";

export interface Session {
    /** Secret — whoever presents it gets this seat. Only ever sent to its owner. */
    token: string;
    /** Public, stable player id (visible to everyone in the room). */
    playerId: string;
    roomCode: string;
}

/**
 * Seats survive reconnects: each player gets a stable id plus a secret
 * session token. This tracks which socket currently holds each seat and the
 * grace-period timers that remove players who don't come back.
 */
export class SessionManager {
    private byToken = new Map<string, Session>();
    private byPlayer = new Map<string, Session>();
    private socketByPlayer = new Map<string, string>();
    private removalTimers = new Map<string, NodeJS.Timeout>();

    newPlayerId(): string {
        return randomUUID();
    }

    create(playerId: string, roomCode: string): Session {
        this.delete(playerId);

        const session: Session = {
            token: randomBytes(32).toString("base64url"),
            playerId,
            roomCode,
        };

        this.byToken.set(session.token, session);
        this.byPlayer.set(playerId, session);

        return session;
    }

    findByToken(token: string): Session | undefined {
        return this.byToken.get(token);
    }

    /** Forgets a player entirely: session, socket binding and any pending removal. */
    delete(playerId: string): void {
        const session = this.byPlayer.get(playerId);

        if (session) {
            this.byToken.delete(session.token);
            this.byPlayer.delete(playerId);
        }

        this.socketByPlayer.delete(playerId);
        this.cancelRemoval(playerId);
    }

    bindSocket(playerId: string, socketId: string): void {
        this.socketByPlayer.set(playerId, socketId);
    }

    getSocketId(playerId: string): string | undefined {
        return this.socketByPlayer.get(playerId);
    }

    /** Unbinds only if `socketId` still holds the seat (a newer socket may have taken it). */
    unbindSocket(playerId: string, socketId: string): boolean {
        if (this.socketByPlayer.get(playerId) !== socketId) {
            return false;
        }

        this.socketByPlayer.delete(playerId);
        return true;
    }

    scheduleRemoval(playerId: string, delayMs: number, onExpire: () => void): void {
        this.cancelRemoval(playerId);

        const timer = setTimeout(() => {
            this.removalTimers.delete(playerId);
            onExpire();
        }, delayMs);

        this.removalTimers.set(playerId, timer);
    }

    cancelRemoval(playerId: string): void {
        const timer = this.removalTimers.get(playerId);

        if (timer) {
            clearTimeout(timer);
            this.removalTimers.delete(playerId);
        }
    }
}
