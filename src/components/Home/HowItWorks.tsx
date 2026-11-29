import { Misprint } from "@/components/ui/Misprint";
import { Stamp } from "@/components/ui/Stamp";

/**
 * "How a round works", below the fold. A real sequence, so it is numbered —
 * big misprinted numerals on blue rules, not a row of identical cards.
 */
const STEPS = [
    {
        title: "Pick a name, hit play",
        body: "No account. Quick play drops you into the fullest open game, or starts one if none are open.",
    },
    {
        title: "Someone draws — in pink",
        body: "Each turn one player picks a word from a few options and draws it. Everyone else sees letters fill in as hints.",
    },
    {
        title: "Everyone guesses — in blue",
        body: "Type guesses as fast as you can. Faster correct guesses score more, and the drawer scores for every player who gets it.",
    },
    {
        title: "Highest score wins",
        body: "Everyone draws once per round. After the last round the scoreboard prints and the room heads back to the lobby for another go.",
    },
];

export default function HowItWorks() {
    return (
        <section id="how-to-play" aria-labelledby="how-to-play-title" className="scroll-mt-6">
            <div className="grid gap-x-16 gap-y-10 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
                <div className="flex flex-col gap-5">
                    <h2 id="how-to-play-title" className="text-[clamp(56px,7vw,92px)] leading-[0.9]">
                        <Misprint>how a round works</Misprint>
                    </h2>
                    <p className="max-w-[40ch] text-lg font-medium leading-relaxed text-ink">
                        Two inks, quick rounds, and a game that keeps itself fair so you can just play.
                    </p>
                    <ul className="mt-2 flex flex-col gap-3.5 text-[15px] font-medium leading-snug text-ink">
                        <li className="flex items-start gap-3">
                            <Stamp kind="guessed" className="mt-0.5 shrink-0">
                                Fair
                            </Stamp>
                            Once you guess, your chat only reaches the drawer and others who got it — nobody
                            can spoil the word.
                        </li>
                        <li className="flex items-start gap-3">
                            <Stamp kind="drawing" className="mt-0.5 shrink-0">
                                Close
                            </Stamp>
                            One letter off? You get a private nudge, and nobody else sees your near miss.
                        </li>
                        <li className="flex items-start gap-3">
                            <Stamp kind="away" className="mt-0.5 shrink-0">
                                Away
                            </Stamp>
                            Lost connection or hit refresh? Your seat and score wait for you for 30 seconds.
                        </li>
                    </ul>
                </div>

                <ol className="flex flex-col">
                    {STEPS.map((step, i) => (
                        <li
                            key={step.title}
                            className="grid grid-cols-[72px_minmax(0,1fr)] gap-x-5 border-t-2 border-blue py-6 last:border-b-2 sm:grid-cols-[96px_minmax(0,1fr)]"
                        >
                            <Misprint className="text-[64px] leading-[0.9] sm:text-[80px]">
                                <span aria-hidden="true">{i + 1}</span>
                            </Misprint>
                            <div className="flex flex-col gap-1.5 pt-1.5">
                                <h3 className="text-xl font-extrabold text-blue">{step.title}</h3>
                                <p className="max-w-[58ch] text-base font-medium leading-relaxed text-ink">
                                    {step.body}
                                </p>
                            </div>
                        </li>
                    ))}
                </ol>
            </div>
        </section>
    );
}
