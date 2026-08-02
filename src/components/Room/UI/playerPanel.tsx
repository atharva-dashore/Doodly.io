import { raleway600 } from "@/lib/fonts";
import { Crown } from "lucide-react";
import Image from "next/image";
import { PublicPlayer } from "../../../../shared/room";

type PlayersPanelProps = {
    players: PublicPlayer[];
    isLobby?: boolean;
    currentSocketId?: string; // Add current socketId to identify the local user
    onReady?: () => void;     // Callback to trigger room ready action
};

export default function PlayersPanel({ 
    players, 
    isLobby, 
    currentSocketId, 
    onReady 
}: PlayersPanelProps) {

    return (
        <aside className="w-[320px] border p-3 flex flex-col select-none">
            <div className="flex flex-col items-center">
                <p className={`${raleway600.className} text-lg tracking-widest`}>
                    PLAYERS
                </p>
                <Image src="/dash3.png" alt="dash" width={80} height={80} />
                <div className="w-[85%] mt-2 border border-dashed border-white/45"></div>
            </div>

            <div className="border-0 flex flex-col gap-2 mt-3">
                {players.map((player, index) => {
                    const isSelf = player.id === currentSocketId;
                    
                    // Show "Ready" button ONLY if in lobby, for the current user, and they aren't ready yet
                    const showReadyButton = isLobby && isSelf && !player.isReady;

                    return (
                        <div
                            key={player.id}
                            className={`p-2 flex gap-2 items-center text-lg ${raleway600.className}`}
                        >
                            <span className="text-xl">{index + 1}.</span>
                            
                            {/* Avatar border: Green if ready, Red if not ready */}
                            <span className={`border-2 ${player.isReady ? "border-green-500" : "border-red-500"} rounded-full w-10 h-10 object-cover overflow-hidden`}>
                                <Image
                                    src="/pfp.png"
                                    alt="pfp"
                                    width={40}
                                    height={40}
                                />
                            </span>
                            
                            <div className="flex flex-1 items-center justify-between">
                                <div className="flex items-center gap-1">
                                    <span>{player.username}</span>
                                    {player.isHost && (
                                        <Crown size={16} className="text-yellow-400" />
                                    )}
                                    {player.isDrawer && (
                                        <span className="text-orange-500 text-sm">
                                            (Drawer)
                                        </span>
                                    )}
                                </div>

                                {/* Right action/score display */}
                                {showReadyButton ? (
                                    <button 
                                        type="button"
                                        onClick={onReady} 
                                        className="text-sm border p-1 px-2 hover:bg-gray-50/10 transition-all"
                                    >
                                        Ready
                                    </button>
                                ) : (
                                    <span className="text-xl">{player.score ?? 0}</span>
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>
        </aside>
    );
}