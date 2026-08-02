import { GameState } from "../../shared/gameState";

/** Fields that belong to an active game session, separate from room lifecycle. */
export interface GameSession {
    isGameStarted: boolean;
    gameState: GameState;

    currentRound: number;
    maxRounds: number;

    currentTurn: number;
    currentDrawerIndex: number;
    currentDrawerId?: string;
    drawerOrder: string[];

    currentWord?: string;
    wordOptions: string[];

    guessedPlayerIds: Set<string>;

    turnDuration: number;
    wordSelectionDuration: number;
    remainingTime: number;
    phaseEndsAt: number | null;
}
