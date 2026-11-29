"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { Misprint } from "@/components/ui/Misprint";
import { Notice } from "@/components/ui/Notice";
import { SoundToggle } from "@/components/ui/SoundToggle";
import { Stamp } from "@/components/ui/Stamp";
import { USERNAME_RULES, normalizeRoomCode } from "../../../shared/validation";
import ExampleRound from "./ExampleRound";
import HowItWorks from "./HowItWorks";
import type { ConnectionState, HomeAction } from "./useEntrySession";

type HomeProps = {
    onQuickJoin: (username: string) => void;
    onCreateRoom: (username: string) => void;
    onJoinRoom: (roomCode: string, username: string) => void;
    /** Which request is in flight (buttons show progress, double-submits are blocked). */
    pending: HomeAction | null;
    connection: ConnectionState;
    error: string | null;
    onDismissError: () => void;
    /** Set when arriving from a shared room link (/?room=CODE). */
    initialRoomCode?: string;
};

const NAME_KEY = "doodly:name";

function readSavedName(): string {
    try {
        return localStorage.getItem(NAME_KEY) ?? "";
    } catch {
        return "";
    }
}

function saveName(name: string): void {
    try {
        localStorage.setItem(NAME_KEY, name);
    } catch {
        // Storage blocked — the name just won't be remembered.
    }
}

