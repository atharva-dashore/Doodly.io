import { Server, Socket } from "socket.io";
import { EVENTS } from "../../shared/event";
import { GameManager } from "../managers/GameManager";
import { RoomManager } from "../managers/RoomManager";
import { TimerManager } from "../managers/TimerManager";
import {
    emitRoomState,
    schedulePhaseTimer,
} from "../utils/broadcastRoom";

interface GameSocketDeps {
    io: Server;
    socket: Socket;
    roomManager: RoomManager;
    gameManager: GameManager;
    timerManager: TimerManager;
}

export function registerGameHandlers({
    io,
    socket,
    roomManager,
    gameManager,
    timerManager,
}: GameSocketDeps): void {
    socket.on(EVENTS.START_GAME, ({ roomCode }: { roomCode: string }) => {
        const validation = roomManager.startGame(roomCode, socket.id);

        if (!validation.success || !validation.data) {
            socket.emit(EVENTS.ERROR, validation);
            return;
        }

        const result = gameManager.startGame(validation.data);

        if (!result.success || !result.data) {
            socket.emit(EVENTS.ERROR, result);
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

    socket.on(
        EVENTS.SELECT_WORD,
        ({ roomCode, word }: { roomCode: string; word: string }) => {
            const room = roomManager.getRoom(roomCode);

            if (!room) {
                socket.emit(EVENTS.ERROR, {
                    success: false,
                    error: "ROOM_NOT_FOUND",
                });
                return;
            }

            const result = gameManager.selectWord(room, socket.id, word);

            if (!result.success || !result.data) {
                socket.emit(EVENTS.ERROR, result);
                return;
            }

            timerManager.clear(roomCode);
            emitRoomState(io, result.data);
            schedulePhaseTimer(
                io,
                roomManager,
                gameManager,
                timerManager,
                result.data
            );
        }
    );
}
