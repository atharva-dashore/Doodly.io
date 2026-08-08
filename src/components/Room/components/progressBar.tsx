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
    <div className="flex flex-col items-center gap-1.5 min-[440px]:gap-2 sm:gap-2 max-[700px]:scale-90">
      <h2 className={`text-white font-bold uppercase tracking-wider text-sm min-[440px]:text-base sm:text-base lg:text-lg text-center ${oswald.className}`}>
        Round {currentRound} of {totalRounds}
      </h2>

      <div className="flex items-center">
        {Array.from({ length: totalRounds }).map((_, i) => (
          <div key={i} className="flex items-center">
            {/* Circle */}
            <div
              className={`w-3 h-3 min-[440px]:w-3.5 min-[440px]:h-3.5 sm:w-3.5 sm:h-3.5 lg:w-4 lg:h-4 rounded-full border-2 flex items-center justify-center transition-all
              ${
                i < currentRound
                  ? "bg-green-500 border-green-500"
                  : "border-white bg-transparent"
              }`}
            >
              {i < currentRound && (
                <Check className="text-white stroke-[3] w-2.5 h-2.5 min-[440px]:w-3 min-[440px]:h-3 sm:w-3 sm:h-3 lg:w-3.5 lg:h-3.5" />
              )}
            </div>

            {/* Connecting Line */}
            {i !== totalRounds - 1 && (
              <div className="w-3 min-[440px]:w-3.5 sm:w-3.5 lg:w-4 h-[2px] bg-white" />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}