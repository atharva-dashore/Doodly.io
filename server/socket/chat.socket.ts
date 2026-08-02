import { Server, Socket } from "socket.io";
import { EVENTS } from "../../shared/event";
import { ROOM_ERRORS } from "../../shared/error";
import { ChatManager } from "../managers/chatManager";
import { GameManager } from "../managers/GameManager";
import { RoomManager } from "../managers/RoomManager";
import { TimerManager } from "../managers/TimerManager";
import { SendMessagePayload } from "../types/chat";
import { emitRoomState, schedulePhaseTimer } from "../utils/broadcastRoom";

interface ChatSocketDeps {
    io: Server;
    socket: Socket;
    roomManager: RoomManager;
    chatManager: ChatManager;
    gameManager: GameManager;
    timerManager: TimerManager;
}

export function registerChatHandlers({
    io,
    socket,
    roomManager,
    chatManager,
    gameManager,
    timerManager,
}: ChatSocketDeps): void {
    socket.on(
        EVENTS.SEND_MESSAGE,
        ({ roomCode, message }: SendMessagePayload) => {
            const room = roomManager.getRoom(roomCode);

            if (!room) {
                socket.emit(EVENTS.ERROR, {
                    success: false,
                    error: ROOM_ERRORS.ROOM_NOT_FOUND,
                });
                return;
            }

            const result = chatManager.sendMessage(
                room,
                socket.id,
                message
            );

            if (!result.success || !result.data) {
                socket.emit(EVENTS.ERROR, result);
                return;
            }

            const { chatMessage, correctGuess, allGuessed } = result.data;

            io.to(roomCode).emit(EVENTS.NEW_MESSAGE, {
                message: chatMessage,
            });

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
            timerManager.clear(roomCode);
            const endResult = gameManager.endTurn(room);

            if (endResult.success && endResult.data) {
                emitRoomState(io, endResult.data);
                schedulePhaseTimer(
                    io,
                    roomManager,
                    gameManager,
                    timerManager,
                    endResult.data
                );
            }
        }
    );
}
