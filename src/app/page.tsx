"use client";

import { use, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { socket } from "@/lib/socket";
import { saveSession, StoredSession } from "@/lib/session";
import { EVENTS } from "../../shared/event";
import { PublicRoom } from "../../shared/room";

import Home from "@/components/Home/Home";

export default function HomePage({
    searchParams,
}: {
    searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {

    const router = useRouter();
    // A shared room link (/room/CODE) without a seat redirects to /?room=CODE.
    const sharedRoom = use(searchParams).room;
    const sharedRoomCode = typeof sharedRoom === "string" ? sharedRoom.toUpperCase() : "";
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        // The server sends the seat's credentials before the first room
        // state, so they're saved by the time the room page mounts.
        const onSession = (session: StoredSession) => {
            saveSession(session);
        };

        const onRoomState = ({ room }: { room: PublicRoom }) => {
            router.push(`/room/${room.roomCode}`);
        };

        const onError = (err: { error?: string } | undefined) => {
            setError(err?.error ?? "Something went wrong. Please try again.");
        };

        socket.on(EVENTS.SESSION, onSession);
        socket.on(EVENTS.ROOM_STATE, onRoomState);
        socket.on(EVENTS.ERROR, onError);

        socket.connect();

        return () => {
            socket.off(EVENTS.SESSION, onSession);
            socket.off(EVENTS.ROOM_STATE, onRoomState);
            socket.off(EVENTS.ERROR, onError);
        };
    }, [router]);

    const createRoom = (username: string, allowMidGameJoin: boolean) => {
        socket.emit(EVENTS.CREATE_ROOM, {
            username,
            isPrivate: true,
            allowMidGameJoin,
        });
    };

    const joinRoom = (roomCode: string, username: string) => {
        socket.emit(EVENTS.JOIN_ROOM, {
            roomCode,
            username,
        });
    };

    const quickJoin = (username: string) => {
        socket.emit(EVENTS.QUICK_JOIN, {
            username,
        });
    };

    return (
        <Home
            onCreateRoom={createRoom}
            onJoinRoom={joinRoom}
            onQuickJoin={quickJoin}
            initialRoomCode={sharedRoomCode}
            error={error}
            onDismissError={() => setError(null)}
        />
    );
}
