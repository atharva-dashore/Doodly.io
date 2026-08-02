import { Server } from "socket.io";
import { EVENTS } from "../../shared/event";
import { GameManager } from "../managers/GameManager";
import { RoomManager } from "../managers/RoomManager";
import { TimerManager } from "../managers/TimerManager";
import { Room } from "../types/room";
import { serializeRoom } from "./serializeRoom";

export function emitRoomState(io: Server, room: Room): void {
    const sockets = io.sockets.adapter.rooms.get(room.roomCode);

    if (!sockets) {
        return;
    }

    for (const socketId of sockets) {
        io.to(socketId).emit(EVENTS.ROOM_STATE, {
            room: serializeRoom(room, { viewerId: socketId }),
        });
    }
}

export function emitRoomStateToSocket(
    io: Server,
    socketId: string,
    room: Room
): void {
    io.to(socketId).emit(EVENTS.ROOM_STATE, {
        room: serializeRoom(room, { viewerId: socketId }),
    });
}

export function schedulePhaseTimer(
    io: Server,
    roomManager: RoomManager,
    gameManager: GameManager,
    timerManager: TimerManager,
    room: Room
): void {
    timerManager.clear(room.roomCode);

    if (!room.phaseEndsAt) {
        return;
    }

    const delayMs = room.phaseEndsAt - Date.now();

    timerManager.schedule(room.roomCode, Math.max(0, delayMs), () => {
        const currentRoom = roomManager.getRoom(room.roomCode);

        if (!currentRoom) {
            return;
        }

        const result = gameManager.handlePhaseTimeout(currentRoom);

        if (!result.success || !result.data) {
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
