"use client";

import { useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { Stamp } from "@/components/ui/Stamp";
import { cn } from "@/lib/cn";
import { GAME_STATE } from "../../../shared/gameState";
import type { PublicPlayer, PublicRoom } from "../../../shared/room";

/**
 * The room's players. In the lobby: join order, host + ready state. In a
 * game: score order, and each row carries its turn state in ink — pink for
 * the drawer, purple (overlap) once they've guessed, a blue ring while still
 * guessing, faded while away. The host can remove anyone but themself.
 */
type PlayerListProps = {
    room: PublicRoom;
    selfId?: string;
    isHost: boolean;
    onKick: (playerId: string) => void;
    onVoteKick: (playerId: string) => void;
};

export default function PlayerList({ room, selfId, isHost, onKick, onVoteKick }: PlayerListProps) {
    const [confirming, setConfirming] = useState<string | null>(null);
    const inLobby = room.gameState === GAME_STATE.LOBBY;
    const players = inLobby ? room.players : [...room.players].sort((a, b) => b.score - a.score);
    const guessed = new Set(room.guessedPlayerIds);

    return (
        <section
            aria-labelledby="players-title"
            className="flex h-full min-h-0 flex-col rounded-[22px] bg-panel p-4 shadow-[var(--shadow-panel)]"
        >
            <h2
                id="players-title"
                className="mb-3 flex items-baseline justify-between font-display text-[26px] leading-none text-blue"
            >
                players
                <span className="font-sans text-sm font-extrabold text-ink-muted">
                    {room.players.length}/{room.maxPlayers}
                </span>
            </h2>

            <ol className="-mx-1 flex min-h-0 flex-col gap-1.5 overflow-y-auto px-1">
                {players.map((player) => {
                    const self = player.id === selfId;
                    const state = rowState(room, player, guessed, inLobby);
                    const gained = room.turnScores[player.id] ?? 0;

                    return (
                        <li
                            key={player.id}
                            className={cn(
                                "flex flex-col gap-1 rounded-2xl px-3 py-2.5 transition-colors duration-300",
                                state === "guessed" && "bg-overlap text-panel",
                                state === "drawing" && "bg-pink-wash",
                                state === "away" && "opacity-60",
                                self && state !== "guessed" && "ring-2 ring-blue ring-inset"
                            )}
                        >
                            <div className="flex items-center gap-2">
                                <span className="min-w-0 flex-1 truncate text-[16px] font-extrabold">
                                    {player.username}
                                    {self ? <span className="font-semibold opacity-80"> (you)</span> : null}
                                </span>
                                {!inLobby ? (
                                    <span className="shrink-0 font-display text-[19px] leading-none tabular-nums">
                                        {player.score}
                                    </span>
                                ) : null}
                            </div>

                            <div className="flex items-center gap-1.5">
                                <StateStamp state={state} isHost={player.isHost} inLobby={inLobby} />
                                {!inLobby && state !== "final" && gained > 0 ? (
                                    <span
                                        className={cn(
                                            "text-xs font-extrabold",
                                            state === "guessed" ? "text-panel" : "text-overlap"
                                        )}
                                    >
                                        +{gained}
                                    </span>
                                ) : null}

                                {isHost && !self ? (
                                    confirming === player.id ? (
                                        <span className="ml-auto flex items-center gap-1 text-xs font-bold">
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    onKick(player.id);
                                                    setConfirming(null);
                                                }}
                                                className="h-8 cursor-pointer rounded-full bg-pink-deep px-3 text-panel"
                                            >
                                                Kick
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => setConfirming(null)}
                                                className="h-8 cursor-pointer rounded-full px-2 underline underline-offset-2"
                                            >
                                                Cancel
                                            </button>
                                        </span>
                                    ) : (
                                        <button
                                            type="button"
                                            aria-label={`Kick ${player.username}`}
                                            title={`Kick ${player.username}`}
                                            onClick={() => setConfirming(player.id)}
                                            className={cn(
                                                "ml-auto grid size-8 cursor-pointer place-items-center rounded-full transition-colors",
                                                state === "guessed"
                                                    ? "hover:bg-panel/15"
                                                    : "text-ink-muted hover:bg-blue/[0.08] hover:text-pink-deep"
                                            )}
                                        >
                                            <Icon name="kick" size={16} />
                                        </button>
                                    )
                                ) : !room.isPrivate && !self && selfId ? (
                                    <VoteKick
                                        room={room}
                                        target={player}
                                        selfId={selfId}
                                        onVote={onVoteKick}
                                        inverted={state === "guessed"}
                                    />
                                ) : null}
                            </div>
                        </li>
                    );
                })}
            </ol>
        </section>
    );
}

/** Public rooms: anyone can vote someone out; a majority of the others removes them. */
function VoteKick({
    room,
    target,
    selfId,
    onVote,
    inverted,
}: {
    room: PublicRoom;
    target: PublicPlayer;
    selfId: string;
    onVote: (playerId: string) => void;
    inverted: boolean;
}) {
    const votes = room.voteKicks[target.id] ?? [];
    const voted = votes.includes(selfId);
    const eligible = room.players.filter((player) => player.id !== target.id && player.isConnected).length;
    const needed = Math.floor(eligible / 2) + 1;

    return (
        <button
            type="button"
            disabled={voted}
            onClick={() => onVote(target.id)}
            title={voted ? "You voted to remove this player" : `Vote to remove ${target.username}`}
            className={cn(
                "ml-auto inline-flex h-8 cursor-pointer items-center gap-1 rounded-full px-2 text-xs font-bold transition-colors disabled:cursor-default",
                inverted ? "hover:bg-panel/15" : "text-ink-muted hover:bg-blue/[0.08] hover:text-pink-deep",
                voted && (inverted ? "bg-panel/15" : "bg-pink-wash text-pink-deep")
            )}
        >
            <Icon name="kick" size={14} />
            {votes.length > 0 ? (
                `${votes.length}/${needed}`
            ) : (
                <span className="sr-only-doodly">Vote to remove {target.username}</span>
            )}
        </button>
    );
}

type RowState = "drawing" | "guessed" | "guessing" | "away" | "ready" | "waiting" | "final";

function rowState(room: PublicRoom, player: PublicPlayer, guessed: Set<string>, inLobby: boolean): RowState {
    if (!player.isConnected) return "away";
    if (inLobby) return player.isReady ? "ready" : "waiting";
    // The game is over: turn states no longer mean anything — just scores.
    if (room.gameState === GAME_STATE.GAME_OVER) return "final";
    if (player.id === room.currentDrawerId) return "drawing";
    if (guessed.has(player.id)) return "guessed";
    return "guessing";
}

function StateStamp({ state, isHost, inLobby }: { state: RowState; isHost: boolean; inLobby: boolean }) {
    return (
        <>
            {state === "drawing" ? <Stamp kind="drawing">Drawing</Stamp> : null}
            {state === "guessed" ? (
                // On the purple row the chip inverts: panel-white with purple ink.
                <span className="inline-flex items-center gap-1 rounded-full bg-panel px-2 py-0.5 text-xs font-extrabold leading-[1.35] text-overlap">
                    Got it
                </span>
            ) : null}
            {state === "guessing" ? <Stamp kind="guessing">Guessing</Stamp> : null}
            {state === "away" ? <Stamp kind="away">Reconnecting</Stamp> : null}
            {state === "ready" ? <Stamp kind="ready">Ready</Stamp> : null}
            {state === "waiting" ? <Stamp kind="waiting">Not ready</Stamp> : null}
            {inLobby && isHost ? <Stamp kind="host">Host</Stamp> : null}
        </>
    );
}
