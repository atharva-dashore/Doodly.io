import { CANVAS_CONFIG, STROKE_COLOR_PATTERN } from "../../shared/canvas";
import { REQUEST_ERRORS, ROOM_ERRORS } from "../../shared/error";
import { Result } from "../../shared/result";
import {
    normalizeDisplayText,
    normalizeRoomCode,
    validateUsername,
} from "../../shared/validation";
import {
    DrawStrokePayload,
    StartStrokePayload,
} from "../types/canvas";
import { SendMessagePayload } from "../types/chat";
import { JoinRoomPayload } from "../types/joinRoomPayLoad";
import { SETTINGS_ERRORS, USERNAME_ERRORS } from "../../shared/error";
import { NUMERIC_SETTINGS, RoomSettings, SETTINGS_LIMITS } from "../../shared/settings";
import { profanityFilter } from "../services/ProfanityFilter";

/**
 * Parsers turn an untrusted socket payload into a fresh, fully-typed object.
 * They never return the original object, so unknown extra fields can't leak
 * through to managers or get relayed to other clients.
 */
export type PayloadParser<T> = (payload: unknown) => Result<T>;

export interface RoomCodePayload {
    roomCode: string;
}

export interface UsernamePayload {
    username: string;
}

export interface CreateRoomPayload {
    username: string;
    isPrivate: boolean;
    allowMidGameJoin: boolean;
}

export interface ToggleReadyPayload {
    roomCode: string;
    isReady: boolean;
}

export interface SelectWordPayload {
    roomCode: string;
    word: string;
}

const MAX_WORD_LENGTH = 64;

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

function ok<T>(data: T): Result<T> {
    return { success: true, data };
}

function fail<T>(error: string = REQUEST_ERRORS.INVALID_PAYLOAD): Result<T> {
    return { success: false, error };
}

function isFiniteNumber(value: unknown): value is number {
    return typeof value === "number" && Number.isFinite(value);
}

function clamp(value: number, min: number, max: number): number {
    return Math.min(max, Math.max(min, value));
}

/** Shared username rules plus the server-only profanity check. */
function readUsername(value: unknown): Result<string> {
    const username = validateUsername(value);

    if (!username.success || !username.data) {
        return username;
    }

    if (profanityFilter.containsProfanity(username.data)) {
        return fail(USERNAME_ERRORS.USERNAME_INAPPROPRIATE);
    }

    return username;
}

/** Shared first step: payload is an object with a well-formed room code. */
function readRoomPayload(
    payload: unknown
): Result<{ record: Record<string, unknown>; roomCode: string }> {
    if (!isRecord(payload)) {
        return fail();
    }

    const roomCode = normalizeRoomCode(payload.roomCode);

    if (!roomCode) {
        return fail(ROOM_ERRORS.INVALID_ROOM_CODE);
    }

    return ok({ record: payload, roomCode });
}

/** Pointer positions slightly outside the canvas are normal; clamp instead of rejecting. */
function readPoint(
    record: Record<string, unknown>
): { x: number; y: number } | null {
    if (!isFiniteNumber(record.x) || !isFiniteNumber(record.y)) {
        return null;
    }

    return {
        x: clamp(record.x, 0, CANVAS_CONFIG.WIDTH),
        y: clamp(record.y, 0, CANVAS_CONFIG.HEIGHT),
    };
}

export const parseRoomCodePayload: PayloadParser<RoomCodePayload> = (
    payload
) => {
    const room = readRoomPayload(payload);

    if (!room.success || !room.data) {
        return fail(room.error);
    }

    return ok({ roomCode: room.data.roomCode });
};

export const parseUsernamePayload: PayloadParser<UsernamePayload> = (
    payload
) => {
    if (!isRecord(payload)) {
        return fail();
    }

    const username = readUsername(payload.username);

    if (!username.success || !username.data) {
        return fail(username.error);
    }

    return ok({ username: username.data });
};

/** Optional booleans default when absent but must be real booleans when present. */
function readOptionalBoolean(value: unknown, fallback: boolean): boolean | null {
    if (value === undefined) {
        return fallback;
    }

    return typeof value === "boolean" ? value : null;
}

export const parseCreateRoomPayload: PayloadParser<CreateRoomPayload> = (
    payload
) => {
    const base = parseUsernamePayload(payload);

    if (!base.success || !base.data) {
        return fail(base.error);
    }

    const record = payload as Record<string, unknown>;
    // The home page's "Create Room" card promises a private room.
    const isPrivate = readOptionalBoolean(record.isPrivate, true);
    const allowMidGameJoin = readOptionalBoolean(record.allowMidGameJoin, false);

    if (isPrivate === null || allowMidGameJoin === null) {
        return fail();
    }

    return ok({ username: base.data.username, isPrivate, allowMidGameJoin });
};

export const parseJoinRoomPayload: PayloadParser<JoinRoomPayload> = (
    payload
) => {
    const room = readRoomPayload(payload);

    if (!room.success || !room.data) {
        return fail(room.error);
    }

    const username = readUsername(room.data.record.username);

    if (!username.success || !username.data) {
        return fail(username.error);
    }

    return ok({ roomCode: room.data.roomCode, username: username.data });
};

export interface ResumeSessionPayload {
    roomCode: string;
    token: string;
}

/** Tokens are 43-char base64url strings; anything far off that is junk. */
const MAX_TOKEN_LENGTH = 128;

export const parseResumeSessionPayload: PayloadParser<ResumeSessionPayload> = (
    payload
) => {
    const room = readRoomPayload(payload);

    if (!room.success || !room.data) {
        return fail(room.error);
    }

    const { token } = room.data.record;

    if (typeof token !== "string" || !token || token.length > MAX_TOKEN_LENGTH) {
        return fail();
    }

    return ok({ roomCode: room.data.roomCode, token });
};

