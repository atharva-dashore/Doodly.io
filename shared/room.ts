import { GameState } from "./gameState";

export interface PublicPlayer {
    id: string;
    username: string;
    score: number;
    isHost: boolean;
    isDrawer: boolean;
    isReady: boolean;
}

export interface PublicRoom {
    roomCode: string;
    hostSocketId: string;

    players: PublicPlayer[];
    maxPlayers: number;
    allowMidGameJoin: boolean;

    isGameStarted: boolean;
    gameState: GameState;

    currentRound: number;
    maxRounds: number;

    currentTurn: number;
    currentDrawerIndex: number;
    currentDrawerId?: string;
    drawerOrder: string[];

    /** Masked word hint for guessers; full word only for the drawer. */
    currentWord?: string;
    /** Only populated for the current drawer during word selection. */
    wordOptions?: string[];

    guessedPlayerIds: string[];

    turnDuration: number;
    wordSelectionDuration: number;
    remainingTime: number;
    phaseEndsAt: number | null;
}
