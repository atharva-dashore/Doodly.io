import { Server, Socket } from "socket.io";
import { EVENTS } from "../../shared/event";
import { RECONNECT_GRACE_MS } from "../config/env";
import { CanvasManager } from "../managers/CanvasManager";
import { ChatManager } from "../managers/chatManager";
import { GameManager } from "../managers/GameManager";
import { RoomManager } from "../managers/RoomManager";
import { SessionManager } from "../managers/SessionManager";
import { TimerManager } from "../managers/TimerManager";
import { announce } from "./broadcastChat";
import { createLogger } from "./logger";
import {
    emitRoomState,
    getSocketPlayerId,
    schedulePhaseTimer,
} from "./broadcastRoom";

const log = createLogger("room");

export interface RoomServices {
    io: Server;
    roomManager: RoomManager;
    sessionManager: SessionManager;
    gameManager: GameManager;
    timerManager: TimerManager;
    canvasManager: CanvasManager;
    chatManager: ChatManager;
}

/**
 * Points `socket` at a player's seat and joins it to the room channel. If a
 * different socket held the seat (same session opened in another tab), that
 * one is detached first and told so.
 */
export function bindSocketToSeat(
    services: RoomServices,
    socket: Socket,
    playerId: string,
    roomCode: string
): void {
    const { io, sessionManager } = services;
    const previousSocketId = sessionManager.getSocketId(playerId);

    if (previousSocketId && previousSocketId !== socket.id) {
        const previous = io.sockets.sockets.get(previousSocketId);

        if (previous) {
            previous.data.playerId = undefined;
            previous.leave(roomCode);
            previous.emit(EVENTS.SESSION_REPLACED);
        }
    }

    sessionManager.bindSocket(playerId, socket.id);
    socket.data.playerId = playerId;
    socket.join(roomCode);
}

/**
 * The single exit path for a player leaving a room for good — explicit
 * leave, grace period expiring, or moving to another room. Repairs game
 * state, and frees every per-room resource when the room is emptied.
 */
export type RemovalReason = "left" | "kicked" | "voted";

export function removePlayer(
    services: RoomServices,
    playerId: string,
    reason: RemovalReason = "left"
): void {
    const {
        io,
        roomManager,
        sessionManager,
        gameManager,
        timerManager,
        canvasManager,
        chatManager,
    } = services;

    const roomCode = roomManager.getPlayerRoom(playerId);

    // Detach whichever socket holds the seat (if any) before forgetting it.
    const socketId = sessionManager.getSocketId(playerId);
    const socket = socketId ? io.sockets.sockets.get(socketId) : undefined;

    if (socket && getSocketPlayerId(socket) === playerId) {
        socket.data.playerId = undefined;
        if (roomCode) socket.leave(roomCode);
    }

    sessionManager.delete(playerId);

    if (!roomCode) {
        return;
    }

    const username = roomManager.getRoom(roomCode)?.players.get(playerId)?.username;
    const result = roomManager.leaveRoom(roomCode, playerId);

    if (!result.success) {
        return;
    }

    const room = result.data;

    if (!room) {
        // Last player out — the room is gone; free everything it held.
        timerManager.clear(roomCode);
        canvasManager.deleteRoom(roomCode);
        chatManager.deleteRoom(roomCode);
        log.info("room deleted", { roomCode });
        return;
    }

    // Only touch the phase timer if the departure changed the phase (drawer
    // left, too few players, last guesser left). Otherwise the running timer
    // keeps the game moving for everyone else.
    const { phaseChanged } = gameManager.handlePlayerLeft(room, playerId);

    if (username) {
        announce(
            services,
            roomCode,
            reason === "kicked"
                ? `${username} was removed by the host.`
                : reason === "voted"
                  ? `${username} was voted out.`
                  : `${username} left the room.`
        );
    }

    emitRoomState(io, room);

    if (phaseChanged) {
        schedulePhaseTimer(io, roomManager, gameManager, timerManager, room);
    }
}

/**
 * A socket dropped. Its player keeps their seat (shown as away) for the
 * grace period, so a refresh or network blip doesn't cost them the game.
 */
export function handleSocketDisconnect(
    services: RoomServices,
    socket: Socket
): void {
    const { io, roomManager, sessionManager, gameManager, timerManager } =
        services;
    const playerId = getSocketPlayerId(socket);

    // Not seated, or the seat already moved to a newer socket.
    if (!playerId || !sessionManager.unbindSocket(playerId, socket.id)) {
        return;
    }

    const room = roomManager.setPlayerConnected(playerId, false);

    if (!room) {
        return;
    }

    const { phaseChanged } = gameManager.handlePlayerDisconnected(room);
    emitRoomState(io, room);

    if (phaseChanged) {
        schedulePhaseTimer(io, roomManager, gameManager, timerManager, room);
    }

    sessionManager.scheduleRemoval(
        playerId,
        RECONNECT_GRACE_MS,
        () => removePlayer(services, playerId)
    );
}
