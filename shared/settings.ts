/** Per-room game settings, chosen by the host in the lobby. */
export interface RoomSettings {
    maxRounds: number;
    /** Seconds per drawing turn. */
    turnDuration: number;
    /** How many words the drawer picks from. */
    wordOptionCount: number;
    maxPlayers: number;
    /** Letters revealed to guessers over the course of a turn. */
    hintCount: number;
    /** Host-supplied words, mixed into (or replacing) the built-in bank. */
    customWords: string[];
    customWordsOnly: boolean;
}

export const SETTINGS_LIMITS = {
    maxRounds: { min: 1, max: 10 },
    turnDuration: { min: 30, max: 240 },
    wordOptionCount: { min: 1, max: 5 },
    maxPlayers: { min: 2, max: 12 },
    hintCount: { min: 0, max: 5 },
    customWords: {
        maxCount: 250,
        minLength: 2,
        maxLength: 30,
        /** "Custom words only" needs at least this many to be playable. */
        minForCustomOnly: 5,
    },
} as const;

export const DEFAULT_ROOM_SETTINGS: Readonly<RoomSettings> = {
    maxRounds: 3,
    turnDuration: 80,
    wordOptionCount: 3,
    maxPlayers: 8,
    hintCount: 2,
    customWords: [],
    customWordsOnly: false,
};

/** Numeric settings, for range validation. */
export const NUMERIC_SETTINGS = [
    "maxRounds",
    "turnDuration",
    "wordOptionCount",
    "maxPlayers",
    "hintCount",
] as const;

/**
 * Settings as clients see them. Custom words are possible answers, so only
 * the host receives the list itself; everyone else just sees how many.
 */
export interface PublicRoomSettings extends Omit<RoomSettings, "customWords"> {
    customWordCount: number;
    customWords?: string[];
}
