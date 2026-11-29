"use client";

import { useEffect, useState } from "react";
import { Card } from "@/components/ui/Card";
import { Icon } from "@/components/ui/Icon";
import { cn } from "@/lib/cn";
import { useReducedMotion } from "@/lib/useReducedMotion";

/**
 * The home page's proof: a whole round printing on a loop. The drawer's
 * slice prints stroke by stroke in pink, blue guesses roll in, a hint letter
 * lands, someone gets close, then someone gets it — blue on pink, purple.
 * All demonstration data, labelled "Example round".
 *
 * Reduced motion shows the finished round, still.
 */

type Line = { at: number; kind: "chat" | "close" | "got"; who: string; text: string };

const STEP_MS = 850;
const LAST_STEP = 11;
const HOLD_STEPS = 4;

const LINES: Line[] = [
    { at: 4, kind: "chat", who: "tofu_wizard", text: "triangle??" },
    { at: 6, kind: "chat", who: "sleepyhead", text: "is it a cheese wedge" },
    { at: 8, kind: "close", who: "sleepyhead", text: "“pizzza” is close! Only you see this." },
    { at: 10, kind: "got", who: "ink_goblin", text: "ink_goblin got it · +94" },
];

// Which letters of PIZZA show at each step: hidden → hints → solved.
function wordAt(step: number): string[] {
    if (step >= 10) return ["p", "i", "z", "z", "a"];
    if (step >= 7) return ["p", "_", "z", "z", "_"];
    if (step >= 5) return ["p", "_", "_", "z", "_"];
    return ["_", "_", "_", "_", "_"];
}

export default function ExampleRound() {
    const reduced = useReducedMotion();
    // Open mid-drawing so the first impression is a round in progress, not a blank card.
    const [tick, setTick] = useState(5);

    useEffect(() => {
        if (reduced) return;
        const timer = setInterval(() => setTick((t) => (t + 1) % (LAST_STEP + HOLD_STEPS)), STEP_MS);
        return () => clearInterval(timer);
    }, [reduced]);

    const step = reduced ? LAST_STEP : Math.min(tick, LAST_STEP);
    const drawn = (from: number) => step >= from;
    const seconds = Math.max(9, 48 - step * 3);
    const solved = step >= 10;
    const word = wordAt(step);

    return (
        <Card tilt={-2} className="px-6 pb-6 pt-5" aria-label="Example round">
            <div className="flex items-baseline justify-between gap-4">
                <p className="text-sm font-extrabold text-blue">Example round · mochi draws</p>
                <p className="font-display text-[34px] leading-none text-ink tabular-nums" aria-hidden="true">
                    0:{String(seconds).padStart(2, "0")}
                </p>
            </div>

            <p
                className="mb-2 mt-1 flex gap-[0.16em] font-display text-[clamp(34px,3.6vw,46px)] leading-[1.15] text-blue"
                aria-label={solved ? "The word was pizza" : "Word: five letters"}
            >
                {word.map((letter, i) => (
                    <span
                        key={i}
                        className={cn(
                            "inline-block w-[0.66em] text-center transition-colors duration-300",
                            solved && "text-overlap"
                        )}
                    >
                        {letter}
                    </span>
                ))}
            </p>

            <svg
                viewBox="0 0 560 300"
                role="img"
                aria-label="A pizza slice printed in pink ink"
                className="block h-auto w-full rounded-[14px] bg-blank"
            >
                <g
                    fill="none"
                    stroke="var(--color-pink)"
                    strokeWidth="6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    style={{ mixBlendMode: "multiply" }}
                >
                    <Stroke on={drawn(1)} d="M150 62 Q 285 26 420 66" />
                    <Stroke on={drawn(2)} d="M146 70 Q 285 40 424 76 L 300 270 Z" duration={900} />
                    <Stroke on={drawn(3)} d="M244 118 a 18 18 0 1 0 36 0 a 18 18 0 1 0 -36 0" />
                    <Stroke on={drawn(3)} d="M315 140 a 15 15 0 1 0 30 0 a 15 15 0 1 0 -30 0" />
                    <Stroke on={drawn(4)} d="M279 196 a 13 13 0 1 0 26 0 a 13 13 0 1 0 -26 0" />
                </g>
                {/* Flat pink fill printed slightly off the outlines — the misregistration. */}
                <g fill="var(--color-pink)" opacity="0.32" style={{ mixBlendMode: "multiply" }}>
                    <Dot on={drawn(3)} cx={266} cy={121} r={15} />
                    <Dot on={drawn(3)} cx={334} cy={143} r={12} />
                    <Dot on={drawn(4)} cx={296} cy={199} r={10} />
                </g>
                <g
                    fill="none"
                    stroke="var(--color-pink)"
                    strokeWidth="5"
                    strokeLinecap="round"
                    opacity="0.7"
                    style={{ mixBlendMode: "multiply" }}
                >
                    <Stroke on={drawn(5)} d="M214 132 q 4 18 -2 30" />
                    <Stroke on={drawn(5)} d="M372 112 q 6 14 2 26" />
                </g>
            </svg>

            <ul className="mt-4 flex min-h-[112px] flex-col gap-1.5 text-[15px] leading-snug" aria-live="off">
                {LINES.filter((line) => step >= line.at).map((line) => (
                    <li key={line.at} className="animate-[line-in_260ms_var(--ease-out-expo)]">
                        {line.kind === "chat" ? (
                            <>
                                <b className="text-blue">{line.who}</b>{" "}
                                <span className="text-ink">{line.text}</span>
                            </>
                        ) : line.kind === "close" ? (
                            <span className="inline-block rounded-xl bg-pink-wash px-3 py-1 font-bold text-pink-deep">
                                {line.text}
                            </span>
                        ) : (
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-overlap px-3 py-1 font-extrabold text-panel animate-[overlap-bloom_420ms_var(--ease-out-expo)]">
                                <Icon name="check" size={15} strokeWidth={3} />
                                {line.text}
                            </span>
                        )}
                    </li>
                ))}
            </ul>
        </Card>
    );
}

function Stroke({ d, on, duration = 650 }: { d: string; on: boolean; duration?: number }) {
    return (
        <path
            d={d}
            pathLength={1}
            strokeDasharray="1"
            strokeDashoffset={on ? 0 : 1}
            style={{ transition: `stroke-dashoffset ${on ? duration : 0}ms cubic-bezier(0.25, 1, 0.5, 1)` }}
        />
    );
}

function Dot({ cx, cy, r, on }: { cx: number; cy: number; r: number; on: boolean }) {
    return (
        <circle
            cx={cx}
            cy={cy}
            r={r}
            style={{
                opacity: on ? 1 : 0,
                transition: on ? "opacity 400ms ease-out 250ms" : "none",
            }}
        />
    );
}
