import { Server } from "socket.io";
import { EVENTS } from "../../shared/event";
import { ChatDelivery, ChatManager } from "../managers/chatManager";
import { SessionManager } from "../managers/SessionManager";

export interface ChatServices {
    io: Server;
    chatManager: ChatManager;
    sessionManager: SessionManager;
}

/**
 * Delivers a chat message — to the whole room, or only to its listed
 * recipients — and records it for reconnect replay with the same audience.
 */
export function deliverChat(
    { io, chatManager, sessionManager }: ChatServices,
    roomCode: string,
    delivery: ChatDelivery
): void {
    chatManager.record(roomCode, delivery);

    const payload = { message: delivery.message };

    if (!delivery.recipientIds) {
        io.to(roomCode).emit(EVENTS.NEW_MESSAGE, payload);
        return;
    }

    for (const playerId of delivery.recipientIds) {
        const socketId = sessionManager.getSocketId(playerId);

        // Disconnected recipients still get it via history if they come back.
        if (socketId) {
            io.to(socketId).emit(EVENTS.NEW_MESSAGE, payload);
        }
    }
}

/** Game-generated line (joins, leaves) for the whole room. */
export function announce(
    services: ChatServices,
    roomCode: string,
    text: string
): void {
    deliverChat(services, roomCode, {
        message: services.chatManager.createSystemMessage(text),
    });
}
