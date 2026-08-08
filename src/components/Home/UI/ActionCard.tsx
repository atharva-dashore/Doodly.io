import { ReactNode } from "react";
import { jersey25, raleway } from "@/lib/fonts";
import { Check, MoveRight } from "lucide-react";
import Image from "next/image";

type Feature = "create_room" | "join_code" | "join_friends";

type ActionCardProps = {
    feature: Feature;
    active?: boolean;
    children?: ReactNode;
    onClick?: () => void;
    onSubmit?: () => void;
};

const FEATURES = {
    create_room: {
        title: "CREATE ROOM",
        description: "Create a private room and invite your friends!",
        color: "text-lime-400",
        hoverBg: "hover:bg-lime-400/[0.05]",
        underline: "/green_dash.png",
        icon: "/create_room.png",
    },

    join_code: {
        title: "JOIN WITH CODE",
        description: "Enter a room code and join your friends!",
        color: "text-orange-400",
        hoverBg: "hover:bg-orange-400/[0.05]",
        underline: "/orange_dash.png",
        icon: "/join_room.png",
    },

    join_friends: {
        title: "JOIN FRIENDS",
        description: "See your friends and join their room!",
        color: "text-violet-400",
        hoverBg: "hover:bg-violet-400/[0.05]",
        underline: "/purple_dash.png",
        icon: "/join_frnd.png",
    },
} as const;

export default function ActionCard({ feature, active = false, children, onClick, onSubmit }: ActionCardProps) {
    const { title, description, color, hoverBg, underline, icon } = FEATURES[feature];

    return (
        <div onClick={!active ? onClick : undefined} className={`group relative flex h-auto min-h-[124px] sm:h-[138px] w-full items-center justify-between overflow-hidden rounded-lg border-2 border-dashed border-white/45 px-4 sm:px-6 py-3 sm:py-0 text-left transition-all duration-300 ${active ? "scale-[1.02] bg-white/[0.06] shadow-[0_0_25px_rgba(255,255,255,0.08)]" : `${hoverBg} hover:-translate-y-0.5`}`}>

            <div className="flex w-full items-start gap-3 sm:gap-5">

                <Image src={icon} alt="" width={48} height={48} draggable={false} className={`mt-1 h-9 w-9 sm:h-12 sm:w-12 select-none transition-all duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 ${active ? "scale-110" : ""}`} />

                <div className="flex-1 min-w-0">

                    <h2 className={`text-[19px] sm:text-[24px] tracking-[0.06em] ${color} ${jersey25.className}`}>
                        {title}
                    </h2>

                    <Image src={underline} alt="" width={150} height={12} draggable={false} className="-mt-1 select-none w-[110px] sm:w-[150px] h-auto origin-left transition-transform duration-300 group-hover:scale-x-105" />

                    <div className="relative mt-2 h-[54px] sm:h-[48px]">

                        <div className={`absolute left-0 top-0 w-full transition-all duration-300 ${active ? "-translate-y-3 opacity-0 pointer-events-none" : "translate-y-0 opacity-100"}`}>
                            <p className={`max-w-full sm:max-w-[210px] text-[13px] sm:text-[14px] text-white/90 ${raleway.className}`}>
                                {description}
                            </p>
                        </div>

                        <div onClick={(e) => e.stopPropagation()} className={`absolute left-0 top-0 w-full transition-all duration-300 ${active ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0 pointer-events-none"}`}>
                            {children}
                        </div>

                    </div>

                </div>

            </div>

            <button onClick={(e) => {
                e.stopPropagation();
                active ? onSubmit?.() : onClick?.();
            }} className="ml-3 sm:ml-5 shrink-0 transition-transform duration-300 hover:scale-110">

                <div className="relative h-8 w-8 sm:h-10 sm:w-10">

                    <MoveRight size={32} strokeWidth={1.7} className={`absolute inset-0 h-full w-full transition-all duration-300 group-hover:translate-x-1 ${color} ${active ? "rotate-90 scale-0 opacity-0" : "rotate-0 scale-100 opacity-100"}`} />

                    <Check size={30} strokeWidth={2} className={`absolute inset-0 h-full w-full transition-all duration-300 ${color} ${active ? "rotate-0 scale-100 opacity-100" : "-rotate-90 scale-0 opacity-0"}`} />

                </div>

            </button>

        </div>
    );
}