export default function Home({
    onQuickJoin,
    onCreateRoom,
    onJoinRoom,
    pending,
    connection,
    error,
    onDismissError,
    initialRoomCode = "",
}: HomeProps) {
    // The name field is uncontrolled so a remembered name can be filled in
    // after mount without a re-render.
    const nameRef = useRef<HTMLInputElement>(null);
    const [nameError, setNameError] = useState<string | null>(null);
    const [roomCode, setRoomCode] = useState(initialRoomCode);
    const [codeError, setCodeError] = useState<string | null>(null);

    const invited = normalizeRoomCode(initialRoomCode);
    const busy = pending !== null;
    const offline = connection !== "connected";

    useEffect(() => {
        const input = nameRef.current;
        const saved = readSavedName();
        if (input && saved && !input.value) input.value = saved;
    }, []);

    const takeName = (): string | null => {
        const name = nameRef.current?.value.trim() ?? "";

        if (!name) {
            setNameError("Type a name first.");
            nameRef.current?.focus();
            return null;
        }

        setNameError(null);
        saveName(name);
        return name;
    };

    const joinByCode = (code: string) => {
        const name = takeName();
        if (!name) return;

        const normalized = normalizeRoomCode(code);
        if (!normalized) {
            setCodeError("Room codes are 6 letters or numbers.");
            return;
        }

        setCodeError(null);
        onJoinRoom(normalized, name);
    };

    // Enter in the name field does the primary thing: join the invite, or Quick Play.
    const submitPrimary = (event: FormEvent) => {
        event.preventDefault();
        if (busy || offline) return;

        if (invited) {
            joinByCode(invited);
            return;
        }

        const name = takeName();
        if (name) onQuickJoin(name);
    };

    const submitCode = (event: FormEvent) => {
        event.preventDefault();
        if (busy || offline) return;
        joinByCode(roomCode);
    };

    const createPrivate = () => {
        if (busy || offline) return;
        const name = takeName();
        if (name) onCreateRoom(name);
    };

    const quickPlay = () => {
        if (busy || offline) return;
        const name = takeName();
        if (name) onQuickJoin(name);
    };

    return (
        <div id="top" className="halftone relative min-h-full overflow-x-clip font-sans text-ink">
            {/* The two inks as big flat shapes, overprinting where they meet. Decorative. */}
            {/* On phones they sit lower, behind the example round, never behind the form. */}
            <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-[1320px] overflow-hidden lg:h-[980px]"
            >
                <div className="absolute -right-[150px] top-[860px] size-[360px] rounded-full bg-pink opacity-90 mix-blend-multiply lg:-right-[140px] lg:top-[110px] lg:size-[620px]" />
                <div className="absolute -left-[110px] top-[990px] size-[320px] rounded-full bg-[#2f7fd0] opacity-90 mix-blend-multiply lg:left-auto lg:right-[140px] lg:top-[330px] lg:size-[520px]" />
            </div>

            <div className="relative mx-auto flex w-full max-w-[1440px] flex-col px-4 pb-16 pt-5 sm:px-8 lg:px-14 lg:pt-7">
                <header className="mb-8 flex items-center justify-between gap-6 lg:mb-10">
                    <Link href="/" aria-label="Doodly home" className="text-[34px] leading-none no-underline">
                        <Misprint offset={[0.08, 0.06]}>doodly</Misprint>
                    </Link>
                    <nav
                        aria-label="Main"
                        className="flex items-center gap-6 text-[17px] font-bold text-blue"
                    >
                        <a
                            href="#how-to-play"
                            className="underline decoration-2 underline-offset-[6px] hover:decoration-[3px]"
                        >
                            How to play
                        </a>
                        <SoundToggle />
                    </nav>
                </header>

                <main className="grid items-center gap-14 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
                    <section className="flex flex-col gap-7">
                        <h1 className="text-[clamp(72px,10.4vw,150px)] leading-[0.84] tracking-[-0.01em]">
                            <Misprint offset={[0.045, 0.03]} animate>
                                draw.
                                <br />
                                guess.
                                <br />
                                gotcha.
                            </Misprint>
                        </h1>
                        <p className="max-w-[42ch] text-[19px] font-medium leading-normal text-ink">
                            The drawer prints in pink, guessers in blue. Land the word and the two inks
                            overlap — that purple is you, guessing right. No sign-up, you’re in a game in
                            seconds.
                        </p>

                        {invited ? (
                            <p className="flex flex-wrap items-center gap-2 text-[17px] font-semibold">
                                <Stamp kind="host">Invite</Stamp>
                                You’ve been invited to room
                                <b className="text-lg tracking-[0.14em] text-blue">{invited}</b>
                            </p>
                        ) : null}

                        <form
                            onSubmit={submitPrimary}
                            className="flex max-w-[620px] flex-col gap-3"
                            noValidate
                        >
                            <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                                <Field
                                    ref={nameRef}
                                    label="Pick a name"
                                    size="lg"
                                    name="username"
                                    autoComplete="nickname"
                                    maxLength={USERNAME_RULES.MAX_LENGTH}
                                    placeholder="e.g. ink_goblin"
                                    error={nameError}
                                    wrapperClassName="flex-1"
                                    onChange={() => nameError && setNameError(null)}
                                />
                                <Button
                                    type="submit"
                                    variant="primary"
                                    size="lg"
                                    disabled={busy || offline}
                                    className={nameError ? "sm:mb-[28px]" : undefined}
                                >
                                    {invited
                                        ? pending === "join"
                                            ? "joining…"
                                            : `join ${invited.toLowerCase()}`
                                        : pending === "quick"
                                          ? "finding a game…"
                                          : "play now"}
                                </Button>
                            </div>
                            <ConnectionNote connection={connection} />
                        </form>

                        <div className="flex max-w-[620px] flex-wrap items-start gap-3">
                            {invited ? (
                                <Button variant="outline" onClick={quickPlay} disabled={busy || offline}>
                                    {pending === "quick" ? "Finding a game…" : "Quick play instead"}
                                </Button>
                            ) : null}
                            <Button variant="outline" onClick={createPrivate} disabled={busy || offline}>
                                {pending === "create" ? "Making your room…" : "Make a private room"}
                            </Button>

                            {!invited ? (
                                <form
                                    onSubmit={submitCode}
                                    className="flex flex-wrap items-start gap-3"
                                    noValidate
                                >
                                    <Field
                                        label="Join with a code"
                                        hideLabel
                                        name="roomCode"
                                        value={roomCode}
                                        onChange={(e) => {
                                            setRoomCode(e.target.value.toUpperCase());
                                            if (codeError) setCodeError(null);
                                        }}
                                        placeholder="Room code"
                                        maxLength={6}
                                        autoComplete="off"
                                        spellCheck={false}
                                        error={codeError}
                                        wrapperClassName="w-[160px]"
                                        className="uppercase tracking-[0.16em] placeholder:normal-case placeholder:tracking-normal"
                                    />
                                    <Button type="submit" variant="quiet" disabled={busy || offline}>
                                        {pending === "join" ? "Joining…" : "Join"}
                                    </Button>
                                </form>
                            ) : null}
                        </div>
                    </section>

                    <div className="relative lg:pl-10">
                        <div className="mx-auto max-w-[460px]">
                            <ExampleRound />
                        </div>
                    </div>
                </main>

                <ul className="mt-14 flex flex-wrap items-center gap-x-4 gap-y-2 text-base font-bold text-ink">
                    <li>No sign-up</li>
                    <li aria-hidden="true" className="size-2 rounded-full bg-pink" />
                    <li>Nobody can leak the word in chat</li>
                    <li aria-hidden="true" className="size-2 rounded-full bg-pink" />
                    <li>Refresh and keep your seat</li>
                </ul>

                <div className="mt-28 lg:mt-36">
                    <HowItWorks />
                </div>

                <footer className="mt-20 flex flex-wrap items-center justify-between gap-4 border-t-2 border-blue pt-6 text-sm font-bold text-ink-muted">
                    <span className="flex flex-col gap-1">
                        <span>Doodly — a drawing and guessing game</span>
                        <span className="font-medium">
                            No accounts, no tracking. Chat isn’t saved — rooms vanish when everyone leaves.
                        </span>
                    </span>
                    <a href="#top" className="text-blue underline decoration-2 underline-offset-4">
                        Back to top
                    </a>
                </footer>
            </div>

            <Notice message={error} onClose={onDismissError} />
        </div>
    );
}

/** Tells the player why the buttons are waiting — free-tier servers can take a while to wake. */
function ConnectionNote({ connection }: { connection: ConnectionState }) {
    if (connection === "connected") return null;

    return (
        <p role="status" className="flex items-center gap-2 pl-6 text-[15px] font-medium text-ink-muted">
            <span aria-hidden="true" className="inline-block size-2.5 animate-pulse rounded-full bg-pink" />
            {connection === "slow"
                ? "Still connecting — the game server may be waking up. This can take up to a minute."
                : "Connecting to the game server…"}
        </p>
    );
}
