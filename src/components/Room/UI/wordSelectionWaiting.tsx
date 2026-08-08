"use client";

import Image from "next/image";
import { oswald, raleway600 } from "@/lib/fonts";
import Timer from "../components/Timer";

type WordSelectionWaitingProps = {
    drawerName: string;
    timeLeft: number;
    totalTime: number;
};

export default function WordSelectionWaiting({
    drawerName,
    timeLeft,
    totalTime,
}: WordSelectionWaitingProps) {
    return (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/35 p-4">
            <div className="border border-white/30 bg-[#003062]/90 p-4 sm:p-8 flex flex-col items-center gap-4 sm:gap-6 w-full max-w-[420px] max-h-full overflow-y-auto">
                <span className="border-2 border-white/40 rounded-full w-16 h-16 overflow-hidden">
                    <Image src="/pfp.png" alt="" width={64} height={64} />
                </span>

                <p className={`${oswald.className} text-xl sm:text-2xl tracking-wide text-center flex flex-wrap items-center justify-center gap-1`}>
                    <span className={raleway600.className}>{drawerName}</span>
                    <span>is choosing a word</span>
                    <span className="inline-flex gap-1 ml-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-white animate-bounce [animation-delay:-0.3s]" />
                        <span className="w-1.5 h-1.5 rounded-full bg-white animate-bounce [animation-delay:-0.15s]" />
                        <span className="w-1.5 h-1.5 rounded-full bg-white animate-bounce" />
                    </span>
                </p>

                <Timer timeLeft={timeLeft} totalTime={totalTime} />
            </div>
        </div>
    );
}
