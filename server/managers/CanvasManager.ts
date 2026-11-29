import {
    CANVAS_CONFIG,
    CanvasSnapshot,
    SnapshotStroke,
    StrokePointData,
    StrokeStartData,
} from "../../shared/canvas";
import { GAME_ERRORS } from "../../shared/error";
import { GAME_STATE } from "../../shared/gameState";
import { Result } from "../../shared/result";
import { CanvasOp } from "../types/canvas";
import { Room } from "../types/room";

export class CanvasManager {
    /** Ops recorded so far for the current turn, keyed by room code. */
    private canvases = new Map<string, CanvasOp[]>();

    startStroke(
        room: Room,
        senderId: string,
        data: StrokeStartData
    ): Result<CanvasOp> {
        if (!this.canDraw(room, senderId)) {
            return {
                success: false,
                error: GAME_ERRORS.NOT_DRAWER,
            };
        }

        return this.appendOp(room.roomCode, { type: "start", ...data });
    }

    drawStroke(
        room: Room,
        senderId: string,
        data: StrokePointData
    ): Result<CanvasOp> {
        if (!this.canDraw(room, senderId)) {
            return {
                success: false,
                error: GAME_ERRORS.NOT_DRAWER,
            };
        }

        return this.appendOp(room.roomCode, { type: "draw", ...data });
    }

    endStroke(room: Room, senderId: string): Result<CanvasOp> {
        if (!this.canDraw(room, senderId)) {
            return {
                success: false,
                error: GAME_ERRORS.NOT_DRAWER,
            };
        }

        return this.appendOp(room.roomCode, { type: "end" });
    }

    clearByDrawer(room: Room, senderId: string): Result<null> {
        if (!this.canDraw(room, senderId)) {
            return {
                success: false,
                error: GAME_ERRORS.NOT_DRAWER,
            };
        }

        this.canvases.set(room.roomCode, []);

        return {
            success: true,
            data: null,
        };
    }

    /** Called by GameManager at the start of every turn — not player-initiated, so no drawer check. */
    resetForNewTurn(roomCode: string): void {
        this.canvases.set(roomCode, []);
    }

    /**
     * Compacts this turn's ops into whole strokes for replay. Coordinates are
     * rounded to 0.1px — invisible on screen, roughly halves the payload.
     */
    getSnapshot(roomCode: string): CanvasSnapshot {
        const round = (value: number) => Math.round(value * 10) / 10;
        const strokes: SnapshotStroke[] = [];
        let current: SnapshotStroke | null = null;

        for (const op of this.canvases.get(roomCode) ?? []) {
            if (op.type === "start") {
                current = {
                    color: op.color,
                    size: op.size,
                    points: [round(op.x), round(op.y)],
                };
                strokes.push(current);
            } else if (op.type === "draw" && current) {
                current.points.push(round(op.x), round(op.y));
            } else if (op.type === "end") {
                current = null;
            }
        }

        return { strokes };
    }

    /** Drops the buffer for a room that no longer exists. */
    deleteRoom(roomCode: string): void {
        this.canvases.delete(roomCode);
    }

    private canDraw(room: Room, senderId: string): boolean {
        return (
            room.gameState === GAME_STATE.DRAWING &&
            senderId === room.currentDrawerId
        );
    }

    /** Records an op unless the turn's buffer is full — the cap bounds per-room memory. */
    private appendOp(roomCode: string, op: CanvasOp): Result<CanvasOp> {
        const ops = this.canvases.get(roomCode) ?? [];

        if (ops.length >= CANVAS_CONFIG.MAX_OPS_PER_TURN) {
            return {
                success: false,
                error: GAME_ERRORS.CANVAS_FULL,
            };
        }

        ops.push(op);
        this.canvases.set(roomCode, ops);

        return {
            success: true,
            data: op,
        };
    }
}
