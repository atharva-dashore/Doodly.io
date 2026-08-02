import { StrokePointData, StrokeStartData } from "../../shared/canvas";

export interface StartStrokePayload extends StrokeStartData {
    roomCode: string;
}

export interface DrawStrokePayload extends StrokePointData {
    roomCode: string;
}

export interface EndStrokePayload {
    roomCode: string;
}

export interface ClearCanvasPayload {
    roomCode: string;
}

/** In-memory record of a drawing op, kept per room for the duration of a turn. */
export type CanvasOp =
    | ({ type: "start" } & StrokeStartData)
    | ({ type: "draw" } & StrokePointData)
    | { type: "end" };
