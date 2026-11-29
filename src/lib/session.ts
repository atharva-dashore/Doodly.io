/**
 * The seat this tab holds, saved so a refresh can reclaim it.
 *
 * sessionStorage (not localStorage) on purpose: it survives a refresh but
 * is per-tab, so two tabs are two separate players. Every access is guarded
 * — storage can be unavailable (private mode, blocked site data).
 */
export interface StoredSession {
    token: string;
    playerId: string;
    roomCode: string;
}

const KEY = "doodly:session";

export function saveSession(session: StoredSession): void {
    try {
        sessionStorage.setItem(KEY, JSON.stringify(session));
    } catch {
        // Without storage the game still works; a refresh just won't resume.
    }
}

export function loadSession(): StoredSession | null {
    try {
        const raw = sessionStorage.getItem(KEY);
        if (!raw) return null;

        const parsed = JSON.parse(raw) as Partial<StoredSession>;

        if (
            typeof parsed.token === "string" &&
            typeof parsed.playerId === "string" &&
            typeof parsed.roomCode === "string"
        ) {
            return parsed as StoredSession;
        }
    } catch {
        // Corrupt or unavailable — treat as no session.
    }

    return null;
}

export function clearSession(): void {
    try {
        sessionStorage.removeItem(KEY);
    } catch {
        // Nothing to clear.
    }
}