export interface UpdateSettingsPayload {
    roomCode: string;
    settings: Partial<RoomSettings>;
}

/**
 * Cleans a host's custom word list: normalized text, letters/digits/spaces/
 * hyphens/apostrophes only, length-limited, no profanity, no duplicates
 * (case-insensitive). Bad entries are dropped rather than failing the save.
 */
function cleanCustomWords(raw: unknown[]): string[] {
    const { minLength, maxLength } = SETTINGS_LIMITS.customWords;
    const seen = new Set<string>();
    const words: string[] = [];

    for (const entry of raw) {
        if (typeof entry !== "string") continue;

        const word = normalizeDisplayText(entry);
        const key = word.toLowerCase();

        if (
            word.length < minLength ||
            word.length > maxLength ||
            !/^[A-Za-z0-9][A-Za-z0-9 '\-]*$/.test(word) ||
            profanityFilter.containsProfanity(word) ||
            seen.has(key)
        ) {
            continue;
        }

        seen.add(key);
        words.push(word);
    }

    return words;
}

/** Every field is optional; whatever is present must be the right type and in range. */
export const parseUpdateSettingsPayload: PayloadParser<UpdateSettingsPayload> = (
    payload
) => {
    const room = readRoomPayload(payload);

    if (!room.success || !room.data) {
        return fail(room.error);
    }

    const input = room.data.record.settings;

    if (!isRecord(input)) {
        return fail();
    }

    const settings: Partial<RoomSettings> = {};

    for (const key of NUMERIC_SETTINGS) {
        const value = input[key];
        if (value === undefined) continue;

        const { min, max } = SETTINGS_LIMITS[key];

        if (!Number.isInteger(value) || (value as number) < min || (value as number) > max) {
            return fail(SETTINGS_ERRORS.INVALID_SETTING);
        }

        settings[key] = value as number;
    }

    if (input.customWordsOnly !== undefined) {
        if (typeof input.customWordsOnly !== "boolean") {
            return fail(SETTINGS_ERRORS.INVALID_SETTING);
        }
        settings.customWordsOnly = input.customWordsOnly;
    }

    if (input.customWords !== undefined) {
        if (
            !Array.isArray(input.customWords) ||
            input.customWords.length > SETTINGS_LIMITS.customWords.maxCount
        ) {
            return fail(SETTINGS_ERRORS.INVALID_SETTING);
        }
        settings.customWords = cleanCustomWords(input.customWords);
    }

    return ok({ roomCode: room.data.roomCode, settings });
};

/** Also used by vote-kick: same shape. */
export interface KickPlayerPayload {
    roomCode: string;
    playerId: string;
}

export const parseKickPlayerPayload: PayloadParser<KickPlayerPayload> = (
    payload
) => {
    const room = readRoomPayload(payload);

    if (!room.success || !room.data) {
        return fail(room.error);
    }

    const { playerId } = room.data.record;

    if (typeof playerId !== "string" || !playerId || playerId.length > 64) {
        return fail();
    }

    return ok({ roomCode: room.data.roomCode, playerId });
};

export const parseToggleReadyPayload: PayloadParser<ToggleReadyPayload> = (
    payload
) => {
    const room = readRoomPayload(payload);

    if (!room.success || !room.data) {
        return fail(room.error);
    }

    if (typeof room.data.record.isReady !== "boolean") {
        return fail();
    }

    return ok({
        roomCode: room.data.roomCode,
        isReady: room.data.record.isReady,
    });
};

export const parseSelectWordPayload: PayloadParser<SelectWordPayload> = (
    payload
) => {
    const room = readRoomPayload(payload);

    if (!room.success || !room.data) {
        return fail(room.error);
    }

    const { word } = room.data.record;

    if (typeof word !== "string" || word.length > MAX_WORD_LENGTH) {
        return fail();
    }

    return ok({ roomCode: room.data.roomCode, word });
};

/**
 * Only checks shape here; empty / too-long rules live in ChatManager so they
 * produce their specific CHAT_ERRORS codes.
 */
export const parseSendMessagePayload: PayloadParser<SendMessagePayload> = (
    payload
) => {
    const room = readRoomPayload(payload);

    if (!room.success || !room.data) {
        return fail(room.error);
    }

    const { message } = room.data.record;

    if (typeof message !== "string") {
        return fail();
    }

    return ok({
        roomCode: room.data.roomCode,
        message: normalizeDisplayText(message),
    });
};

export const parseStartStrokePayload: PayloadParser<StartStrokePayload> = (
    payload
) => {
    const room = readRoomPayload(payload);

    if (!room.success || !room.data) {
        return fail(room.error);
    }

    const { record, roomCode } = room.data;
    const point = readPoint(record);
    const { color, size } = record;

    if (
        !point ||
        typeof color !== "string" ||
        !STROKE_COLOR_PATTERN.test(color) ||
        !isFiniteNumber(size) ||
        size < CANVAS_CONFIG.MIN_BRUSH_SIZE ||
        size > CANVAS_CONFIG.MAX_BRUSH_SIZE
    ) {
        return fail();
    }

    return ok({ roomCode, ...point, color, size });
};

export const parseDrawStrokePayload: PayloadParser<DrawStrokePayload> = (
    payload
) => {
    const room = readRoomPayload(payload);

    if (!room.success || !room.data) {
        return fail(room.error);
    }

    const point = readPoint(room.data.record);

    if (!point) {
        return fail();
    }

    return ok({ roomCode: room.data.roomCode, ...point });
};
