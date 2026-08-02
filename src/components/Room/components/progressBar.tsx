import { oswald } from "@/lib/fonts";
import { Check } from "lucide-react";

type RoundProgressProps = {
  currentRound: number;
  totalRounds: number;
};

export default function RoundProgress({
  currentRound,
  totalRounds,
}: RoundProgressProps) {
  return (
    <div className="flex flex-col gap-2">
      <h2 className={`text-white mx-1 font-bold uppercase tracking-wider text-lg ${oswald.className}`}>
        Round {currentRound} of {totalRounds}
      </h2>

      <div className="flex items-center">
        {Array.from({ length: totalRounds }).map((_, i) => (
          <div key={i} className="flex items-center">
            {/* Circle */}
            <div
              className={`w-4 h-4 rounded-full border-2 flex items-center justify-center transition-all
              ${
                i < currentRound
                  ? "bg-green-500 border-green-500"
                  : "border-white bg-transparent"
              }`}
            >
              {i < currentRound && (
                <Check size={14} className="text-white stroke-[3]" />
              )}
            </div>

            {/* Connecting Line */}
            {i !== totalRounds - 1 && (
              <div className="w-4 h-[2px] bg-white" />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}