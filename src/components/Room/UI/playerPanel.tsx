import { raleway600 } from "@/lib/fonts";
import { Crown, X } from "lucide-react";
import Image from "next/image";
import { PublicPlayer } from "../../../../shared/room";

type PlayersPanelProps = {
    players: PublicPlayer[];
    isLobby?: boolean;
    currentSocketId?: string; // Add current socketId to identify the local user
    onReady?: () => void;     // Callback to trigger room ready action
    isHost?: boolean;         // Whether the local player is the host
    onStart?: () => void;     // Callback to trigger game start (host only)
    isOpen?: boolean;         // Mobile/tablet drawer open state
    onClose?: () => void;     // Mobile/tablet drawer close handler
};

export default function PlayersPanel({
    players,
    isLobby,
    currentSocketId,
    onReady,
    isHost,
    onStart,
    isOpen = false,
    onClose,
}: PlayersPanelProps) {

    const list = (
        <>
            <div className="flex flex-col items-center">
                <p className={`${raleway600.className} text-sm lg:text-base xl:text-lg tracking-widest`}>
                    PLAYERS
                </p>
                <Image src="/dash3.png" alt="dash" width={80} height={80} className="w-14 lg:w-16 xl:w-20 h-auto" />
                <div className="w-[85%] mt-2 border border-dashed border-white/45"></div>
            </div>

            <div className="border-0 flex flex-col gap-1.5 lg:gap-2 mt-2 lg:mt-3 overflow-y-auto min-h-0">
                {players.map((player, index) => {
                    const isSelf = player.id === currentSocketId;

                    // In the lobby, the current user gets a Ready / Unready toggle.
                    const showReadyButton = isLobby && isSelf;

                    return (
                        <div
                            key={player.id}
                            className={`p-1.5 lg:p-2 flex gap-1.5 lg:gap-2 items-center text-sm lg:text-base xl:text-lg ${raleway600.className} ${player.isConnected ? "" : "opacity-50"}`}
                            title={player.isConnected ? undefined : "Reconnecting…"}
                        >
                            <span className="text-sm lg:text-base xl:text-xl">{index + 1}.</span>

                            {/* Avatar border: Green if ready, Red if not ready */}
                            <span className={`border-2 ${player.isReady ? "border-green-500" : "border-red-500"} rounded-full w-7 h-7 lg:w-8 lg:h-8 xl:w-10 xl:h-10 object-cover overflow-hidden shrink-0`}>
                                <Image
                                    src="/pfp.png"
                                    alt="pfp"
                                    width={40}
                                    height={40}
                                    className="w-full h-full"
                                />
                            </span>

                            <div className="flex flex-1 items-center justify-between min-w-0">
                                <div className="flex items-center gap-1 min-w-0">
                                    <span className="truncate">{player.username}</span>
                                    {player.isHost && (
                                        <Crown className="text-yellow-400 w-3.5 h-3.5 lg:w-4 lg:h-4 shrink-0" />
                                    )}
                                    {!player.isConnected && (
                                        <span className="text-white/70 text-xs lg:text-sm shrink-0">
                                            (away)
                                        </span>
                                    )}
                                    {player.isDrawer && (
                                        <span className="text-orange-500 text-xs lg:text-sm shrink-0">
                                            (Drawer)
                                        </span>
                                    )}
                                </div>

                                {/* Right action/score display */}
                                {showReadyButton ? (
                                    <button
                                        type="button"
                                        onClick={onReady}
                                        className="text-xs lg:text-sm border p-1 px-2 hover:bg-gray-50/10 transition-all shrink-0"
                                    >
                                        {player.isReady ? "Unready" : "Ready"}
                                    </button>
                                ) : (
                                    <span className="text-sm lg:text-base xl:text-xl shrink-0">{player.score ?? 0}</span>
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>

            {isLobby && isHost && (
                <button
                    type="button"
                    onClick={onStart}
                    className={`mt-2 lg:mt-3 shrink-0 border-2 border-green-400 bg-green-600/80 py-1.5 lg:py-2 px-3 lg:px-4 text-xs sm:text-sm lg:text-base ${raleway600.className} hover:bg-green-500 transition-all cursor-pointer`}
                >
                    Start Game
                </button>
            )}
        </>
    );

    return (
        <>
            {/* Desktop: static side panel */}
            <aside className="hidden lg:flex w-[200px] xl:w-[260px] 2xl:w-[320px] shrink-0 border p-2 lg:p-3 flex-col select-none min-h-0">
                {list}
            </aside>

            {/* Mobile / tablet: slide-in drawer */}
            <div
                className={`fixed inset-0 z-[60] lg:hidden transition-opacity duration-300 ${isOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"}`}
                aria-hidden={!isOpen}
            >
                <div className="absolute inset-0 bg-black/50" onClick={onClose} />

                <aside
                    className={`absolute left-0 top-0 flex h-full w-[82vw] max-w-[320px] flex-col select-none border-r border-white/20 bg-[#003062] p-3 transition-transform duration-300 ease-out ${isOpen ? "translate-x-0" : "-translate-x-full"}`}
                >
                    <button
                        onClick={onClose}
                        aria-label="Close players list"
                        className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
                    >
                        <X size={18} />
                    </button>
                    {list}
                </aside>
            </div>
        </>
    );
}
