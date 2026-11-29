export const GAME_CONFIG = {
    /** A game needs at least this many players to start — and to keep going. */
    MIN_PLAYERS: 2,
    ROOM_CODE_LENGTH: 6,
    // Max players, rounds and turn length are per-room — see shared/settings.ts.

    /** Seconds the drawer has to pick a word. */
    WORD_SELECTION_DURATION: 15,
    /** Seconds to show results before the next turn. */
    TURN_END_DELAY: 5,
    /** Seconds the final scoreboard shows before the room returns to the lobby. */
    GAME_OVER_DELAY: 10,

    /** Seconds a disconnected player keeps their seat before being removed. */
    RECONNECT_GRACE_PERIOD: 30,

    /** Points awarded for a correct guess made right at the last moment. */
    MIN_GUESS_POINTS: 50,
    /** Points awarded for a correct guess made immediately after the word is chosen. */
    MAX_GUESS_POINTS: 100,
    /** Points the drawer earns for each player that guesses correctly. */
    DRAWER_POINTS_PER_GUESS: 25,
} as const;
