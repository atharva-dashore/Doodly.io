import { Server, Socket } from "socket.io";
import { EVENTS } from "../../shared/event";
import { isGameInProgress } from "../../shared/gameState";
import { GameManager } from "../managers/GameManager";
import { RoomManager } from "../managers/RoomManager";
import { TimerManager } from "../managers/TimerManager";
import { Room } from "../types/room";
import { createLogger } from "./logger";
import { serializeRoom } from "./serializeRoom";

const log = createLogger("timer");

/** The player a socket currently speaks for (set when it takes a seat). */
export function getSocketPlayerId(socket: Socket): string | undefined {
    return socket.data.playerId as string | undefined;
}

/** Sends each socket in the room its own view (drawer sees the word, others don't). */
export function emitRoomState(io: Server, room: Room): void {
    const socketIds = io.sockets.adapter.rooms.get(room.roomCode);

    if (!socketIds) {
        return;
    }

    for (const socketId of socketIds) {
        const socket = io.sockets.sockets.get(socketId);

        if (socket) {
            emitRoomStateToSocket(socket, room);
        }
    }
}

export function emitRoomStateToSocket(socket: Socket, room: Room): void {
    socket.emit(EVENTS.ROOM_STATE, {
        room: serializeRoom(room, { viewerId: getSocketPlayerId(socket) }),
    });
}

/**
 * (Re)schedules the room's single timer for its next event — a hint reveal
 * or the end of the phase — and keeps chaining: each firing updates the
 * game, broadcasts, and schedules the next event. LOBBY has none, which
 * ends the chain.
 */
export function schedulePhaseTimer(
    io: Server,
    roomManager: RoomManager,
    gameManager: GameManager,
    timerManager: TimerManager,
    room: Room
): void {
    timerManager.clear(room.roomCode);

    const nextAt = gameManager.getNextTimerAt(room);

    if (!nextAt) {
        return;
    }

    const delayMs = nextAt - Date.now();

    timerManager.schedule(room.roomCode, Math.max(0, delayMs), () => {
        const currentRoom = roomManager.getRoom(room.roomCode);

        if (!currentRoom) {
            return;
        }

        let result;

        try {
            result = gameManager.handleTimer(currentRoom);
        } catch (error) {
            log.error(`timer handler failed in room ${currentRoom.roomCode}`, error);
            result = { success: false };
        }

        if (!result.success || !result.data) {
            // Never leave a running game without a timer — that freezes the
            // room for everyone. End the game cleanly instead.
            if (isGameInProgress(currentRoom.gameState)) {
                log.error(
                    `room ${currentRoom.roomCode} could not advance from ${currentRoom.gameState}; ending game`
                );
                result = gameManager.endGame(currentRoom);
            } else {
                return;
            }
        }

        if (!result.data) {
            return;
        }

        emitRoomState(io, result.data);
        schedulePhaseTimer(
            io,
            roomManager,
            gameManager,
            timerManager,
            result.data
        );
    });
}
