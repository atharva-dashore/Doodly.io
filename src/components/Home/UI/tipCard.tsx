import { raleway } from "@/lib/fonts";
import { Lightbulb } from "lucide-react";

type TipCardProps = {
    tip: string;
};

export default function TipCard({ tip }: TipCardProps) {
    return (
        <div className="flex h-auto min-h-[54px] w-full max-w-[600px] items-center rounded-lg border-2 border-dashed border-white/45 px-4 sm:px-8 py-2 sm:py-0">

            <div className="flex items-center text-sky-400">

                <Lightbulb size={25} strokeWidth={1.5} />

                <span className="text-[18px] tracking-[0.08em]">
                    TIP
                </span>

            </div>

            <div className="mx-8 h-8 w-px bg-white/35" />

            <p className={`text-[15px] text-white/90 ${raleway.className}`}>
                {tip}
            </p>

        </div>
    );
}