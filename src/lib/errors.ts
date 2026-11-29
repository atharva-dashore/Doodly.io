import {
    CHAT_ERRORS,
    GAME_ERRORS,
    REQUEST_ERRORS,
    ROOM_ERRORS,
    SETTINGS_ERRORS,
    USERNAME_ERRORS,
} from "../../shared/error";
import { CHAT_CONFIG } from "../../shared/chat";
import { USERNAME_RULES } from "../../shared/validation";

/**
 * Server error codes → what a player reads. Each names the problem and, where
 * there is one, the way out. Never show a raw code.
 */
const MESSAGES: Record<string, string> = {
    [REQUEST_ERRORS.INVALID_PAYLOAD]: "That didn't go through. Try again.",
    [REQUEST_ERRORS.RATE_LIMITED]: "Easy — you're going too fast. Wait a second and try again.",
    [REQUEST_ERRORS.INTERNAL_ERROR]: "Something broke on our side. Try again in a moment.",

    [ROOM_ERRORS.ROOM_NOT_FOUND]: "That room doesn't exist anymore. Check the code or start a new one.",
    [ROOM_ERRORS.ROOM_FULL]: "That room is full. Try Quick Play or another code.",
    [ROOM_ERRORS.INVALID_ROOM_CODE]: "Room codes are 6 letters or numbers.",
    [ROOM_ERRORS.GAME_ALREADY_STARTED]: "That game already started and isn't letting new players in. Try another room.",
    [ROOM_ERRORS.USERNAME_TAKEN]: "Someone in that room already has that name. Pick another.",
    [ROOM_ERRORS.PLAYER_NOT_FOUND]: "You're not in this room anymore.",
    [ROOM_ERRORS.ALREADY_IN_ROOM]: "You're already in a room in this tab.",
    [ROOM_ERRORS.NOT_HOST]: "Only the host can do that.",
    [ROOM_ERRORS.NOT_ENOUGH_PLAYERS]: "You need at least 2 players to start.",
    [ROOM_ERRORS.PLAYERS_NOT_READY]: "Everyone has to be ready before the game can start.",
    [ROOM_ERRORS.NO_AVAILABLE_ROOM]: "No open rooms right now. Make one and share the link.",

    [USERNAME_ERRORS.USERNAME_REQUIRED]: "Type a name first.",
    [USERNAME_ERRORS.USERNAME_TOO_LONG]: `Names can be up to ${USERNAME_RULES.MAX_LENGTH} characters.`,
    [USERNAME_ERRORS.USERNAME_RESERVED]: "That name is reserved. Pick another.",
    [USERNAME_ERRORS.USERNAME_INAPPROPRIATE]: "That name isn't allowed. Pick another.",

    // GAME_ERRORS.NOT_ENOUGH_PLAYERS shares ROOM_ERRORS' code, covered above.
    [GAME_ERRORS.INVALID_DRAWER]: "It's not your turn to draw.",
    [GAME_ERRORS.INVALID_GAME_STATE]: "You can't do that right now.",
    [GAME_ERRORS.NOT_DRAWER]: "Only the drawer can do that.",
    [GAME_ERRORS.INVALID_WORD]: "Pick one of the words on offer.",
    [GAME_ERRORS.NO_WORD_OPTIONS]: "No words to pick from. The next turn will start shortly.",
    [GAME_ERRORS.GAME_NOT_STARTED]: "The game hasn't started yet.",
    [GAME_ERRORS.CANVAS_FULL]: "The canvas is full for this turn.",

    [SETTINGS_ERRORS.INVALID_SETTING]: "One of those settings is out of range.",
    [SETTINGS_ERRORS.NOT_ENOUGH_CUSTOM_WORDS]: "Add at least 5 custom words to use custom words only.",
    [SETTINGS_ERRORS.MAX_PLAYERS_TOO_LOW]: "Max players can't be lower than the number of people already here.",
    [SETTINGS_ERRORS.CANNOT_KICK_SELF]: "You can't kick yourself.",
    [SETTINGS_ERRORS.VOTE_KICK_UNAVAILABLE]: "Vote-kick is only for public rooms — here the host decides.",

    [CHAT_ERRORS.EMPTY_MESSAGE]: "Type something first.",
    [CHAT_ERRORS.MESSAGE_TOO_LONG]: `Keep it under ${CHAT_CONFIG.MAX_MESSAGE_LENGTH} characters.`,
};

const FALLBACK = "Something went wrong. Try again.";

/** A player-facing sentence for a server error code (or an already-friendly message). */
export function friendlyError(codeOrMessage: string | null | undefined): string {
    if (!codeOrMessage) {
        return FALLBACK;
    }

    if (MESSAGES[codeOrMessage]) {
        return MESSAGES[codeOrMessage];
    }

    // Already a sentence (client-side validation) — pass it through.
    return /\s/.test(codeOrMessage) ? codeOrMessage : FALLBACK;
}
