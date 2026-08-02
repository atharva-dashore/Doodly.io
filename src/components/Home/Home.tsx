import BlueprintBackground from "@/components/blueprintBackground/blueprintBackground";
import BlueprintFrame from "@/components/blueprintBackground/BlueprintFrame";
import Sidebar from "@/components/Home/UI/sidebar";
import ActionCard from "@/components/Home/UI/ActionCard";
import QuickJoinCard from "@/components/Home/UI/quickJoin";
import TipCard from "@/components/Home/UI/tipCard";

import Image from "next/image";
import { bungee } from "@/lib/fonts";
import { useState } from "react";

export default function Home({ onCreateRoom, onJoinRoom, onQuickJoin } : any) {

    const [username, setUsername] = useState<String>("Atharva")
    const [roomcode, setRoomcode] = useState("")



    return (
        <BlueprintBackground>
            <BlueprintFrame>
                <div className="relative h-[calc(100vh-32px)] overflow-hidden">

                    {/* Decorations */}

                    <Image src="/left_pin.png" alt="" width={185} height={185} draggable={false} className="hidden lg:block absolute -top-7 -left-2 pointer-events-none select-none" />
                    <Image src="/pin_corner.png" alt="" width={148} height={118} draggable={false} className="hidden lg:block absolute -top-2 -right-1 pointer-events-none select-none" />
                    <Image src="/paper_corner.png" alt="" width={150} height={150} draggable={false} className="hidden lg:block absolute bottom-0 left-0 pointer-events-none select-none" />
                    <Image src="/triangle_scale.png" alt="" width={150} height={150} draggable={false} className="hidden lg:block absolute bottom-3 right-3 pointer-events-none select-none" />

                    {/* <Image src="/bm2.png" alt="" width={62} height={62} draggable={false} className="hidden lg:block absolute top-[120px] left-[42px] pointer-events-none select-none opacity-90" />
                    <Image src="/bm1.png" alt="" width={48} height={48} draggable={false} className="hidden lg:block absolute top-[118px] right-[120px] pointer-events-none select-none opacity-90" /> */}

                    <div className="grid h-full grid-cols-[260px_1fr] gap-12 px-10 py-8">

                        {/* Sidebar */}

                        <div className="hidden border-0 border-red-500 lg:flex pb-0">
                            <Sidebar />
                        </div>





                        {/* Main */}

                        <div className="flex h-full flex-col border-0 border-emerald-500">

                            {/*Logo*/}
                            <div className="flex items-start justify-around border-0">
                                <div className="flex flex-col gap-1">
                                    <div className="flex items-end">
                                        <Image src="/skribbl.png" alt="Skribbl" width={500} height={300} draggable="false" />
                                        <Image src="/io.png" alt="Skribbl" width={65} height={300} draggable="false" className="self-end" />
                                    </div>
                                    <div>
                                        <Image src="/dash.png" alt="Skribbl" width={450} height={300} draggable="false" className="-mt-2 translate-x-9  " />
                                    </div>
                                    <div className={`flex gap-3 self-center items-center text-white/70 border-0 border-yellow-500 ${bungee.className}`}>
                                        <span>PLAY.</span>
                                        <span>GUESS.</span>
                                        <span>HAVE FUN!</span>
                                        <Image src="/smiley.png" alt="Skribbl" width={30} height={300} draggable="false" className="" />
                                    </div>
                                </div>

                                <div>
                                    <Image src="/bm1.png" alt="Skribbl" width={50} height={300} draggable="false" className="" />
                                </div>
                            </div>


                            {/* Body */}

                            <div className="mt-0 flex flex-1 gap-6 px-5 border-0 border-red-500">

                                {/* Left Side */}

                                <div className="flex w-[560px] flex-col">

                                    <div className="pt-5">
                                        <QuickJoinCard username={username} setUsername={setUsername} onQuickJoin={onQuickJoin} />
                                    </div>

                                    {/* <div className="mt-5 px-8">
                                        <TipCard tip="The faster you guess, the more points you earn!" />
                                    </div> */}

                                </div>

                                {/* Right Side */}

                                <div className="flex flex-1 flex-col gap-4 pt-1">

                                    <ActionCard feature="create_room" onClick={() => onCreateRoom(username)} />

                                    <ActionCard feature="join_code" onClick={() => onJoinRoom(roomcode, username)} />
        {/* Testing */}                 <input value={roomcode}
                                        onChange={(e) => setRoomcode(e.target.value)} 
                                        type="text" 
                                        placeholder="Enter room code" 
                                        className="border outline-none" />

                                    <ActionCard feature="join_friends" />

                                </div>

                            </div>




                        </div>








                    </div>

                </div>
            </BlueprintFrame>
        </BlueprintBackground>
    );
}