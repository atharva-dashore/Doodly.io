import { GameState } from "./gameState";
import { PublicRoomSettings } from "./settings";

export interface PublicPlayer {
    id: string;
    username: string;
    score: number;
    isHost: boolean;
    isDrawer: boolean;
    isReady: boolean;
    /** False while the player is inside their reconnect grace period. */
    isConnected: boolean;
}

export interface PublicRoom {
    roomCode: string;
    /** Player id of the host (a stable player id, not a socket id). */
    hostId: string;

    players: PublicPlayer[];
    maxPlayers: number;
    /** Private rooms are join-by-code only; public rooms are matched by Quick Join. */
    isPrivate: boolean;
    allowMidGameJoin: boolean;
    settings: PublicRoomSettings;

    isGameStarted: boolean;
    gameState: GameState;

    currentRound: number;
    maxRounds: number;

    currentTurn: number;
    currentDrawerIndex: number;
    currentDrawerId?: string;
    drawerOrder: string[];

    /**
     * The word as this viewer may see it: in full for the drawer, players who
     * guessed it, and at turn/game end; otherwise masked ("P _ z _ a"), with
     * hint letters filled in as they're revealed.
     */
    currentWord?: string;
    /**
     * Same word, one entry per character: a letter, "_" for a hidden letter,
     * or a space/punctuation mark. Easier to render than the masked string.
     */
    wordHint?: string[];
    /** Only populated for the current drawer during word selection. */
    wordOptions?: string[];

    guessedPlayerIds: string[];
    /** Public rooms: who has voted to kick whom (target id → voter ids). */
    voteKicks: Record<string, string[]>;
    /** Points each player earned this turn (guessers and drawer), by player id. */
    turnScores: Record<string, number>;

    turnDuration: number;
    wordSelectionDuration: number;
    remainingTime: number;
    /** Total length (seconds) of the current timed phase — the timer bar's 100%. */
    phaseDuration: number;
    phaseEndsAt: number | null;
}
