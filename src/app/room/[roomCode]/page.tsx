"use client";

import { use } from "react";
import RoomScreen from "@/components/Room/RoomScreen";
import { useRoomSession } from "@/components/Room/useRoomSession";
import { Misprint } from "@/components/ui/Misprint";

export default function RoomPage({ params }: { params: Promise<{ roomCode: string }> }) {
    const roomCode = use(params).roomCode.toUpperCase();
    const { room, playerId, messages, error, dismissError, actions } = useRoomSession(roomCode);

    if (!room) {
        return (
            <div className="halftone grid min-h-dvh place-items-center px-6 font-sans text-ink">
                <div className="flex flex-col items-center gap-3 text-center" role="status">
                    <p className="text-[56px] leading-none">
                        <Misprint animate>doodly</Misprint>
                    </p>
                    <p className="text-[17px] font-bold text-blue">
                        Joining room <span className="tracking-[0.14em]">{roomCode}</span>…
                    </p>
                </div>
            </div>
        );
    }

    return (
        <RoomScreen
            room={room}
            selfId={playerId}
            messages={messages}
            actions={actions}
            error={error}
            onDismissError={dismissError}
        />
    );
}
