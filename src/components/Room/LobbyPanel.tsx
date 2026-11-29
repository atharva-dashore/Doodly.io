"use client";

import { useId, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Misprint } from "@/components/ui/Misprint";
import { cn } from "@/lib/cn";
import { inviteLink, useCopy } from "@/lib/useCopy";
import type { PublicRoom } from "../../../shared/room";
import { SETTINGS_LIMITS, type RoomSettings } from "../../../shared/settings";
import { GAME_CONFIG } from "../../../shared/game";

/**
 * The lobby, laid over the canvas: who's here, ready up, invite, and — for
 * the host — the game settings and the start button. Settings apply as soon
 * as they're changed; everyone sees them update live.
 */
type LobbyPanelProps = {
    room: PublicRoom;
    selfId?: string;
    isHost: boolean;
    onToggleReady: () => void;
    onStart: () => void;
    onUpdateSettings: (patch: Partial<RoomSettings>) => void;
};

const TURN_LENGTHS = [30, 45, 60, 80, 100, 120, 150, 180, 240];

export default function LobbyPanel({
    room,
    selfId,
    isHost,
    onToggleReady,
    onStart,
    onUpdateSettings,
}: LobbyPanelProps) {
    const self = room.players.find((player) => player.id === selfId);
    const readyCount = room.players.filter((player) => player.isReady).length;
    const enoughPlayers = room.players.length >= GAME_CONFIG.MIN_PLAYERS;
    const everyoneReady = readyCount === room.players.length;
    const canStart = enoughPlayers && everyoneReady;
    const [copied, copy] = useCopy();

    const startHint = !enoughPlayers
        ? "Invite at least one more player to start."
        : !everyoneReady
          ? `Waiting for ${room.players.length - readyCount} ${room.players.length - readyCount === 1 ? "player" : "players"} to ready up.`
          : "Everyone's ready.";

    return (
        <section
            aria-label="Lobby"
            className="rounded-[22px] bg-blank p-6 shadow-[var(--shadow-card)] sm:p-8"
        >
            <div className="grid w-full gap-8 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
                <div className="flex flex-col gap-4">
                    <h2 className="text-[clamp(44px,5vw,64px)] leading-none">
                        <Misprint>lobby</Misprint>
                    </h2>
                    <p className="text-[16px] font-semibold text-ink">
                        {room.players.length} of {room.maxPlayers} players · {readyCount} ready
                    </p>

                    <Button
                        variant={self?.isReady ? "outline" : "overlap"}
                        onClick={onToggleReady}
                        className="self-start"
                    >
                        {self?.isReady ? (
                            "Not ready yet"
                        ) : (
                            <>
                                <Icon name="check" size={18} strokeWidth={2.8} /> I’m ready
                            </>
                        )}
                    </Button>

                    {isHost ? (
                        <div className="flex flex-col gap-2">
                            <Button
                                variant="primary"
                                size="lg"
                                onClick={onStart}
                                disabled={!canStart}
                                className="self-start"
                            >
                                start game
                            </Button>
                            <p className="text-sm font-bold text-ink-muted" aria-live="polite">
                                {startHint}
                            </p>
                        </div>
                    ) : (
                        <p className="text-sm font-bold text-ink-muted">
                            The host starts the game once everyone’s ready.
                        </p>
                    )}

                    <button
                        type="button"
                        onClick={() => copy(inviteLink(room.roomCode))}
                        className="inline-flex h-11 cursor-pointer items-center gap-2 self-start rounded-full px-1 text-[15px] font-bold text-blue underline decoration-2 underline-offset-4"
                    >
                        <Icon name="link" size={18} />
                        {copied ? "Invite link copied!" : "Copy invite link"}
                    </button>
                </div>

                {isHost ? (
                    <HostSettings room={room} onUpdate={onUpdateSettings} />
                ) : (
                    <SettingsSummary room={room} />
                )}
            </div>
        </section>
    );
}

/* ---- Host settings ------------------------------------------------------ */

