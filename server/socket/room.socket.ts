import { Server, Socket } from "socket.io";
import { RoomManager } from "../managers/RoomManager";
import { TimerManager } from "../managers/TimerManager";
import { EVENTS } from "../../shared/event";
import { JoinRoomPayload } from "../types/joinRoomPayLoad";
import { createPlayer } from "../utils/createPlayer";
import { ROOM_ERRORS } from "../../shared/error";
import {
    emitRoomState,
    emitRoomStateToSocket,
} from "../utils/broadcastRoom";
import { serializeRoom } from "../utils/serializeRoom";

interface RoomSocketDeps {
    io: Server;
    socket: Socket;
    roomManager: RoomManager;
    timerManager: TimerManager;
}

export function registerRoomHandlers({
    io,
    socket,
    roomManager,
    timerManager,
}: RoomSocketDeps): void {
    socket.on("disconnect", () => {
        const roomCode = roomManager.getPlayerRoom(socket.id);

        if (!roomCode) {
            return;
        }

        const result = roomManager.leaveRoom(roomCode, socket.id);

        if (!result.success) {
            return;
        }

        timerManager.clear(roomCode);

        if (result.data) {
            emitRoomState(io, result.data);
        }
    });

    socket.on(EVENTS.CREATE_ROOM, ({ username }: { username: string }) => {
        const player = createPlayer(socket.id, username);
        const room = roomManager.createRoom(player);

        socket.join(room.roomCode);

        socket.emit(EVENTS.ROOM_CREATED, {
            room: serializeRoom(room, { viewerId: socket.id }),
        });
    });

    socket.on(
        EVENTS.JOIN_ROOM,
        ({ roomCode, username }: JoinRoomPayload) => {
            const player = createPlayer(socket.id, username);
            const result = roomManager.joinRoom(roomCode, player);

            if (!result.success || !result.data) {
                socket.emit(EVENTS.ERROR, result);
                return;
            }

            socket.join(roomCode);
            emitRoomState(io, result.data);
        }
    );

    socket.on(EVENTS.QUICK_JOIN, ({ username }: { username: string }) => {
        const room = roomManager.quickJoin();

        if (!room) {
            socket.emit(EVENTS.ERROR, {
                success: false,
                error: ROOM_ERRORS.NO_AVAILABLE_ROOM,
            });
            return;
        }

        const player = createPlayer(socket.id, username);
        const result = roomManager.joinRoom(room.roomCode, player);

        if (!result.success || !result.data) {
            socket.emit(EVENTS.ERROR, result);
            return;
        }

        socket.join(result.data.roomCode);
        emitRoomState(io, result.data);
    });

    socket.on(EVENTS.GET_ROOM, ({ roomCode }: { roomCode: string }) => {
        const room = roomManager.getRoom(roomCode);

        if (!room) {
            socket.emit(EVENTS.LEFT_ROOM);
            return;
        }

        const player = room.players.get(socket.id);

        if (!player) {
            socket.emit(EVENTS.LEFT_ROOM);
            return;
        }

        emitRoomStateToSocket(io, socket.id, room);
    });

    socket.on(
        EVENTS.TOGGLE_READY,
        ({
            roomCode,
            isReady,
        }: {
            roomCode: string;
            isReady: boolean;
        }) => {
            const result = roomManager.toggleReady(
                roomCode,
                socket.id,
                isReady
            );

            if (!result.success || !result.data) {
                socket.emit(EVENTS.ERROR, result);
                return;
            }

            emitRoomState(io, result.data);
        }
    );

    socket.on(EVENTS.LEAVE_ROOM, ({ roomCode }: { roomCode: string }) => {
        const result = roomManager.leaveRoom(roomCode, socket.id);

        if (!result.success) {
            socket.emit(EVENTS.ERROR, result);
            return;
        }

        timerManager.clear(roomCode);
        socket.leave(roomCode);
        socket.emit(EVENTS.LEFT_ROOM);

        if (result.data) {
            emitRoomState(io, result.data);
        }
    });
}
