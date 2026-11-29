import Link from "next/link";
import { Misprint } from "@/components/ui/Misprint";

export const metadata = { title: "Page not found" };

export default function NotFound() {
    return (
        <main className="halftone grid min-h-dvh place-items-center px-6 py-16 font-sans text-ink">
            <div className="flex max-w-[520px] flex-col items-center gap-5 text-center">
                <h1 className="text-[clamp(110px,22vw,200px)] leading-[0.85]">
                    <Misprint offset={[0.05, 0.035]}>404</Misprint>
                </h1>
                <p className="text-[clamp(26px,4vw,34px)] font-display leading-tight text-blue">
                    this page got lost in the print run
                </p>
                <p className="text-[17px] font-medium">The link might be old, or the room may have closed.</p>
                <Link
                    href="/"
                    className="mt-2 inline-flex h-12 items-center rounded-full bg-blue px-7 font-display text-[19px] text-panel no-underline shadow-[4px_3px_0_0_var(--color-pink)] transition-shadow hover:shadow-[7px_5px_0_0_var(--color-pink)]"
                >
                    back to doodly
                </Link>
            </div>
        </main>
    );
}
