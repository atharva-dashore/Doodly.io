export const GAME_STATE = {
    LOBBY: "LOBBY",
    WORD_SELECTION: "WORD_SELECTION",
    DRAWING: "DRAWING",
    TURN_END: "TURN_END",
    GAME_OVER: "GAME_OVER",
} as const;

export type GameState = (typeof GAME_STATE)[keyof typeof GAME_STATE];

/** Phases where a game is actively running (players take turns). */
const IN_PROGRESS_STATES: ReadonlySet<GameState> = new Set([
    GAME_STATE.WORD_SELECTION,
    GAME_STATE.DRAWING,
    GAME_STATE.TURN_END,
]);

export function isGameInProgress(gameState: GameState): boolean {
    return IN_PROGRESS_STATES.has(gameState);
}
