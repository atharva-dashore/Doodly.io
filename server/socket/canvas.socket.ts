import { Socket } from "socket.io";
import { EVENTS } from "../../shared/event";
import { RoomServices } from "../utils/roomMembership";
import { GuardedOn } from "./guard";
import {
    parseDrawStrokePayload,
    parseRoomCodePayload,
    parseStartStrokePayload,
} from "../validation/payloads";

interface CanvasSocketDeps {
    socket: Socket;
    on: GuardedOn;
    services: RoomServices;
}

/**
 * Canvas events are dropped silently (no error emitted) on invalid senders or
 * payloads — they fire at high frequency and a rejection is an expected no-op.
 * Only the parsed, validated fields are relayed, never the raw client payload.
 */
export function registerCanvasHandlers({
    socket,
    on,
    services,
}: CanvasSocketDeps): void {
    const { io, roomManager, canvasManager } = services;

    const stroke = { rateLimit: "STROKE", silent: true, requirePlayer: true } as const;

    on(
        EVENTS.START_STROKE,
        { parse: parseStartStrokePayload, ...stroke },
        ({ roomCode, ...data }, playerId) => {
            const room = roomManager.getRoom(roomCode);

            if (!room || !canvasManager.startStroke(room, playerId, data).success) {
                return;
            }

            socket.to(roomCode).emit(EVENTS.START_STROKE, data);
        }
    );

    on(
        EVENTS.DRAW_STROKE,
        { parse: parseDrawStrokePayload, ...stroke },
        ({ roomCode, ...data }, playerId) => {
            const room = roomManager.getRoom(roomCode);

            if (!room || !canvasManager.drawStroke(room, playerId, data).success) {
                return;
            }

            socket.to(roomCode).emit(EVENTS.DRAW_STROKE, data);
        }
    );

    on(
        EVENTS.END_STROKE,
        { parse: parseRoomCodePayload, ...stroke },
        ({ roomCode }, playerId) => {
            const room = roomManager.getRoom(roomCode);

            if (!room || !canvasManager.endStroke(room, playerId).success) {
                return;
            }

            socket.to(roomCode).emit(EVENTS.END_STROKE);
        }
    );

    on(
        EVENTS.CLEAR_CANVAS,
        { parse: parseRoomCodePayload, rateLimit: "CANVAS_CLEAR", silent: true, requirePlayer: true },
        ({ roomCode }, playerId) => {
            const room = roomManager.getRoom(roomCode);

            if (!room || !canvasManager.clearByDrawer(room, playerId).success) {
                return;
            }

            // Unlike strokes, the drawer never draws a "clear" locally beforehand,
            // so the sender needs the echo too — broadcast to the whole room.
            io.to(roomCode).emit(EVENTS.CLEAR_CANVAS);
        }
    );

    /**
     * Sent by the client's canvas once it has mounted and is listening, so
     * the snapshot can't arrive before there's anything to draw it on.
     * Serves late joiners and reconnecting players alike.
     */
    on(
        EVENTS.GET_CANVAS,
        { parse: parseRoomCodePayload, rateLimit: "SYNC", silent: true, requirePlayer: true },
        ({ roomCode }, playerId) => {
            const room = roomManager.getRoom(roomCode);

            if (!room || !room.players.has(playerId)) {
                return;
            }

            socket.emit(EVENTS.CANVAS_SNAPSHOT, canvasManager.getSnapshot(roomCode));
        }
    );
}
