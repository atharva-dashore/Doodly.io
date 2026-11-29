"use client";

import Image from "next/image";
import { UsersRound, UserRound, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { raleway } from "@/lib/fonts";
import { motion } from "framer-motion";
import { USERNAME_RULES } from "../../../../shared/validation";


export default function QuickJoinCard({ username, setUsername, onQuickJoin }: any) {

    return (
        <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3, ease: "easeOut" }}
            className="flex w-full max-w-[540px] md:max-w-none xl:max-w-[540px] mx-auto bg-white/3 flex-col items-center rounded-lg border-2 border-dashed border-white/45 px-5 sm:px-10 md:px-14 xl:px-10 py-6 md:py-8 xl:py-6"
        >

            {/* <UsersRound size={34} strokeWidth={1.6} className="text-white" /> */}
            <Image src="/people.png" alt="people" width={190} height={34} className="w-[150px] sm:w-[190px] h-auto motion-safe:animate-[idle-bob_5s_ease-in-out_infinite]" />

            <h2 className="mt-3 text-[24px] sm:text-[30px] tracking-[0.08em] text-white">
                QUICK JOIN
            </h2>

            <p className={`mt-2 text-center text-[14px] sm:text-[15px] leading-6 text-white/85 ${raleway.className}`}>
                Jump into a random public room and start drawing!
            </p>

            <div className="mt-7 w-full">

                <p className="mb-2 text-[16px] tracking-[0.08em] text-white">
                    USERNAME
                </p>

                <div className="group flex h-[52px] items-center border border-white/55 px-4 transition-colors focus-within:border-white">

                    <UserRound size={24} strokeWidth={1.8} className="text-white/75 transition-transform group-focus-within:translate-x-0.5" />

                    <input
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        maxLength={USERNAME_RULES.MAX_LENGTH}
                        placeholder="Enter your username..."
                        className="ml-3 h-full w-full bg-transparent text-[16px] text-white placeholder:text-white/45 outline-none"
                    />

                </div>

            </div>

            <button onClick={onQuickJoin} className="group relative mt-7 flex h-[64px] sm:h-[72px] w-full items-center justify-center overflow-hidden border-1 border-white transition hover:bg-white/[0.03] hover:-translate-y-0.5 active:translate-y-0.5">

                <Image src="/play_bg2.png" alt="" fill className="pointer-events-none object-cover opacity-50" />

                <Image src="/star_left.png" alt="" width={30} height={30} className="absolute left-4 sm:left-8 w-6 h-6 sm:w-[30px] sm:h-[30px] transition group-hover:-rotate-12 group-hover:-translate-x-0.5" />

                <span className="z-10 text-[24px] sm:text-[30px] tracking-[0.08em] text-white">
                    PLAY NOW
                </span>

                <Image src="/star_right.png" alt="" width={30} height={30} className="absolute right-4 sm:right-8 w-6 h-6 sm:w-[30px] sm:h-[30px] transition group-hover:rotate-12 group-hover:translate-x-0.5" />

            </button>

            <div className="mt-5 flex items-center gap-2 self-start">

                <ShieldCheck size={18} strokeWidth={1.8} className="text-white/75" />

                <p className={`text-[13px] text-white/80 ${raleway.className}`}>
                    You'll join a random public room with other players.
                </p>

            </div>

        </motion.div>
    );
}