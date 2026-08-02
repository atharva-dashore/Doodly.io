"use client";

import { PublicRoom } from "../../../../shared/room";
import { oswald, raleway, raleway600 } from "@/lib/fonts";
import { Pencil } from "lucide-react";

type WordSelectionProps = {
    room: PublicRoom;
    onSelectWord: (word: string) => void;
};

export default function WordSelection({ room, onSelectWord }: WordSelectionProps) {

    const wordOptions = room.wordOptions

    if (!wordOptions?.length) {
        return null;
    }


    return (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/35">
            <div className="border border-white/30 bg-[#003062]/90 p-8 flex flex-col items-center gap-8 min-w-[420px]">
                <div className="flex items-center gap-2">
                    <Pencil size={22} />
                    <p className={`${oswald.className} text-2xl tracking-wide`}>
                        Choose a word to draw
                    </p>
                </div>
                <div className="flex gap-3 w-full">
                    {wordOptions.map((word, index) => (
                        <button
                            key={word}
                            type="button"
                            onClick={() => onSelectWord(word)}
                            className={`${raleway600.className} flex-1 border border-white/40 px-8 py-4 text-lg hover:bg-white/10 hover:scale-105 transition-all cursor-pointer`}
                        >
                            <span className={`block text-xs text-white/60 mb-1 ${raleway.className}`}>
                                Option {index + 1}
                            </span>
                            {word}
                        </button>
                    ))}
                </div>
            </div>
        </div>
    );
}
