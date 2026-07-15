import { Player } from "./player";

export interface Room {
    roomCode: string;
    hostSocketId: string;

    players: Map<string, Player>;

    isGameStarted: boolean;

    currentDrawerSocketId?: string;
    currentWord?: string;

    currentRound: number;
    maxRounds: number;

    createdAt: Date;
}