import { Socket } from "socket.io";
import { EVENTS } from "../../shared/event";
import { Result } from "../../shared/result";
import { createPlayer } from "../utils/createPlayer";
import { Room } from "../types/room";
import { announce } from "../utils/broadcastChat";
import {
    emitRoomState,
    emitRoomStateToSocket,
    getSocketPlayerId,
} from "../utils/broadcastRoom";
import {
    bindSocketToSeat,
    handleSocketDisconnect,
    removePlayer,
    RoomServices,
} from "../utils/roomMembership";
import { createLogger } from "../utils/logger";
import { GuardedOn } from "./guard";
import {
    parseCreateRoomPayload,
    parseJoinRoomPayload,
    parseKickPlayerPayload,
    parseUpdateSettingsPayload,
    parseResumeSessionPayload,
    parseRoomCodePayload,
    parseToggleReadyPayload,
    parseUsernamePayload,
} from "../validation/payloads";

const log = createLogger("room");

interface RoomSocketDeps {
    socket: Socket;
    on: GuardedOn;
    services: RoomServices;
}

export function registerRoomHandlers({
    socket,
    on,
    services,
}: RoomSocketDeps): void {
    const { io, roomManager, sessionManager, chatManager } = services;

    /** Leaves the room this socket is seated in, if any (used before taking a new seat). */
    const leaveCurrentSeat = () => {
        const playerId = getSocketPlayerId(socket);
        if (playerId) removePlayer(services, playerId);
    };

    /**
     * Common tail for create / join / quick-join: issue the seat's session,
     * bind this socket to it, and tell the room.
     */
    const takeSeat = (result: Result<Room>, playerId: string): void => {
        if (!result.success || !result.data) {
            socket.emit(EVENTS.ERROR, result);
            return;
        }

        const room = result.data;
        const session = sessionManager.create(playerId, room.roomCode);

        if (room.players.size === 1) {
            log.info("room created", { roomCode: room.roomCode, isPrivate: room.isPrivate });
        }

        bindSocketToSeat(services, socket, playerId, room.roomCode);
        socket.emit(EVENTS.SESSION, {
            token: session.token,
            playerId,
            roomCode: room.roomCode,
        });

        const username = room.players.get(playerId)?.username;

        // A brand-new room has nobody to tell.
        if (username && room.players.size > 1) {
            announce(services, room.roomCode, `${username} joined the room.`);
        }

        emitRoomState(io, room);
    };

    socket.on("disconnect", () => {
        try {
            handleSocketDisconnect(services, socket);
        } catch (error) {
            log.error("disconnect handler failed", error);
        }
    });

    // A socket holds at most one seat. Taking a new one (e.g. after using
    // the browser's back button from a room) gives up the previous seat
    // first, instead of leaving a ghost player — or an orphaned room — behind.

    on(
        EVENTS.CREATE_ROOM,
        { parse: parseCreateRoomPayload, rateLimit: "ROOM_ACTION" },
        ({ username, isPrivate, allowMidGameJoin }) => {
            leaveCurrentSeat();

            const playerId = sessionManager.newPlayerId();
            takeSeat(
                roomManager.createRoom(createPlayer(playerId, username), {
                    isPrivate,
                    allowMidGameJoin,
                }),
                playerId
            );
        }
    );

    on(
        EVENTS.JOIN_ROOM,
        { parse: parseJoinRoomPayload, rateLimit: "ROOM_ACTION" },
        ({ roomCode, username }) => {
            const currentPlayerId = getSocketPlayerId(socket);

            if (
                currentPlayerId &&
                roomManager.getPlayerRoom(currentPlayerId) === roomCode
            ) {
                // Already seated here (e.g. a double-submit) — just resync.
                const room = roomManager.getRoom(roomCode);
                if (room) emitRoomStateToSocket(socket, room);
                return;
            }

            leaveCurrentSeat();

            const playerId = sessionManager.newPlayerId();
            takeSeat(
                roomManager.joinRoom(roomCode, createPlayer(playerId, username)),
                playerId
            );
        }
    );

    on(
        EVENTS.QUICK_JOIN,
        { parse: parseUsernamePayload, rateLimit: "ROOM_ACTION" },
        ({ username }) => {
            leaveCurrentSeat();

            const playerId = sessionManager.newPlayerId();
            takeSeat(
                roomManager.quickJoin(createPlayer(playerId, username)),
                playerId
            );
        }
    );

    /**
     * Reclaims a seat after a page refresh or dropped connection. The token
     * is the only proof of ownership; the public player id is never enough.
     */
    on(
        EVENTS.RESUME_SESSION,
        { parse: parseResumeSessionPayload, rateLimit: "SYNC" },
        ({ roomCode, token }) => {
            const session = sessionManager.findByToken(token);
            const room = roomManager.getRoom(roomCode);
            const player = session && room?.players.get(session.playerId);

            if (!session || session.roomCode !== roomCode || !room || !player) {
                socket.emit(EVENTS.SESSION_INVALID);
                return;
            }

            const currentPlayerId = getSocketPlayerId(socket);

            if (currentPlayerId && currentPlayerId !== player.id) {
                // This socket was seated elsewhere; it's moving rooms.
                removePlayer(services, currentPlayerId);
            }

            sessionManager.cancelRemoval(player.id);
            bindSocketToSeat(services, socket, player.id, roomCode);
            player.isConnected = true;

            socket.emit(EVENTS.SESSION, {
                token: session.token,
                playerId: player.id,
                roomCode,
            });
            socket.emit(EVENTS.CHAT_HISTORY, {
                messages: chatManager.getHistory(roomCode, player.id),
            });

            // Everyone sees the player come back from "away".
            emitRoomState(io, room);
        }
    );

    on(
        EVENTS.GET_ROOM,
        { parse: parseRoomCodePayload, rateLimit: "SYNC" },
        ({ roomCode }) => {
            const playerId = getSocketPlayerId(socket);
            const room = roomManager.getRoom(roomCode);

            if (!room || !playerId || !room.players.has(playerId)) {
                socket.emit(EVENTS.SESSION_INVALID);
                return;
            }

            emitRoomStateToSocket(socket, room);
        }
    );

    on(
        EVENTS.TOGGLE_READY,
        {
            parse: parseToggleReadyPayload,
            rateLimit: "LOBBY_ACTION",
            requirePlayer: true,
        },
        ({ roomCode, isReady }, playerId) => {
            const result = roomManager.toggleReady(roomCode, playerId, isReady);

            if (!result.success || !result.data) {
                socket.emit(EVENTS.ERROR, result);
                return;
            }

            emitRoomState(io, result.data);
        }
    );

    on(
        EVENTS.UPDATE_SETTINGS,
        {
            parse: parseUpdateSettingsPayload,
            rateLimit: "LOBBY_ACTION",
            requirePlayer: true,
        },
        ({ roomCode, settings }, playerId) => {
            const result = roomManager.updateSettings(roomCode, playerId, settings);

            if (!result.success || !result.data) {
                socket.emit(EVENTS.ERROR, result);
                return;
            }

            emitRoomState(io, result.data);
        }
    );

    on(
        EVENTS.KICK_PLAYER,
        {
            parse: parseKickPlayerPayload,
            rateLimit: "LOBBY_ACTION",
            requirePlayer: true,
        },
        ({ roomCode, playerId: targetId }, playerId) => {
            const check = roomManager.canKick(roomCode, playerId, targetId);

            if (!check.success) {
                socket.emit(EVENTS.ERROR, check);
                return;
            }

            // Tell the kicked player before their socket is detached from the room.
            const targetSocketId = sessionManager.getSocketId(targetId);
            if (targetSocketId) {
                io.to(targetSocketId).emit(EVENTS.KICKED);
            }

            removePlayer(services, targetId, "kicked");
        }
    );

    on(
        EVENTS.VOTE_KICK,
        {
            parse: parseKickPlayerPayload,
            rateLimit: "LOBBY_ACTION",
            requirePlayer: true,
        },
        ({ roomCode, playerId: targetId }, playerId) => {
            const result = roomManager.voteKick(roomCode, playerId, targetId);

            if (!result.success || !result.data) {
                socket.emit(EVENTS.ERROR, result);
                return;
            }

            if (!result.data.kicked) {
                emitRoomState(io, result.data.room);
                return;
            }

            const targetSocketId = sessionManager.getSocketId(targetId);
            if (targetSocketId) {
                io.to(targetSocketId).emit(EVENTS.KICKED);
            }

            removePlayer(services, targetId, "voted");
        }
    );

    on(
        EVENTS.LEAVE_ROOM,
        { parse: parseRoomCodePayload, rateLimit: "LOBBY_ACTION" },
        () => {
            // Explicit leave: immediate, no grace period. Always acknowledged,
            // so the client navigates home even if the seat was already gone.
            leaveCurrentSeat();
            socket.emit(EVENTS.LEFT_ROOM);
        }
    );
}
