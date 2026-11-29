export const CANVAS_CONFIG = {
    /** Fixed internal drawing resolution every client maps its on-screen canvas onto. */
    WIDTH: 800,
    HEIGHT: 500,
    MIN_BRUSH_SIZE: 1,
    MAX_BRUSH_SIZE: 40,
    /** Upper bound on recorded stroke ops per turn — caps per-room memory. */
    MAX_OPS_PER_TURN: 15000,
} as const;

/** Stroke colors must be 6-digit hex, e.g. "#1A2B3C". */
export const STROKE_COLOR_PATTERN = /^#[0-9a-fA-F]{6}$/;

export interface StrokeStartData {
    x: number;
    y: number;
    color: string;
    size: number;
}

export interface StrokePointData {
    x: number;
    y: number;
}

/** One continuous stroke; `points` is a flat [x0, y0, x1, y1, ...] list. */
export interface SnapshotStroke {
    color: string;
    size: number;
    points: number[];
}

/** Everything drawn so far this turn — replayed to late joiners and reconnects. */
export interface CanvasSnapshot {
    strokes: SnapshotStroke[];
}
