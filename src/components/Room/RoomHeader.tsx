import Link from "next/link";
import { Misprint } from "@/components/ui/Misprint";
import { SoundToggle } from "@/components/ui/SoundToggle";
import { cn } from "@/lib/cn";
import { GAME_STATE } from "../../../shared/gameState";
import type { PublicRoom } from "../../../shared/room";

/**
 * Top bar: wordmark + round on the left, the word in the middle, the clock on
 * the right. The middle always answers "what's going on right now".
 */
type RoomHeaderProps = {
    room: PublicRoom;
    isDrawer: boolean;
    hasGuessed: boolean;
    secondsLeft: number;
    drawerName: string;
};

export default function RoomHeader({ room, isDrawer, hasGuessed, secondsLeft, drawerName }: RoomHeaderProps) {
    const inGame = room.gameState !== GAME_STATE.LOBBY;

    return (
        <header className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-6 gap-y-3 lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
            <div className="flex items-center gap-4">
                <Link href="/" aria-label="Doodly home" className="text-[28px] leading-none no-underline">
                    <Misprint offset={[0.08, 0.06]}>doodly</Misprint>
                </Link>
                {inGame ? (
                    <span className="whitespace-nowrap text-[15px] font-extrabold text-ink">
                        Round {room.currentRound} of {room.maxRounds}
                    </span>
                ) : null}
            </div>

            <div className="col-span-2 row-start-2 flex justify-center lg:col-span-1 lg:row-start-auto">
                <Centre room={room} isDrawer={isDrawer} hasGuessed={hasGuessed} drawerName={drawerName} />
            </div>

            <div className="col-start-2 row-start-1 flex items-center justify-end gap-4 lg:col-start-3">
                {room.phaseEndsAt ? <Clock seconds={secondsLeft} total={room.phaseDuration} /> : null}
                <SoundToggle />
            </div>
        </header>
    );
}

function Centre({ room, isDrawer, hasGuessed, drawerName }: Omit<RoomHeaderProps, "secondsLeft">) {
    switch (room.gameState) {
        case GAME_STATE.LOBBY:
            return <p className="text-lg font-extrabold text-blue">Lobby — waiting to start</p>;
        case GAME_STATE.WORD_SELECTION:
            return (
                <p className="text-lg font-extrabold text-blue">
                    {isDrawer ? "Pick your word" : `${drawerName} is picking a word…`}
                </p>
            );
        case GAME_STATE.GAME_OVER:
            return <p className="text-lg font-extrabold text-blue">Game over</p>;
        default:
            return <WordHint room={room} isDrawer={isDrawer} hasGuessed={hasGuessed} />;
    }
}

/** The word as tiles: blue letters, hidden slots as rules, purple once you know it. */
function WordHint({
    room,
    isDrawer,
    hasGuessed,
}: {
    room: PublicRoom;
    isDrawer: boolean;
    hasGuessed: boolean;
}) {
    const hint = room.wordHint ?? [];
    const letters = hint.filter((char) => /[A-Za-z0-9_]/.test(char)).length;
    const knows = isDrawer || hasGuessed || room.gameState === GAME_STATE.TURN_END;
    const caption = isDrawer
        ? "Your word — draw it"
        : hasGuessed
          ? "You got it!"
          : `${letters} letters${hint.some((char) => /[A-Za-z0-9]/.test(char)) ? " · hints revealed" : ""}`;

    return (
        <div className="flex flex-col items-center gap-1">
            <p
                className={cn(
                    "flex flex-wrap justify-center font-display text-[clamp(32px,3.6vw,50px)] leading-none",
                    knows ? (isDrawer ? "text-blue" : "text-overlap") : "text-blue"
                )}
                aria-label={knows ? `Word: ${room.currentWord ?? ""}` : `Word: ${letters} letters`}
            >
                {hint.map((char, i) =>
                    char === " " ? (
                        <span key={i} aria-hidden="true" className="w-[0.55em]" />
                    ) : char === "_" ? (
                        <span
                            key={i}
                            aria-hidden="true"
                            className="mx-[0.06em] inline-block h-[0.95em] w-[0.6em] border-b-[0.09em] border-current"
                        />
                    ) : (
                        <span key={i} aria-hidden="true" className="mx-[0.03em] inline-block lowercase">
                            {char}
                        </span>
                    )
                )}
            </p>
            <p className="text-[13px] font-bold text-ink-muted">{caption}</p>
        </div>
    );
}

/** Countdown: big numerals over a draining pink bar; urgent in the last 10 seconds. */
function Clock({ seconds, total }: { seconds: number; total: number }) {
    const urgent = seconds <= 10;
    const fraction = total > 0 ? Math.min(1, seconds / total) : 0;

    return (
        <div
            className="flex flex-col items-end gap-1.5"
            role="timer"
            aria-live="off"
            aria-label={`${seconds} seconds left`}
        >
            <span
                className={cn(
                    "font-display text-[38px] leading-none tabular-nums transition-colors",
                    urgent ? "text-pink-deep" : "text-ink"
                )}
            >
                {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}
            </span>
            <span className="h-2.5 w-[180px] overflow-hidden rounded-full bg-blue-mist">
                <span
                    className={cn(
                        "block h-full rounded-full bg-pink transition-[width] duration-300 ease-linear",
                        urgent && "animate-pulse"
                    )}
                    style={{ width: `${fraction * 100}%` }}
                />
            </span>
        </div>
    );
}
