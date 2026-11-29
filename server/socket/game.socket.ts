import { Socket } from "socket.io";
import { EVENTS } from "../../shared/event";
import { ROOM_ERRORS } from "../../shared/error";
import {
    emitRoomState,
    schedulePhaseTimer,
} from "../utils/broadcastRoom";
import { RoomServices } from "../utils/roomMembership";
import { GuardedOn } from "./guard";
import {
    parseRoomCodePayload,
    parseSelectWordPayload,
} from "../validation/payloads";

interface GameSocketDeps {
    socket: Socket;
    on: GuardedOn;
    services: RoomServices;
}

export function registerGameHandlers({
    socket,
    on,
    services,
}: GameSocketDeps): void {
    const { io, roomManager, gameManager, timerManager } = services;

    const roomNotFound = () =>
        socket.emit(EVENTS.ERROR, {
            success: false,
            error: ROOM_ERRORS.ROOM_NOT_FOUND,
        });

    on(
        EVENTS.START_GAME,
        { parse: parseRoomCodePayload, rateLimit: "LOBBY_ACTION", requirePlayer: true },
        ({ roomCode }, playerId) => {
            const validation = roomManager.startGame(roomCode, playerId);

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
            schedulePhaseTimer(io, roomManager, gameManager, timerManager, result.data);
        }
    );

    on(
        EVENTS.RETURN_TO_LOBBY,
        { parse: parseRoomCodePayload, rateLimit: "LOBBY_ACTION", requirePlayer: true },
        ({ roomCode }, playerId) => {
            const room = roomManager.getRoom(roomCode);

            if (!room) {
                roomNotFound();
                return;
            }

            const result = gameManager.requestReturnToLobby(room, playerId);

            if (!result.success || !result.data) {
                socket.emit(EVENTS.ERROR, result);
                return;
            }

            // LOBBY has no timed phase — this just cancels the GAME_OVER timer.
            timerManager.clear(roomCode);
            emitRoomState(io, result.data);
        }
    );

    on(
        EVENTS.SELECT_WORD,
        { parse: parseSelectWordPayload, rateLimit: "LOBBY_ACTION", requirePlayer: true },
        ({ roomCode, word }, playerId) => {
            const room = roomManager.getRoom(roomCode);

            if (!room) {
                roomNotFound();
                return;
            }

            const result = gameManager.selectWord(room, playerId, word);

            if (!result.success || !result.data) {
                socket.emit(EVENTS.ERROR, result);
                return;
            }

            emitRoomState(io, result.data);
            schedulePhaseTimer(io, roomManager, gameManager, timerManager, result.data);
        }
    );
}
