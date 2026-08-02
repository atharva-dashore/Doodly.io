import { Server, Socket } from "socket.io";
import { EVENTS } from "../../shared/event";
import { CanvasManager } from "../managers/CanvasManager";
import { RoomManager } from "../managers/RoomManager";
import {
    ClearCanvasPayload,
    DrawStrokePayload,
    EndStrokePayload,
    StartStrokePayload,
} from "../types/canvas";

interface CanvasSocketDeps {
    io: Server;
    socket: Socket;
    roomManager: RoomManager;
    canvasManager: CanvasManager;
}

/**
 * Canvas events are ignored (not error-emitted) on invalid senders — they fire at high
 * frequency and a non-drawer sending them is an expected no-op, not a client error.
 */
export function registerCanvasHandlers({
    io,
    socket,
    roomManager,
    canvasManager,
}: CanvasSocketDeps): void {
    socket.on(
        EVENTS.START_STROKE,
        ({ roomCode, ...data }: StartStrokePayload) => {
            const room = roomManager.getRoom(roomCode);

            if (!room) {
                return;
            }

            const result = canvasManager.startStroke(room, socket.id, data);

            if (!result.success) {
                return;
            }

            socket.to(roomCode).emit(EVENTS.START_STROKE, data);
        }
    );

    socket.on(
        EVENTS.DRAW_STROKE,
        ({ roomCode, ...data }: DrawStrokePayload) => {
            const room = roomManager.getRoom(roomCode);

            if (!room) {
                return;
            }

            const result = canvasManager.drawStroke(room, socket.id, data);

            if (!result.success) {
                return;
            }

            socket.to(roomCode).emit(EVENTS.DRAW_STROKE, data);
        }
    );

    socket.on(EVENTS.END_STROKE, ({ roomCode }: EndStrokePayload) => {
        const room = roomManager.getRoom(roomCode);

        if (!room) {
            return;
        }

        const result = canvasManager.endStroke(room, socket.id);

        if (!result.success) {
            return;
        }

        socket.to(roomCode).emit(EVENTS.END_STROKE);
    });

    socket.on(EVENTS.CLEAR_CANVAS, ({ roomCode }: ClearCanvasPayload) => {
        const room = roomManager.getRoom(roomCode);

        if (!room) {
            return;
        }

        const result = canvasManager.clearByDrawer(room, socket.id);

        if (!result.success) {
            return;
        }

        // Unlike strokes, the drawer never draws a "clear" locally beforehand,
        // so the sender needs the echo too — broadcast to the whole room.
        io.to(roomCode).emit(EVENTS.CLEAR_CANVAS);
    });
}
