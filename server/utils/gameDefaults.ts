import { GAME_CONFIG } from "../../shared/game";
import { GAME_STATE } from "../../shared/gameState";
import { Room } from "../types/room";

export function createInitialGameFields(
    maxRounds: number = GAME_CONFIG.MAX_ROUNDS
): Pick<
    Room,
    | "isGameStarted"
    | "gameState"
    | "currentRound"
    | "maxRounds"
    | "currentTurn"
    | "currentDrawerIndex"
    | "currentDrawerId"
    | "drawerOrder"
    | "currentWord"
    | "wordOptions"
    | "guessedPlayerIds"
    | "turnDuration"
    | "wordSelectionDuration"
    | "remainingTime"
    | "phaseEndsAt"
> {
    return {
        isGameStarted: false,
        gameState: GAME_STATE.LOBBY,
        currentRound: 1,
        maxRounds,
        currentTurn: 0,
        currentDrawerIndex: 0,
        currentDrawerId: undefined,
        drawerOrder: [],
        currentWord: undefined,
        wordOptions: [],
        guessedPlayerIds: new Set<string>(),
        turnDuration: GAME_CONFIG.TURN_DURATION,
        wordSelectionDuration: GAME_CONFIG.WORD_SELECTION_DURATION,
        remainingTime: 0,
        phaseEndsAt: null,
    };
}

/** Resets per-turn fields while keeping round / score state intact. */
export function resetTurnFields(room: Room): void {
    room.currentWord = undefined;
    room.wordOptions = [];
    room.guessedPlayerIds.clear();
    room.remainingTime = 0;
    room.phaseEndsAt = null;
}
