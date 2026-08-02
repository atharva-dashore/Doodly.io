export const GAME_CONFIG = {
    MAX_PLAYERS: 8,
    MAX_ROUNDS: 3,
    ROOM_CODE_LENGTH: 6,

    /** Seconds the drawer has to pick a word. */
    WORD_SELECTION_DURATION: 15,
    /** Seconds per drawing turn. */
    TURN_DURATION: 80,
    /** Seconds to show results before the next turn. */
    TURN_END_DELAY: 5,
    /** Seconds before returning to lobby after game over. */
    GAME_OVER_DELAY: 10,

    /** Points awarded for a correct guess made right at the last moment. */
    MIN_GUESS_POINTS: 50,
    /** Points awarded for a correct guess made immediately after the word is chosen. */
    MAX_GUESS_POINTS: 100,
    /** Points the drawer earns for each player that guesses correctly. */
    DRAWER_POINTS_PER_GUESS: 25,
} as const;