"use client";

import { use, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { socket } from "@/lib/socket";
import { saveSession, StoredSession } from "@/lib/session";
import { EVENTS } from "../../shared/event";
import { PublicRoom } from "../../shared/room";

import Home, { type ConnectionState, type HomeAction } from "@/components/Home/Home";

/** After this long without a connection, tell the player the server may be waking up. */
const SLOW_CONNECT_MS = 4000;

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
    const [pending, setPending] = useState<HomeAction | null>(null);
    const [connection, setConnection] = useState<ConnectionState>(
        socket.connected ? "connected" : "connecting"
    );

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
            setPending(null);
            setError(err?.error ?? null);
        };

        const onConnect = () => setConnection("connected");
        const onDisconnect = () => setConnection("connecting");

        socket.on(EVENTS.SESSION, onSession);
        socket.on(EVENTS.ROOM_STATE, onRoomState);
        socket.on(EVENTS.ERROR, onError);
        socket.on("connect", onConnect);
        socket.on("disconnect", onDisconnect);

        socket.connect();

        const slowTimer = setTimeout(() => {
            if (!socket.connected) setConnection("slow");
        }, SLOW_CONNECT_MS);

        return () => {
            clearTimeout(slowTimer);
            socket.off(EVENTS.SESSION, onSession);
            socket.off(EVENTS.ROOM_STATE, onRoomState);
            socket.off(EVENTS.ERROR, onError);
            socket.off("connect", onConnect);
            socket.off("disconnect", onDisconnect);
        };
    }, [router]);

    const createRoom = (username: string) => {
        setPending("create");
        socket.emit(EVENTS.CREATE_ROOM, { username, isPrivate: true });
    };

    const joinRoom = (roomCode: string, username: string) => {
        setPending("join");
        socket.emit(EVENTS.JOIN_ROOM, { roomCode, username });
    };

    const quickJoin = (username: string) => {
        setPending("quick");
        socket.emit(EVENTS.QUICK_JOIN, { username });
    };

    return (
        <Home
            onCreateRoom={createRoom}
            onJoinRoom={joinRoom}
            onQuickJoin={quickJoin}
            pending={pending}
            connection={connection}
            initialRoomCode={sharedRoomCode}
            error={error}
            onDismissError={() => setError(null)}
        />
    );
}
