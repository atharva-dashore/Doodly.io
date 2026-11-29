import { GAME_CONFIG } from "../../shared/game";
import { GAME_STATE } from "../../shared/gameState";
import { Room } from "../types/room";

type GameFields = Pick<
    Room,
    | "isGameStarted"
    | "gameState"
    | "currentRound"
    | "currentTurn"
    | "currentDrawerIndex"
    | "currentDrawerId"
    | "drawerOrder"
    | "currentWord"
    | "wordOptions"
    | "usedWords"
    | "guessedPlayerIds"
    | "turnScores"
    | "revealedIndices"
    | "hintSchedule"
    | "wordSelectionDuration"
    | "remainingTime"
    | "phaseDuration"
    | "phaseEndsAt"
>;

/** Game-session fields for a new room, or one returning to the lobby. Settings are untouched. */
export function createInitialGameFields(): GameFields {
    return {
        isGameStarted: false,
        gameState: GAME_STATE.LOBBY,
        currentRound: 1,
        currentTurn: 0,
        currentDrawerIndex: 0,
        currentDrawerId: undefined,
        drawerOrder: [],
        currentWord: undefined,
        wordOptions: [],
        usedWords: new Set<string>(),
        guessedPlayerIds: new Set<string>(),
        turnScores: new Map<string, number>(),
        revealedIndices: new Set<number>(),
        hintSchedule: [],
        wordSelectionDuration: GAME_CONFIG.WORD_SELECTION_DURATION,
        remainingTime: 0,
        phaseDuration: 0,
        phaseEndsAt: null,
    };
}

/** Resets per-turn fields while keeping round / score state intact. */
export function resetTurnFields(room: Room): void {
    room.currentWord = undefined;
    room.wordOptions = [];
    room.guessedPlayerIds.clear();
    room.turnScores.clear();
    room.revealedIndices.clear();
    room.hintSchedule = [];
    room.remainingTime = 0;
    room.phaseDuration = 0;
    room.phaseEndsAt = null;
}
