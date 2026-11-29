import { USERNAME_ERRORS } from "./error";
import { GAME_CONFIG } from "./game";
import { Result } from "./result";

export const USERNAME_RULES = {
    MIN_LENGTH: 1,
    MAX_LENGTH: 20,
} as const;

/** Names that could be mistaken for the game itself in chat. Compared case-insensitively. */
const RESERVED_USERNAMES = new Set(["system", "server", "admin", "moderator"]);

/**
 * Control characters, soft hyphen, zero-width spaces/marks, bidi overrides
 * and BOM — invisible characters used to spoof names or break layouts.
 * Zero-width joiner (U+200D) is kept so multi-part emoji still render.
 */
const INVISIBLE_CHARS =
    /[\u0000-\u001F\u007F-\u009F­​‌‎‏‪-‮⁠-⁤⁦-⁩﻿]/g;

/** Unicode-normalizes, strips invisible characters, collapses whitespace and trims. */
export function normalizeDisplayText(raw: string): string {
    return raw
        .normalize("NFKC")
        .replace(INVISIBLE_CHARS, "")
        .replace(/\s+/g, " ")
        .trim();
}

export function validateUsername(raw: unknown): Result<string> {
    if (typeof raw !== "string") {
        return { success: false, error: USERNAME_ERRORS.USERNAME_REQUIRED };
    }

    const username = normalizeDisplayText(raw);
    // Count code points, not UTF-16 units, so emoji count as one character.
    const length = [...username].length;

    if (length < USERNAME_RULES.MIN_LENGTH) {
        return { success: false, error: USERNAME_ERRORS.USERNAME_REQUIRED };
    }

    if (length > USERNAME_RULES.MAX_LENGTH) {
        return { success: false, error: USERNAME_ERRORS.USERNAME_TOO_LONG };
    }

    if (RESERVED_USERNAMES.has(username.toLowerCase())) {
        return { success: false, error: USERNAME_ERRORS.USERNAME_RESERVED };
    }

    return { success: true, data: username };
}

const ROOM_CODE_PATTERN = new RegExp(
    `^[A-Z0-9]{${GAME_CONFIG.ROOM_CODE_LENGTH}}$`
);

/** Returns the upper-cased room code, or null if it isn't a well-formed code. */
export function normalizeRoomCode(raw: unknown): string | null {
    if (typeof raw !== "string") {
        return null;
    }

    const roomCode = raw.trim().toUpperCase();

    return ROOM_CODE_PATTERN.test(roomCode) ? roomCode : null;
}
