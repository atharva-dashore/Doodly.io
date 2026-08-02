import { jersey25, raleway } from "@/lib/fonts";
import { MoveRight } from "lucide-react";
import Image from "next/image";

type Feature = "create_room" | "join_code" | "join_friends";

type ActionCardProps = {
    feature: Feature;
    onClick?: () => void;
};

const FEATURES = {
    create_room: {
        title: "CREATE ROOM",
        description: "Create a private room and invite your friends!",
        color: "text-lime-400",
        underline: "/green_dash.png",
        icon: "/create_room.png",
    },

    join_code: {
        title: "JOIN WITH CODE",
        description: "Enter a room code and join your friends!",
        color: "text-orange-400",
        underline: "/orange_dash.png",
        icon: "/join_room.png",
    },

    join_friends: {
        title: "JOIN FRIENDS",
        description: "See your friends and join their room!",
        color: "text-violet-400",
        underline: "/purple_dash.png",
        icon: "/join_frnd.png",
    },
} as const;

export default function ActionCard({ feature, onClick }: ActionCardProps) {

    const { title, description, color, underline, icon } = FEATURES[feature];

    return (
        <button
            onClick={onClick} className="flex h-[138px] w-[420px] items-center justify-between rounded-lg border-2 border-dashed border-white/45 px-6 py-18 transition hover:bg-white/[0.03] text-left" >

            <div className="flex items-start gap-5">

                <Image src={icon} alt="" width={48} height={48} draggable={false} className="mt-1 select-none" />

                <div>

                    <h2 className={`text-[24px] tracking-[0.06em] ${color} ${jersey25.className}`}>
                        {title}
                    </h2>

                    <Image src={underline} alt="" width={150} height={12} draggable={false} className="-mt-1 select-none" />

                    <p className={`mt-2 max-w-[210px] text-[14px] text-white/90 ${raleway.className}`}>
                        {description}
                    </p>

                </div>

            </div>

            <MoveRight size={42} strokeWidth={1.7} className={`${color} transition-transform duration-300 group-hover:translate-x-2`} />

        </button>
    );
}