function HostSettings({
    room,
    onUpdate,
}: {
    room: PublicRoom;
    onUpdate: (patch: Partial<RoomSettings>) => void;
}) {
    const settings = room.settings;
    const range = (min: number, max: number) => Array.from({ length: max - min + 1 }, (_, i) => min + i);
    const [words, setWords] = useState((settings.customWords ?? []).join(", "));

    const parsedWords = words
        .split(/[,\n]/)
        .map((word) => word.trim())
        .filter(Boolean);
    const savedWords = (settings.customWords ?? []).join(", ");
    const wordsChanged = parsedWords.join(", ") !== savedWords;

    return (
        <section aria-label="Game settings" className="flex flex-col gap-3 rounded-[22px] bg-panel p-5">
            <h3 className="font-display text-[24px] leading-none text-blue">settings</h3>

            <div className="grid grid-cols-2 gap-3">
                <Select
                    label="Rounds"
                    value={settings.maxRounds}
                    options={range(SETTINGS_LIMITS.maxRounds.min, SETTINGS_LIMITS.maxRounds.max)}
                    onChange={(v) => onUpdate({ maxRounds: v })}
                />
                <Select
                    label="Turn length"
                    value={settings.turnDuration}
                    options={TURN_LENGTHS}
                    format={(v) => `${v}s`}
                    onChange={(v) => onUpdate({ turnDuration: v })}
                />
                <Select
                    label="Word choices"
                    value={settings.wordOptionCount}
                    options={range(SETTINGS_LIMITS.wordOptionCount.min, SETTINGS_LIMITS.wordOptionCount.max)}
                    onChange={(v) => onUpdate({ wordOptionCount: v })}
                />
                <Select
                    label="Letter hints"
                    value={settings.hintCount}
                    options={range(SETTINGS_LIMITS.hintCount.min, SETTINGS_LIMITS.hintCount.max)}
                    format={(v) => (v === 0 ? "Off" : String(v))}
                    onChange={(v) => onUpdate({ hintCount: v })}
                />
                <Select
                    label="Max players"
                    value={settings.maxPlayers}
                    options={range(
                        Math.max(SETTINGS_LIMITS.maxPlayers.min, room.players.length),
                        SETTINGS_LIMITS.maxPlayers.max
                    )}
                    onChange={(v) => onUpdate({ maxPlayers: v })}
                />
            </div>

            <div className="flex flex-col gap-2">
                <label htmlFor="custom-words" className="text-sm font-extrabold text-ink">
                    Custom words{" "}
                    <span className="font-semibold text-ink-muted">
                        — comma separated, only you can see them
                    </span>
                </label>
                <textarea
                    id="custom-words"
                    value={words}
                    onChange={(e) => setWords(e.target.value)}
                    rows={3}
                    placeholder="e.g. office chair, lava lamp, bubble tea"
                    className="resize-y rounded-2xl border-2 border-blue bg-blank px-4 py-2.5 text-[15px] font-semibold text-ink placeholder:font-medium placeholder:text-ink-faint focus-visible:shadow-[0_0_0_3px_var(--color-blue)] focus-visible:outline-none"
                />
                <div className="flex flex-wrap items-center gap-3">
                    <Button
                        size="sm"
                        variant="quiet"
                        disabled={!wordsChanged || parsedWords.length > SETTINGS_LIMITS.customWords.maxCount}
                        onClick={() => onUpdate({ customWords: parsedWords })}
                    >
                        Save words
                    </Button>
                    <span className="text-sm font-bold text-ink-muted">{settings.customWordCount} saved</span>
                </div>
                <label className="flex cursor-pointer items-center gap-2.5 text-[15px] font-bold text-ink">
                    <input
                        type="checkbox"
                        checked={settings.customWordsOnly}
                        onChange={(e) => onUpdate({ customWordsOnly: e.target.checked })}
                        className="size-5 cursor-pointer accent-[var(--color-blue)]"
                    />
                    Use only my words
                    <span className="font-semibold text-ink-muted">
                        (needs {SETTINGS_LIMITS.customWords.minForCustomOnly}+)
                    </span>
                </label>
            </div>
        </section>
    );
}

function Select({
    label,
    value,
    options,
    onChange,
    format = String,
}: {
    label: string;
    value: number;
    options: number[];
    onChange: (value: number) => void;
    format?: (value: number) => string;
}) {
    const id = useId();
    return (
        <div className="flex flex-col gap-1">
            <label htmlFor={id} className="text-sm font-extrabold text-ink">
                {label}
            </label>
            <select
                id={id}
                value={value}
                onChange={(e) => onChange(Number(e.target.value))}
                className="h-11 cursor-pointer rounded-full border-2 border-blue bg-blank px-4 text-[15px] font-bold text-ink focus-visible:shadow-[0_0_0_3px_var(--color-blue)] focus-visible:outline-none"
            >
                {options.map((option) => (
                    <option key={option} value={option}>
                        {format(option)}
                    </option>
                ))}
            </select>
        </div>
    );
}

/* ---- Read-only summary for everyone else -------------------------------- */

function SettingsSummary({ room }: { room: PublicRoom }) {
    const s = room.settings;
    const rows: Array<[string, ReactNode]> = [
        ["Rounds", s.maxRounds],
        ["Turn length", `${s.turnDuration}s`],
        ["Word choices", s.wordOptionCount],
        ["Letter hints", s.hintCount === 0 ? "Off" : s.hintCount],
        [
            "Custom words",
            s.customWordCount ? `${s.customWordCount}${s.customWordsOnly ? " (only these)" : ""}` : "None",
        ],
        ["Room", room.isPrivate ? "Private — invite only" : "Public — anyone can join"],
    ];

    return (
        <section aria-label="Game settings" className="flex flex-col gap-3 rounded-[22px] bg-panel p-5">
            <h3 className="font-display text-[24px] leading-none text-blue">this game</h3>
            <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-6 gap-y-2 text-[15px]">
                {rows.map(([term, detail]) => (
                    <div key={term} className="contents">
                        <dt className="font-bold text-ink-muted">{term}</dt>
                        <dd className={cn("font-extrabold text-ink")}>{detail}</dd>
                    </div>
                ))}
            </dl>
            <p className="text-sm font-semibold text-ink-muted">Only the host can change these.</p>
        </section>
    );
}
