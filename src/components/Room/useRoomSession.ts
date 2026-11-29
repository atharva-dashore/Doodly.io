"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { socket } from "@/lib/socket";
import { clearSession, loadSession, saveSession, type StoredSession } from "@/lib/session";
import type { ChatMessage } from "../../../shared/chat";
import { EVENTS } from "../../../shared/event";
import type { PublicRoom } from "../../../shared/room";
import type { RoomSettings } from "../../../shared/settings";
import type { RoomActions } from "./types";

type RoomSession = {
    room: PublicRoom | null;
    /** Our stable player id from the session — never `socket.id`, which changes on reconnect. */
    playerId: string | undefined;
    messages: ChatMessage[];
    error: string | null;
    dismissError: () => void;
    actions: RoomActions;
};

/**
 * Owns the room's socket lifecycle: resumes this tab's seat on every
 * (re)connection, mirrors server state into React, and exposes the actions
 * the room screen can take. Leaving, being kicked or losing the seat routes
 * back to the home page.
 */
export function useRoomSession(roomCode: string): RoomSession {
    const router = useRouter();
    const [room, setRoom] = useState<PublicRoom | null>(null);
    const [playerId, setPlayerId] = useState<string | undefined>(undefined);
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const session = loadSession();

        // No seat in this room (e.g. someone opened a shared link): send them
        // home with the code pre-filled so they can join.
        if (!session || session.roomCode !== roomCode) {
            router.replace(`/?room=${roomCode}`);
            return;
        }

        const goHome = (path = "/") => {
            clearSession();
            router.replace(path);
        };

        // The server answers with SESSION, CHAT_HISTORY, then ROOM_STATE.
        const resume = () => socket.emit(EVENTS.RESUME_SESSION, { roomCode, token: session.token });

        // Each listener registers itself and records its own cleanup.
        const cleanups: Array<() => void> = [];
        const listen = <T>(event: string, handler: (payload: T) => void) => {
            socket.on(event, handler);
            cleanups.push(() => socket.off(event, handler));
        };

        listen("connect", resume);
        listen<StoredSession>(EVENTS.SESSION, (next) => {
            saveSession(next);
            setPlayerId(next.playerId);
        });
        listen<{ room: PublicRoom }>(EVENTS.ROOM_STATE, ({ room }) => setRoom(room));
        listen<{ message: ChatMessage }>(EVENTS.NEW_MESSAGE, ({ message }) =>
            setMessages((prev) => [...prev, message])
        );
        listen<{ messages: ChatMessage[] }>(EVENTS.CHAT_HISTORY, ({ messages }) => setMessages(messages));
        listen<{ error?: string } | undefined>(EVENTS.ERROR, (err) => setError(err?.error ?? null));
        listen(EVENTS.LEFT_ROOM, () => goHome());
        listen(EVENTS.KICKED, () => goHome());
        // Seat expired or room closed: offer to rejoin with the code filled in.
        listen(EVENTS.SESSION_INVALID, () => goHome(`/?room=${roomCode}`));
        // The seat was resumed in another tab, which owns it now.
        listen(EVENTS.SESSION_REPLACED, () => router.replace("/"));

        // A backgrounded tab may be throttled; resync as soon as it's visible again.
        const onVisibilityChange = () => {
            if (document.visibilityState === "visible" && socket.connected) {
                socket.emit(EVENTS.GET_ROOM, { roomCode });
            }
        };
        document.addEventListener("visibilitychange", onVisibilityChange);
        cleanups.push(() => document.removeEventListener("visibilitychange", onVisibilityChange));

        if (socket.connected) resume();
        else socket.connect();

        return () => cleanups.forEach((cleanup) => cleanup());
    }, [roomCode, router]);

    const isReady = room?.players.find((player) => player.id === playerId)?.isReady ?? false;

    const actions = useMemo<RoomActions>(() => {
        const emit = (event: string, payload: object = {}) => socket.emit(event, { roomCode, ...payload });
        return {
            toggleReady: () => emit(EVENTS.TOGGLE_READY, { isReady: !isReady }),
            startGame: () => emit(EVENTS.START_GAME),
            selectWord: (word: string) => emit(EVENTS.SELECT_WORD, { word }),
            sendMessage: (message: string) => emit(EVENTS.SEND_MESSAGE, { message }),
            returnToLobby: () => emit(EVENTS.RETURN_TO_LOBBY),
            leave: () => emit(EVENTS.LEAVE_ROOM),
            updateSettings: (settings: Partial<RoomSettings>) => emit(EVENTS.UPDATE_SETTINGS, { settings }),
            kick: (targetId: string) => emit(EVENTS.KICK_PLAYER, { playerId: targetId }),
            voteKick: (targetId: string) => emit(EVENTS.VOTE_KICK, { playerId: targetId }),
        };
    }, [roomCode, isReady]);

    return { room, playerId, messages, error, dismissError: () => setError(null), actions };
}
