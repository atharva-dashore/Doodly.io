"use client";

import Image from "next/image";
import { UsersRound, UserRound, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { raleway } from "@/lib/fonts";


export default function QuickJoinCard({ username, setUsername, onQuickJoin }: any) {

    return (
        <div className="flex w-[540px] bg-white/3 flex-col items-center rounded-lg border-2 border-dashed border-white/45 px-10 py-6">

            {/* <UsersRound size={34} strokeWidth={1.6} className="text-white" /> */}
            <Image src="/people.png" alt="people" width={190} height={34} />

            <h2 className="mt-3 text-[30px] tracking-[0.08em] text-white">
                QUICK JOIN
            </h2>

            <p className={`mt-2 text-center text-[15px] leading-6 text-white/85 ${raleway.className}`}>
                Jump into a random public room and start drawing!
            </p>

            <div className="mt-7 w-full">

                <p className="mb-2 text-[16px] tracking-[0.08em] text-white">
                    USERNAME
                </p>

                <div className="flex h-[52px] items-center border border-white/55 px-4">

                    <UserRound size={24} strokeWidth={1.8} className="text-white/75" />

                    <input
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        placeholder="Enter your username..."
                        className="ml-3 h-full w-full bg-transparent text-[16px] text-white placeholder:text-white/45 outline-none"
                    />

                </div>

            </div>

            <button onClick={() => console.log(username)} className="group relative mt-7 flex h-[72px] w-full items-center justify-center overflow-hidden border-1 border-white transition hover:bg-white/[0.03]">

                <Image src="/play_bg2.png" alt="" fill className="pointer-events-none object-cover opacity-50" />

                <Image src="/star_left.png" alt="" width={30} height={30} className="absolute left-8 transition group-hover:-rotate-12" />

                <span className="z-10 text-[30px] tracking-[0.08em] text-white" onClick={() => onQuickJoin(username)}>
                    PLAY NOW
                </span>

                <Image src="/star_right.png" alt="" width={30} height={30} className="absolute right-8 transition group-hover:rotate-12" />

            </button>

            <div className="mt-5 flex items-center gap-2 self-start">

                <ShieldCheck size={18} strokeWidth={1.8} className="text-white/75" />

                <p className={`text-[13px] text-white/80 ${raleway.className}`}>
                    You'll join a random public room with other players.
                </p>

            </div>

        </div>
    );
}