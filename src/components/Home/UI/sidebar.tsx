import { raleway } from "@/lib/fonts";
import { House, PlusSquare, LogIn, Settings, Info, CircleQuestionMark  } from "lucide-react";
import Image from "next/image";


const menu = [
  { icon: House, label: "HOME", active: true },
  { icon: Settings, label: "SETTINGS" },  
  { icon: Info, label: "ABOUT" },
  { icon: CircleQuestionMark, label: "How to Play" },
];

export default function Sidebar() {
  return (
    <aside className="flex flex-col relative items-center h-165 justify-start mt-25 scale-90">
      <div className="relative w-[265px] h-[450px] overflow border border-[#d8ccb5] bg-[#f4efe5] shadow-[0_14px_28px_rgba(0,0,0,0.18)]">

        <div className="absolute -top-10 -left-8"><Image src="/blue_tape.png" alt="Skribbl" width={100} height={100} priority /></div>

        <div className="absolute inset-0 bg-[repeating-linear-gradient(to_bottom,transparent_0px,transparent_27px,rgba(170,160,145,.28)_28px)]" />

        <div className="absolute left-[26px] top-0 h-full w-[2px] bg-[#e08a8a]" />

        <div className="relative gap-6 z-10 flex h-full flex-col justify-center">
          {menu.map((item) => {
            const Icon = item.icon;

            return (
              <button key={item.label} className={`flex h-[71px] items-center gap-6 px-9 transition-all ${item.active ? "text-[#153e71]" : "text-[#16457e]/90 hover:bg-blue-300/30 duration-400"}`}>
                <Icon size={30} strokeWidth={2} />
                <span className={`text-[17px] font-semibold tracking-[0.05em] `}>{item.label}</span>
              </button>
            );
          })}
        </div>

      </div>

      {/* <div className="absolute bottom-0 left-1 items-end justify-end ">
        <Image src="/quote.png" alt="Skribbl" width={250} height={38} priority />
      </div> */}

    </aside>
  );
}