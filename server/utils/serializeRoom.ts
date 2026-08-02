import { PublicRoom } from "../../shared/room";
import { Room } from "../types/room";

export interface SerializeRoomOptions {
    /** Viewer socket id — used to reveal drawer-only fields. */
    viewerId?: string;
}

function maskWord(word: string): string {
    return word
        .split("")
        .map((char) => (char === " " ? " " : "_"))
        .join(" ");
}

export function serializeRoom(
    room: Room,
    options: SerializeRoomOptions = {}
): PublicRoom {
    const viewerId = options.viewerId;
    const isDrawer = viewerId !== undefined && viewerId === room.currentDrawerId;
    const showWord =
        isDrawer ||
        room.gameState === "TURN_END" ||
        room.gameState === "GAME_OVER";

    return {
        roomCode: room.roomCode,
        hostSocketId: room.hostSocketId,
        players: [...room.players.values()],
        maxPlayers: room.maxPlayers,
        allowMidGameJoin: room.allowMidGameJoin,
        isGameStarted: room.isGameStarted,
        gameState: room.gameState,
        currentRound: room.currentRound,
        maxRounds: room.maxRounds,
        currentTurn: room.currentTurn,
        currentDrawerIndex: room.currentDrawerIndex,
        currentDrawerId: room.currentDrawerId,
        drawerOrder: [...room.drawerOrder],
        currentWord:
            room.currentWord && showWord
                ? room.currentWord
                : room.currentWord
                  ? maskWord(room.currentWord)
                  : undefined,
        wordOptions: isDrawer ? [...room.wordOptions] : undefined,
        guessedPlayerIds: [...room.guessedPlayerIds],
        turnDuration: room.turnDuration,
        wordSelectionDuration: room.wordSelectionDuration,
        remainingTime: room.remainingTime,
        phaseEndsAt: room.phaseEndsAt,
    };
}

/** Broadcast-safe payload — never includes secrets. */
export function serializeRoomForBroadcast(room: Room): PublicRoom {
    return serializeRoom(room);
}
