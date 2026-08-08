import { oswald, raleway, raleway600 } from '@/lib/fonts';
import { Clock4 } from 'lucide-react'


type TimerProps = {
    timeLeft: number;
    totalTime: number;
  };
  
  export default function Timer({ timeLeft, totalTime }: TimerProps) {
    const percentage = (timeLeft / totalTime) * 100;
  
    const minutes = Math.floor(timeLeft / 60);
    const seconds = timeLeft % 60;
  
    return (
      <div className={`flex flex-col items-center w-36 min-[440px]:w-44 sm:w-44 lg:w-48 xl:w-54 gap-1.5 min-[440px]:gap-2 sm:gap-2 tracking-wideest max-[700px]:scale-90`}>
        <h2 className={`hidden min-[600px]:block text-white font-bold uppercase text-sm min-[440px]:text-base sm:text-base lg:text-md tracking-widest text-center ${raleway600.className}`}>
          Time Left
        </h2>

        <div className="flex self-auto items-center justify-center gap-2.5 min-[440px]:gap-3 sm:gap-3">
          {/* Icon */}
          <Clock4 className="w-6 h-6 min-[440px]:w-7 min-[440px]:h-7 sm:w-7 sm:h-7 lg:w-8 lg:h-8" />

          {/* Time */}
          <span className={`text-xl min-[440px]:text-2xl sm:text-2xl lg:text-2xl xl:text-3xl font-bold text-white tabular-nums ${oswald.className}`}>
            {String(minutes).padStart(2, "0")}:
            {String(seconds).padStart(2, "0")}
          </span>
        </div>

        {/* Progress Bar */}
        <div className="w-full h-2 min-[440px]:h-2.5 sm:h-2.5 rounded-full border border-white overflow-hidden">
          <div
            className="h-full bg-white transition-all duration-1000 ease-linear"
            style={{ width: `${percentage}%` }}
          />
        </div>
      </div>
    );
  }