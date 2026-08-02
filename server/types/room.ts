import { GameState } from "../../shared/gameState";
import { Player } from "./player";

export interface Room {
    roomCode: string;
    hostSocketId: string;

    players: Map<string, Player>;
    maxPlayers: number;
    allowMidGameJoin: boolean;

    createdAt: Date;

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
