/**
 * Doodly's sound effects, synthesized with Web Audio — no files to load.
 * Short, soft, printy: think a riso drum thunking, not an arcade.
 *
 * Mute is remembered per device. Audio only starts after the player's first
 * interaction (browsers require it), so nothing plays on page load.
 */

export type SoundName =
    | "join"
    | "turnStart"
    | "yourTurn"
    | "correct"
    | "someoneGuessed"
    | "close"
    | "tick"
    | "turnEnd"
    | "gameOver";

const MUTE_KEY = "doodly:muted";
const listeners = new Set<() => void>();
let context: AudioContext | null = null;
let muted = readMuted();

function readMuted(): boolean {
    try {
        return typeof window !== "undefined" && localStorage.getItem(MUTE_KEY) === "1";
    } catch {
        return false;
    }
}

export function isMuted(): boolean {
    return muted;
}

export function setMuted(value: boolean): void {
    muted = value;
    try {
        localStorage.setItem(MUTE_KEY, value ? "1" : "0");
    } catch {
        // Not remembered — still applies for this visit.
    }
    listeners.forEach((listener) => listener());
}

/** For useSyncExternalStore. */
export function subscribeMuted(listener: () => void): () => void {
    listeners.add(listener);
    return () => listeners.delete(listener);
}

function audio(): AudioContext | null {
    if (typeof window === "undefined") return null;
    if (!context) {
        const Ctor =
            window.AudioContext ??
            (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!Ctor) return null;
        context = new Ctor();
    }
    if (context.state === "suspended") void context.resume();
    return context;
}

/** One enveloped oscillator note. */
function note(
    ctx: AudioContext,
    freq: number,
    start: number,
    duration: number,
    type: OscillatorType = "triangle",
    gain = 0.16
) {
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    amp.gain.setValueAtTime(0, start);
    amp.gain.linearRampToValueAtTime(gain, start + 0.012);
    amp.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(amp).connect(ctx.destination);
    osc.start(start);
    osc.stop(start + duration + 0.02);
}

/** A soft filtered-noise "thunk", like paper going through the drum. */
function thunk(ctx: AudioContext, start: number, gain = 0.22) {
    const length = Math.floor(ctx.sampleRate * 0.08);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length) ** 3;
    const source = ctx.createBufferSource();
    const filter = ctx.createBiquadFilter();
    const amp = ctx.createGain();
    source.buffer = buffer;
    filter.type = "lowpass";
    filter.frequency.value = 900;
    amp.gain.value = gain;
    source.connect(filter).connect(amp).connect(ctx.destination);
    source.start(start);
}

const RECIPES: Record<SoundName, (ctx: AudioContext, t: number) => void> = {
    join: (ctx, t) => note(ctx, 660, t, 0.12, "sine", 0.1),
    turnStart: (ctx, t) => {
        note(ctx, 392, t, 0.14);
        note(ctx, 587, t + 0.09, 0.2);
    },
    yourTurn: (ctx, t) => {
        thunk(ctx, t);
        note(ctx, 523, t + 0.02, 0.14);
        note(ctx, 659, t + 0.11, 0.14);
        note(ctx, 784, t + 0.2, 0.26);
    },
    // The overlap moment: a thunk and a bright major chord.
    correct: (ctx, t) => {
        thunk(ctx, t, 0.28);
        [523, 659, 784, 1047].forEach((f, i) => note(ctx, f, t + i * 0.045, 0.4, "triangle", 0.12));
    },
    someoneGuessed: (ctx, t) => {
        note(ctx, 784, t, 0.1, "sine", 0.1);
        note(ctx, 1047, t + 0.07, 0.16, "sine", 0.1);
    },
    close: (ctx, t) => {
        note(ctx, 440, t, 0.1, "square", 0.05);
        note(ctx, 466, t + 0.09, 0.14, "square", 0.05);
    },
    tick: (ctx, t) => note(ctx, 1200, t, 0.05, "sine", 0.06),
    turnEnd: (ctx, t) => {
        thunk(ctx, t, 0.18);
        note(ctx, 587, t, 0.16);
        note(ctx, 440, t + 0.12, 0.26);
    },
    gameOver: (ctx, t) => {
        thunk(ctx, t, 0.26);
        [523, 659, 784].forEach((f, i) => note(ctx, f, t + i * 0.12, 0.22));
        note(ctx, 1047, t + 0.36, 0.6, "triangle", 0.14);
    },
};

export function play(name: SoundName): void {
    if (muted) return;
    const ctx = audio();
    if (!ctx) return;
    try {
        RECIPES[name](ctx, ctx.currentTime + 0.01);
    } catch {
        // Audio glitches never break the game.
    }
}
