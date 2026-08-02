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
      <div className={`flex flex-col w-54 gap-2 tracking-wideest`}>
        <h2 className={`text-white mx-4 font-bold uppercase text-md tracking-widest ${raleway600.className}`}>
          Time Left
        </h2>
  
        <div className="flex self-auto items-center gap-3">
          {/* Icon */}
          <Clock4 size={34}/>
  
          {/* Time */}
          <span className={`text-3xl font-bold text-white tabular-nums ${oswald.className}`}>
            {String(minutes).padStart(2, "0")}:
            {String(seconds).padStart(2, "0")}
          </span>
        </div>
  
        {/* Progress Bar */}
        <div className="h-2 rounded-full border border-white overflow-hidden">
          <div
            className="h-full bg-white transition-all duration-1000 ease-linear"
            style={{ width: `${percentage}%` }}
          />
        </div>
      </div>
    );
  }