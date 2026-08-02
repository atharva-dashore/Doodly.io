import { StrokePointData, StrokeStartData } from "../../shared/canvas";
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

        const op: CanvasOp = { type: "start", ...data };
        this.appendOp(room.roomCode, op);

        return {
            success: true,
            data: op,
        };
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

        const op: CanvasOp = { type: "draw", ...data };
        this.appendOp(room.roomCode, op);

        return {
            success: true,
            data: op,
        };
    }

    endStroke(room: Room, senderId: string): Result<CanvasOp> {
        if (!this.canDraw(room, senderId)) {
            return {
                success: false,
                error: GAME_ERRORS.NOT_DRAWER,
            };
        }

        const op: CanvasOp = { type: "end" };
        this.appendOp(room.roomCode, op);

        return {
            success: true,
            data: op,
        };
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

    private canDraw(room: Room, senderId: string): boolean {
        return (
            room.gameState === GAME_STATE.DRAWING &&
            senderId === room.currentDrawerId
        );
    }

    private appendOp(roomCode: string, op: CanvasOp): void {
        const ops = this.canvases.get(roomCode) ?? [];
        ops.push(op);
        this.canvases.set(roomCode, ops);
    }
}
