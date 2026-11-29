import { Socket } from "socket.io";
import { EVENTS } from "../../shared/event";
import { ROOM_ERRORS } from "../../shared/error";
import { deliverChat } from "../utils/broadcastChat";
import { emitRoomState, schedulePhaseTimer } from "../utils/broadcastRoom";
import { RoomServices } from "../utils/roomMembership";
import { GuardedOn } from "./guard";
import { parseSendMessagePayload } from "../validation/payloads";

interface ChatSocketDeps {
    socket: Socket;
    on: GuardedOn;
    services: RoomServices;
}

export function registerChatHandlers({
    socket,
    on,
    services,
}: ChatSocketDeps): void {
    const { io, roomManager, chatManager, gameManager, timerManager } = services;

    on(
        EVENTS.SEND_MESSAGE,
        { parse: parseSendMessagePayload, rateLimit: "CHAT", requirePlayer: true },
        ({ roomCode, message }, playerId) => {
            const room = roomManager.getRoom(roomCode);

            if (!room) {
                socket.emit(EVENTS.ERROR, {
                    success: false,
                    error: ROOM_ERRORS.ROOM_NOT_FOUND,
                });
                return;
            }

            const result = chatManager.sendMessage(room, playerId, message);

            if (!result.success || !result.data) {
                socket.emit(EVENTS.ERROR, result);
                return;
            }

            const { deliveries, correctGuess, allGuessed } = result.data;

            for (const delivery of deliveries) {
                deliverChat(services, roomCode, delivery);
            }

            if (!correctGuess) {
                return;
            }

            if (!allGuessed) {
                // Push the updated guessedPlayerIds list without ending the turn.
                emitRoomState(io, room);
                return;
            }

            // Everyone (except the drawer) has guessed — end the turn now
            // via the same GameManager flow the phase timer would use.
            const endResult = gameManager.endTurn(room);

            if (endResult.success && endResult.data) {
                emitRoomState(io, endResult.data);
                schedulePhaseTimer(io, roomManager, gameManager, timerManager, endResult.data);
            }
        }
    );
}
