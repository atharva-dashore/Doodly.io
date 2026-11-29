"use client";

import { useCallback, useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { socket } from "@/lib/socket";
import { cn } from "@/lib/cn";
import { Icon } from "@/components/ui/Icon";
import { EVENTS } from "../../../shared/event";
import {
    CANVAS_CONFIG,
    type CanvasSnapshot,
    type StrokePointData,
    type StrokeStartData,
} from "../../../shared/canvas";

/**
 * The shared canvas. Fixed 800×500 coordinate space for every client (the
 * server validates against it), rendered at device pixel ratio so lines stay
 * crisp. Inks blend with "darken", like a riso print: where two colours cross
 * the result deepens, but a stroke never beads over itself (multiply would
 * darken every overlapping segment cap). The eraser prints paper colour.
 *
 * The drawer draws locally at full pointer resolution and relays a throttled
 * stream (≤ ~60/s) to the server; everyone else replays it.
 */

const W = CANVAS_CONFIG.WIDTH;
const H = CANVAS_CONFIG.HEIGHT;
const PAPER = "#fbfbf8";
const EMIT_INTERVAL_MS = 16;

const PALETTE = [
    { name: "Navy", hex: "#1b2a66" },
    { name: "Blue", hex: "#2b4ba8" },
    { name: "Sky", hex: "#2f7fd0" },
    { name: "Pink", hex: "#ff48b0" },
    { name: "Purple", hex: "#5a2a8c" },
    { name: "Red", hex: "#e5383b" },
    { name: "Orange", hex: "#ff8a1f" },
    { name: "Sunflower", hex: "#ffc21a" },
    { name: "Green", hex: "#1fa37a" },
    { name: "Brown", hex: "#8a5a3c" },
] as const;

const SIZES = [
    { label: "Fine", px: 4 },
    { label: "Medium", px: 9 },
    { label: "Thick", px: 18 },
    { label: "Huge", px: 32 },
] as const;

type Style = { color: string; size: number };
type Point = StrokePointData;

type DrawingBoardProps = {
    roomCode: string;
    canDraw: boolean;
    /** Changes every turn — the canvas wipes itself. */
    turnKey: number;
    /** Shown under the canvas when the viewer can't draw. */
    status?: ReactNode;
    /** Phase overlays, laid over the canvas. */
    children?: ReactNode;
};

export default function DrawingBoard({ roomCode, canDraw, turnKey, status, children }: DrawingBoardProps) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const drawingRef = useRef(false);
    const lastLocalRef = useRef<Point | null>(null);
    const lastRemoteRef = useRef<Point | null>(null);
    const remoteStyleRef = useRef<Style>({ color: PALETTE[0].hex, size: 9 });
    const lastEmitRef = useRef(0);
    const pendingPointRef = useRef<Point | null>(null);

    const [color, setColor] = useState<string>(PALETTE[3].hex);
    const [size, setSize] = useState<number>(SIZES[1].px);
    const [erasing, setErasing] = useState(false);

    const ctx = () => canvasRef.current?.getContext("2d") ?? null;

    const drawSegment = useCallback((from: Point | null, to: Point, style: Style) => {
        const c = ctx();
        if (!c) return;
        c.globalCompositeOperation = style.color === PAPER ? "source-over" : "darken";
        c.strokeStyle = style.color;
        c.lineWidth = style.size;
        c.lineCap = "round";
        c.lineJoin = "round";
        c.beginPath();
        c.moveTo(from?.x ?? to.x, from?.y ?? to.y);
        c.lineTo(to.x, to.y);
        c.stroke();
    }, []);

    const wipe = useCallback(() => {
        const c = ctx();
        if (c) c.clearRect(0, 0, W, H);
    }, []);

    // Back the canvas at device pixel ratio, drawing in the fixed 800×500 space.
    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        canvas.width = W * dpr;
        canvas.height = H * dpr;
        canvas.getContext("2d")?.setTransform(dpr, 0, 0, dpr, 0, 0);
    }, []);

    // New turn → blank paper.
    useEffect(() => {
        wipe();
        lastLocalRef.current = null;
        lastRemoteRef.current = null;
    }, [turnKey, wipe]);

    // Replay the drawer's strokes for everyone else.
    useEffect(() => {
        const onStart = (data: StrokeStartData) => {
            remoteStyleRef.current = { color: data.color, size: data.size };
            lastRemoteRef.current = { x: data.x, y: data.y };
            drawSegment(null, data, remoteStyleRef.current);
        };
        const onDraw = (data: StrokePointData) => {
            drawSegment(lastRemoteRef.current, data, remoteStyleRef.current);
            lastRemoteRef.current = data;
        };
        const onEnd = () => {
            lastRemoteRef.current = null;
        };
        const onSnapshot = ({ strokes }: CanvasSnapshot) => {
            wipe();
            for (const stroke of strokes) {
                const style = { color: stroke.color, size: stroke.size };
                let previous: Point | null = null;
                for (let i = 0; i + 1 < stroke.points.length; i += 2) {
                    const point = { x: stroke.points[i], y: stroke.points[i + 1] };
                    drawSegment(previous, point, style);
                    previous = point;
                }
                // If the drawer is mid-stroke, live points continue from here.
                remoteStyleRef.current = style;
                lastRemoteRef.current = previous;
            }
        };

        socket.on(EVENTS.START_STROKE, onStart);
        socket.on(EVENTS.DRAW_STROKE, onDraw);
        socket.on(EVENTS.END_STROKE, onEnd);
        socket.on(EVENTS.CLEAR_CANVAS, wipe);
        socket.on(EVENTS.CANVAS_SNAPSHOT, onSnapshot);

        // Ask only once we're listening, so the snapshot can't arrive too early.
        socket.emit(EVENTS.GET_CANVAS, { roomCode });

        return () => {
            socket.off(EVENTS.START_STROKE, onStart);
            socket.off(EVENTS.DRAW_STROKE, onDraw);
            socket.off(EVENTS.END_STROKE, onEnd);
            socket.off(EVENTS.CLEAR_CANVAS, wipe);
            socket.off(EVENTS.CANVAS_SNAPSHOT, onSnapshot);
        };
    }, [roomCode, drawSegment, wipe]);

    const style: Style = { color: erasing ? PAPER : color, size: erasing ? Math.max(size, 18) : size };

    const toPoint = (clientX: number, clientY: number): Point => {
        const rect = canvasRef.current!.getBoundingClientRect();
        return {
            x: ((clientX - rect.left) / rect.width) * W,
            y: ((clientY - rect.top) / rect.height) * H,
        };
    };

    const flush = () => {
        if (pendingPointRef.current) {
            socket.emit(EVENTS.DRAW_STROKE, { roomCode, ...pendingPointRef.current });
            pendingPointRef.current = null;
            lastEmitRef.current = performance.now();
        }
    };

    const onPointerDown = (e: PointerEvent<HTMLCanvasElement>) => {
        if (!canDraw || (e.pointerType === "mouse" && e.button !== 0)) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        const point = toPoint(e.clientX, e.clientY);
        drawingRef.current = true;
        lastLocalRef.current = point;
        drawSegment(null, point, style);
        socket.emit(EVENTS.START_STROKE, { roomCode, ...point, ...style });
        lastEmitRef.current = performance.now();
    };

    const onPointerMove = (e: PointerEvent<HTMLCanvasElement>) => {
        if (!canDraw || !drawingRef.current) return;
        // Coalesced events give the local line full pointer resolution.
        const events = e.nativeEvent.getCoalescedEvents?.() ?? [e.nativeEvent];
        for (const ev of events.length ? events : [e.nativeEvent]) {
            const point = toPoint(ev.clientX, ev.clientY);
            drawSegment(lastLocalRef.current, point, style);
            lastLocalRef.current = point;
            pendingPointRef.current = point;
        }
        if (performance.now() - lastEmitRef.current >= EMIT_INTERVAL_MS) flush();
    };

    const onPointerUp = () => {
        if (!drawingRef.current) return;
        drawingRef.current = false;
        flush();
        lastLocalRef.current = null;
        socket.emit(EVENTS.END_STROKE, { roomCode });
    };

    const clearAll = () => {
        if (canDraw) socket.emit(EVENTS.CLEAR_CANVAS, { roomCode });
    };

    return (
        // Width follows the available height too, so canvas + toolbar always fit the viewport.
        <div className="mx-auto flex w-full min-w-0 flex-col gap-3 lg:w-[min(100%,calc((100dvh-300px)*1.6))]">
            <div className="relative overflow-hidden rounded-[22px] bg-blank shadow-[var(--shadow-card)]">
                <canvas
                    ref={canvasRef}
                    aria-label={canDraw ? "Drawing canvas — draw your word" : "The drawer's canvas"}
                    role="img"
                    onPointerDown={onPointerDown}
                    onPointerMove={onPointerMove}
                    onPointerUp={onPointerUp}
                    onPointerCancel={onPointerUp}
                    className={cn(
                        "block aspect-[8/5] w-full touch-none",
                        canDraw ? "cursor-crosshair" : "cursor-default"
                    )}
                />
                {children}
            </div>

            {canDraw ? (
                <div
                    role="toolbar"
                    aria-label="Drawing tools"
                    className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 rounded-[22px] bg-panel px-4 py-2 shadow-[var(--shadow-panel)]"
                >
                    <div
                        role="group"
                        aria-label="Colour"
                        className="flex flex-wrap items-center justify-center gap-1 sm:gap-1.5"
                    >
                        {PALETTE.map((swatch) => {
                            const selected = !erasing && color === swatch.hex;
                            return (
                                <button
                                    key={swatch.hex}
                                    type="button"
                                    aria-label={swatch.name}
                                    aria-pressed={selected}
                                    title={swatch.name}
                                    onClick={() => {
                                        setColor(swatch.hex);
                                        setErasing(false);
                                    }}
                                    className={cn(
                                        "size-6 cursor-pointer rounded-full transition-transform duration-150 hover:scale-110 sm:size-7",
                                        selected && "ring-[3px] ring-blue ring-offset-2 ring-offset-panel"
                                    )}
                                    style={{ backgroundColor: swatch.hex }}
                                />
                            );
                        })}
                    </div>

                    <div role="group" aria-label="Brush size" className="flex items-center gap-1">
                        {SIZES.map((option) => (
                            <button
                                key={option.px}
                                type="button"
                                aria-label={`${option.label} brush`}
                                aria-pressed={size === option.px}
                                title={`${option.label} brush`}
                                onClick={() => setSize(option.px)}
                                className={cn(
                                    "grid size-10 cursor-pointer place-items-center rounded-full transition-colors",
                                    size === option.px ? "bg-blue-mist" : "hover:bg-blue/[0.07]"
                                )}
                            >
                                <span
                                    aria-hidden="true"
                                    className="rounded-full bg-ink"
                                    style={{
                                        width: Math.min(26, option.px + 2),
                                        height: Math.min(26, option.px + 2),
                                    }}
                                />
                            </button>
                        ))}
                    </div>

                    <div className="flex items-center gap-1">
                        <button
                            type="button"
                            aria-pressed={erasing}
                            onClick={() => setErasing((value) => !value)}
                            className={cn(
                                "inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full px-3.5 text-sm font-bold text-blue transition-colors",
                                erasing ? "bg-blue-mist" : "hover:bg-blue/[0.07]"
                            )}
                        >
                            <Icon name="eraser" size={18} /> Eraser
                        </button>
                        <button
                            type="button"
                            onClick={clearAll}
                            className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full px-3.5 text-sm font-bold text-pink-deep transition-colors hover:bg-pink-wash"
                        >
                            <Icon name="trash" size={18} /> Clear
                        </button>
                    </div>
                </div>
            ) : status ? (
                <p className="text-center text-[15px] font-bold text-blue">{status}</p>
            ) : null}
        </div>
    );
}
