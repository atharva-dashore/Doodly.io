import { GameState } from "../../shared/gameState";
import { RoomSettings } from "../../shared/settings";
import { Player } from "./player";

/** Choices the creator makes at room-creation time. */
export interface CreateRoomOptions {
    isPrivate: boolean;
    allowMidGameJoin: boolean;
}

export interface Room {
    roomCode: string;
    hostId: string;

    players: Map<string, Player>;
    isPrivate: boolean;
    allowMidGameJoin: boolean;
    settings: RoomSettings;
    /** Public rooms only: target player id → ids of players voting to kick them. */
    voteKicks: Map<string, Set<string>>;

    createdAt: Date;

    isGameStarted: boolean;
    gameState: GameState;

    currentRound: number;

    currentTurn: number;
    currentDrawerIndex: number;
    currentDrawerId?: string;
    drawerOrder: string[];

    currentWord?: string;
    wordOptions: string[];
    /** Words already drawn this game — not offered again until the game ends. */
    usedWords: Set<string>;

    guessedPlayerIds: Set<string>;
    /** Points earned this turn, by player id. */
    turnScores: Map<string, number>;

    /** Character indices of the current word revealed to guessers as hints. */
    revealedIndices: Set<number>;
    /** Timestamps (ms) of hints still to be revealed this turn, ascending. */
    hintSchedule: number[];

    wordSelectionDuration: number;
    remainingTime: number;
    phaseDuration: number;
    phaseEndsAt: number | null;
}
