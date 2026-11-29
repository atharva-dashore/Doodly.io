"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { socket } from "@/lib/socket";
import { saveSession, type StoredSession } from "@/lib/session";
import { EVENTS } from "../../../shared/event";
import type { PublicRoom } from "../../../shared/room";

export type HomeAction = "quick" | "create" | "join";
export type ConnectionState = "connecting" | "connected" | "slow";

/** After this long without a connection, tell the player the server may be waking up. */
const SLOW_CONNECT_MS = 4000;

/**
 * Getting from the home page into a room: connects the socket, tracks
 * whether the (possibly sleeping) server answered, sends create / join /
 * quick-join, saves the seat's session, and navigates once a room exists.
 */
export function useEntrySession() {
    const router = useRouter();
    const [error, setError] = useState<string | null>(null);
    const [pending, setPending] = useState<HomeAction | null>(null);
    const [connection, setConnection] = useState<ConnectionState>(
        socket.connected ? "connected" : "connecting"
    );

    useEffect(() => {
        // The seat's credentials arrive before the first room state, so they're
        // saved by the time the room page mounts and resumes them.
        const onSession = (session: StoredSession) => saveSession(session);
        const onRoomState = ({ room }: { room: PublicRoom }) => router.push(`/room/${room.roomCode}`);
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

    const send = (action: HomeAction, event: string, payload: object) => {
        setPending(action);
        socket.emit(event, payload);
    };

    return {
        error,
        dismissError: () => setError(null),
        pending,
        connection,
        createRoom: (username: string) => send("create", EVENTS.CREATE_ROOM, { username, isPrivate: true }),
        joinRoom: (roomCode: string, username: string) =>
            send("join", EVENTS.JOIN_ROOM, { roomCode, username }),
        quickJoin: (username: string) => send("quick", EVENTS.QUICK_JOIN, { username }),
    };
}
