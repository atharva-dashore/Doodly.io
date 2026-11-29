import type { ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Misprint } from "@/components/ui/Misprint";
import { cn } from "@/lib/cn";
import type { PublicRoom } from "../../../shared/room";

/** A wash of newsprint laid over the canvas, holding a phase's content. */
export function Overlay({ children, className }: { children: ReactNode; className?: string }) {
    return (
        <div
            className={cn(
                "absolute inset-0 z-10 flex items-center justify-center overflow-y-auto bg-[rgb(233_234_229/0.9)] p-5 animate-[notice-in_300ms_var(--ease-out-expo)]",
                className
            )}
        >
            {children}
        </div>
    );
}

/* ---- Word selection ---------------------------------------------------- */

export function WordChoice({
    options,
    seconds,
    onPick,
}: {
    options: string[];
    seconds: number;
    onPick: (word: string) => void;
}) {
    return (
        <Overlay>
            <div className="flex w-full max-w-[640px] flex-col items-center gap-6 text-center">
                <h2 className="text-[clamp(40px,5vw,64px)] leading-none">
                    <Misprint>pick a word</Misprint>
                </h2>
                <div className="flex w-full flex-wrap justify-center gap-3">
                    {options.map((word) => (
                        <button
                            key={word}
                            type="button"
                            onClick={() => onPick(word)}
                            className="min-w-[150px] cursor-pointer rounded-full border-[2.5px] border-blue bg-blank px-6 py-3.5 font-display text-[24px] lowercase leading-none text-blue shadow-[var(--shadow-lift)] transition-[transform,box-shadow,background-color] duration-200 hover:-translate-y-0.5 hover:bg-pink-wash hover:shadow-[4px_3px_0_0_var(--color-pink)] active:scale-[0.97]"
                        >
                            {word}
                        </button>
                    ))}
                </div>
                <p className="text-[15px] font-bold text-ink-muted">
                    You draw it, they guess it. Auto-picks in {seconds}s.
                </p>
            </div>
        </Overlay>
    );
}

export function ChoosingWait({ drawerName }: { drawerName: string }) {
    return (
        <Overlay>
            <div className="flex flex-col items-center gap-4 text-center">
                <p className="max-w-[18ch] font-display text-[clamp(32px,4vw,52px)] leading-[0.95] text-blue">
                    <span className="text-pink-deep">{drawerName}</span> is picking a word
                </p>
                <span aria-hidden="true" className="flex gap-2">
                    {[0, 1, 2].map((i) => (
                        <span
                            key={i}
                            className="size-3 animate-bounce rounded-full bg-pink"
                            style={{ animationDelay: `${i * 140}ms` }}
                        />
                    ))}
                </span>
                <p className="text-[15px] font-bold text-ink-muted">Get your guessing fingers ready.</p>
            </div>
        </Overlay>
    );
}

/* ---- Turn end: the word comes into register ----------------------------- */

export function TurnEnd({ room, drawerName }: { room: PublicRoom; drawerName: string }) {
    const gains = room.players
        .map((player) => ({ player, points: room.turnScores[player.id] ?? 0 }))
        .filter((entry) => entry.points > 0)
        .sort((a, b) => b.points - a.points);

    return (
        <Overlay>
            <div className="flex w-full max-w-[560px] flex-col items-center gap-5 text-center">
                <p className="text-[15px] font-extrabold text-ink-muted">The word was</p>
                <h2 className="text-[clamp(52px,7vw,96px)] lowercase leading-[0.9]">
                    {/* Pink lands first, blue registers on top — the signature reveal. */}
                    <Misprint animate offset={[0.05, 0.035]}>
                        {room.currentWord}
                    </Misprint>
                </h2>

                {gains.length ? (
                    <ol className="flex w-full flex-col gap-1.5">
                        {gains.map(({ player, points }) => (
                            <li
                                key={player.id}
                                className={cn(
                                    "flex items-center justify-between rounded-full px-4 py-2 text-[16px] font-extrabold",
                                    player.id === room.currentDrawerId
                                        ? "bg-pink-wash text-ink"
                                        : "bg-overlap text-panel"
                                )}
                            >
                                <span className="truncate">
                                    {player.username}
                                    {player.id === room.currentDrawerId ? " · drew it" : ""}
                                </span>
                                <span className="tabular-nums">+{points}</span>
                            </li>
                        ))}
                    </ol>
                ) : (
                    <p className="text-[17px] font-bold text-ink">
                        Nobody got it this time. Tough one, {drawerName}.
                    </p>
                )}
                <p className="text-sm font-bold text-ink-muted">Next turn starts in a moment…</p>
            </div>
        </Overlay>
    );
}

/* ---- Game over ----------------------------------------------------------- */

export function GameOver({
    room,
    isHost,
    seconds,
    onReturnToLobby,
}: {
    room: PublicRoom;
    isHost: boolean;
    seconds: number;
    onReturnToLobby: () => void;
}) {
    const standings = [...room.players].sort((a, b) => b.score - a.score);
    const top = standings[0]?.score ?? 0;
    const winners = standings.filter((player) => player.score === top);
    const headline = winners.length > 1 ? "it's a tie!" : `${winners[0]?.username ?? "nobody"} wins!`;

    return (
        <Overlay>
            <div className="flex w-full max-w-[560px] flex-col items-center gap-5 text-center">
                <h2 className="max-w-full break-words text-[clamp(44px,6vw,80px)] lowercase leading-[0.9]">
                    <Misprint animate>{headline}</Misprint>
                </h2>
                {winners.length > 1 ? (
                    <p className="text-[17px] font-bold text-ink">
                        {winners.map((player) => player.username).join(" & ")} share the top spot.
                    </p>
                ) : null}

                <ol className="flex w-full flex-col gap-1.5">
                    {standings.map((player, index) => {
                        const rank = standings.findIndex((other) => other.score === player.score) + 1;
                        const winner = player.score === top;
                        return (
                            <li
                                key={player.id}
                                className={cn(
                                    "flex items-center gap-3 rounded-full px-4 py-2 text-[16px] font-extrabold",
                                    winner ? "bg-overlap text-panel" : "bg-blank text-ink"
                                )}
                                style={{
                                    animation: `line-in 320ms var(--ease-out-expo) ${index * 70}ms both`,
                                }}
                            >
                                <span className="w-6 font-display text-[20px] leading-none">{rank}</span>
                                <span className="min-w-0 flex-1 truncate text-left">{player.username}</span>
                                {winner ? <Icon name="crown" size={18} /> : null}
                                <span className="tabular-nums">{player.score}</span>
                            </li>
                        );
                    })}
                </ol>

                {isHost ? (
                    <Button variant="primary" onClick={onReturnToLobby}>
                        back to lobby ({seconds}s)
                    </Button>
                ) : (
                    <p className="text-sm font-bold text-ink-muted">Back to the lobby in {seconds}s…</p>
                )}
            </div>
        </Overlay>
    );
}
