import BlueprintBackground from "@/components/blueprintBackground/blueprintBackground";
import BlueprintFrame from "@/components/blueprintBackground/BlueprintFrame";
import Sidebar from "@/components/Home/UI/sidebar";
import ActionCard from "@/components/Home/UI/ActionCard";
import QuickJoinCard from "@/components/Home/UI/quickJoin";
import ContentPrompt from "../components/contentPrompt";
import Toast from "../components/toast";

import Image from "next/image";
import { bungee } from "@/lib/fonts";
import { Menu } from "lucide-react";
import { useEffect, useState } from "react";
import { motion, MotionConfig } from "framer-motion";

export default function Home({ onCreateRoom, onJoinRoom, onQuickJoin, error, onDismissError, initialRoomCode = "" }: any) {

    const [username, setUsername] = useState("")
    const [roomcode, setRoomcode] = useState("")

    const [showPrompt, setShowPrompt] = useState(false)
    const [promptType, setPromptType] = useState<"about" | "howToPlay">("about")

    const openPrompt = (type: "about" | "howToPlay") => {
        setPromptType(type);
        setShowPrompt(true);
    };

    const [isSidebarOpen, setIsSidebarOpen] = useState(false);

    // Arriving from a shared room link opens the Join card with the code filled in.
    const [activeCard, setActiveCard] = useState<"create_room" | "join_code" | null>(
        initialRoomCode ? "join_code" : null
    );

    const [roomCode, setRoomCode] = useState<string>(initialRoomCode);
    const [allowMidJoin, setAllowMidJoin] = useState(false);

    const [formError, setFormError] = useState<string | null>(null);
    const toastMessage = formError ?? error ?? null;

    const dismissToast = () => {
        setFormError(null);
        onDismissError?.();
    };

    useEffect(() => {
        if (!toastMessage) return;

        const timeout = setTimeout(dismissToast, 4000);
        return () => clearTimeout(timeout);
    }, [toastMessage]);

    // Every entry point (quick join, create, join by code) uses the one
    // username field in the Quick Join card.
    const requireUsername = (): string | null => {
        const name = username.trim();

        if (!name) {
            setFormError("Please enter a username to continue.");
            return null;
        }

        return name;
    };

    const handleQuickJoin = () => {
        const name = requireUsername();
        if (name) onQuickJoin(name);
    };

    const handleCreateRoom = () => {
        const name = requireUsername();
        if (name) onCreateRoom(name, allowMidJoin);
    };

    const handleJoinRoom = () => {
        const name = requireUsername();
        if (!name) return;

        if (!roomCode.trim()) {
            setFormError("Please enter a room code.");
            return;
        }

        onJoinRoom(roomCode.trim(), name);
    };



    return (
        <MotionConfig reducedMotion="user">
        <BlueprintBackground>
            <BlueprintFrame>
                <div className="relative min-h-[calc(100vh-32px)] sm:min-h-[calc(100vh-24px)] xl:h-[calc(100vh-32px)]">

                    {/* Decorations — the only source of continuous idle motion on
                        the page; tiny drift/wobble so they read as physical
                        objects resting on the blueprint sheet, not UI chrome. */}

                    <Image src="/left_pin.png" alt="" width={185} height={185} draggable={false} className="hidden xl:block absolute -top-7 -left-3 pointer-events-none select-none motion-safe:animate-[clip-wobble_7s_ease-in-out_infinite]" />
                    <Image src="/pin_corner.png" alt="" width={148} height={118} draggable={false} className="hidden xl:block absolute -top-2 -right-1 pointer-events-none select-none motion-safe:animate-[clip-wobble_8.5s_ease-in-out_infinite] [animation-delay:-2s]" />
                    <Image src="/paper_corner.png" alt="" width={150} height={150} draggable={false} className="hidden xl:block absolute bottom-0 left-0 pointer-events-none select-none motion-safe:animate-[paper-drift_11s_ease-in-out_infinite]" />
                    <Image src="/triangle_scale.png" alt="" width={120} height={120} draggable={false} className="hidden xl:block absolute bottom-2 right-3 pointer-events-none select-none motion-safe:animate-[paper-drift_13s_ease-in-out_infinite] [animation-delay:-4s]" />

                    {/* <Image src="/bm2.png" alt="" width={62} height={62} draggable={false} className="hidden lg:block absolute top-[120px] left-[42px] pointer-events-none select-none opacity-90" />
                    <Image src="/bm1.png" alt="" width={48} height={48} draggable={false} className="hidden lg:block absolute top-[118px] right-[120px] pointer-events-none select-none opacity-90" /> */}

                    {/* Mobile / tablet menu toggle */}
                    <button
                        type="button"
                        onClick={() => setIsSidebarOpen(true)}
                        aria-label="Open menu"
                        className="xl:hidden absolute left-3 top-3 md:left-4 md:top-4 z-30 flex h-10 w-10 md:h-11 md:w-11 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 transition-colors"
                    >
                        <Menu size={20} />
                    </button>

                    <div className="grid h-full grid-cols-1 xl:grid-cols-[260px_1fr] gap-2 md:gap-4 xl:gap-12 px-4 sm:px-6 md:px-10 py-6 md:py-8">

                        {/* Sidebar */}

                        <Sidebar
                            isOpen={isSidebarOpen}
                            onClose={() => setIsSidebarOpen(false)}
                            onAboutClick={() => openPrompt("about")}
                            onHowToPlayClick={() => openPrompt("howToPlay")}
                        />





                        {/* Main */}

                        <div className="flex h-full flex-col border-0 border-emerald-500">

                            {/*Logo*/}
                            <motion.div
                                initial={{ opacity: 0, y: -10 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.5, ease: "easeOut" }}
                                className="flex flex-col xl:flex-row items-center xl:items-start justify-center xl:justify-around gap-2 pt-8 sm:pt-0 md:pt-6 xl:pt-0"
                            >
                                <div className="flex flex-col items-center xl:items-start gap-1">
                                    <motion.div
                                        initial={{ clipPath: "inset(0 100% 0 0)", opacity: 0.4 }}
                                        animate={{ clipPath: "inset(0 0% 0 0)", opacity: 1 }}
                                        transition={{ duration: 0.7, delay: 0.15, ease: [0.65, 0, 0.35, 1] }}
                                        className="flex items-end"
                                    >
                                        <Image src="/doodly.png" alt="doodle" width={500} height={300} draggable="false" priority className="w-[220px] sm:w-[280px] md:w-[360px] lg:w-[420px] xl:w-[500px] h-auto" />
                                        <Image src="/io.png" alt="Skribbl" width={65} height={300} draggable="false" priority className="w-[29px] sm:w-[36px] md:w-[47px] lg:w-[55px] xl:w-[65px] h-auto self-end" />
                                    </motion.div>
                                    <div>
                                        <Image src="/dash.png" alt="Skribbl" width={450} height={300} draggable="false" priority className="w-[198px] sm:w-[252px] md:w-[324px] lg:w-[378px] xl:w-[450px] h-auto -mt-2 translate-x-[8%]" />
                                    </div>
                                    <div className={`flex gap-2 sm:gap-3 self-center items-center text-sm sm:text-base text-white/70 border-0 border-yellow-500 ${bungee.className}`}>
                                        <span>PLAY.</span>
                                        <span>GUESS.</span>
                                        <span>HAVE FUN!</span>
                                        <Image src="/smiley.png" alt="Skribbl" width={30} height={300} draggable="false" className="w-5 sm:w-6 lg:w-[30px] h-auto" />
                                    </div>
                                </div>

                                <div className="hidden xl:block">
                                    <Image src="/bm1.png" alt="Skribbl" width={50} height={300} draggable="false" className="w-9 lg:w-[50px] h-auto" />
                                </div>
                            </motion.div>


                            {/* Body */}

                            <div className="mt-4 md:mt-8 xl:mt-0 flex flex-col xl:flex-row xl:flex-wrap flex-1 gap-6 md:gap-8 px-0 sm:px-5 md:mx-auto md:max-w-2xl lg:max-w-3xl xl:max-w-none xl:mx-0 pb-6 md:pb-10 xl:pb-0">

                                {/* Left Side */}

                                <div className="flex w-full xl:flex-1 xl:basis-[480px] xl:min-w-[420px] xl:max-w-[560px] flex-col mx-auto xl:mx-0">

                                    <div className="pt-0 xl:pt-5">
                                        <QuickJoinCard username={username} setUsername={setUsername} onQuickJoin={handleQuickJoin} />
                                    </div>

                                    {/* <div className="mt-5 px-8">
                                        <TipCard tip="The faster you guess, the more points you earn!" />
                                    </div> */}

                                </div>

                                {/* Right Side */}

                                <div className="flex flex-1 xl:basis-[360px] xl:min-w-[320px] flex-col gap-4 md:gap-6 xl:gap-4 pt-1">

                                    <motion.div
                                        initial={{ opacity: 0, y: 10 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{ duration: 0.4, delay: 0.35, ease: "easeOut" }}
                                    >
                                        <ActionCard
                                            feature="create_room"
                                            active={activeCard === "create_room"}
                                            onClick={() => setActiveCard("create_room")}
                                            onSubmit={handleCreateRoom}
                                        >
                                            <label className="flex items-center gap-3 text-white">
                                                <input
                                                    type="checkbox"
                                                    checked={allowMidJoin}
                                                    onChange={(e) => setAllowMidJoin(e.target.checked)}
                                                />
                                                Allow Mid-game Joining
                                            </label>
                                        </ActionCard>
                                    </motion.div>

                                    <motion.div
                                        initial={{ opacity: 0, y: 10 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{ duration: 0.4, delay: 0.45, ease: "easeOut" }}
                                    >
                                        <ActionCard
                                            feature="join_code"
                                            active={activeCard === "join_code"}
                                            onClick={() => setActiveCard("join_code")}
                                            onSubmit={handleJoinRoom}
                                        >
                                            <input
                                                value={roomCode}
                                                onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                                                onKeyDown={(e) => {
                                                    if (e.key === "Enter") {
                                                        handleJoinRoom();
                                                    }
                                                }}
                                                placeholder="ROOM CODE"
                                                className="w-full rounded-md border border-white/40 bg-transparent px-3 py-2 text-white outline-none placeholder:text-white/50"
                                                autoFocus
                                            />
                                        </ActionCard>
                                    </motion.div>

                                    <motion.div
                                        initial={{ opacity: 0, y: 10 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{ duration: 0.4, delay: 0.55, ease: "easeOut" }}
                                    >
                                        <ActionCard feature="join_friends" />
                                    </motion.div>

                                </div>

                            </div>




                        </div>









                    </div>


                    {/* Prompt */}
                    {showPrompt && (
                        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm px-4">
                            <div
                                className="w-full sm:w-[90vw] max-w-3xl h-[85vh] sm:h-[80vh] max-h-[700px] bg-[#FDF8ED] rounded-2xl border-[3px] border-[#D8C9A5] shadow-2xl overflow-hidden relative" >

                                <button onClick={() => setShowPrompt(false)} className="absolute right-4 sm:right-5 top-3 sm:top-4 text-3xl font-bold text-[#173B63] hover:opacity-70" >
                                    ×
                                </button>

                                <div className="h-full overflow-y-auto p-5 sm:p-8">
                                    <ContentPrompt type={promptType} />
                                </div>
                            </div>
                        </div>
                    )}


                    {/* Toast */}
                    {toastMessage && (
                        <div className="fixed inset-x-4 bottom-4 sm:inset-x-auto sm:right-6 sm:bottom-6 z-50">
                            <Toast message={toastMessage} onClose={dismissToast} />
                        </div>
                    )}

                </div>
            </BlueprintFrame>
        </BlueprintBackground>
        </MotionConfig>
    );
}
