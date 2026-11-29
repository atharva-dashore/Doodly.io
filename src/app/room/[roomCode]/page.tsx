"use client";

import { use, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { socket } from "@/lib/socket";
import { clearSession, loadSession, saveSession, StoredSession } from "@/lib/session";
import Page from "@/components/Room/room";
import { EVENTS } from "../../../../shared/event";
import { PublicRoom } from "../../../../shared/room";
import { ChatMessage } from "../../../../shared/chat";

export default function RoomPage({
    params,
}: {
    params: Promise<{ roomCode: string }>;
}) {
    const router = useRouter();
    const { roomCode: rawRoomCode } = use(params);
    const roomCode = rawRoomCode.toUpperCase();

    const [room, setRoom] = useState<PublicRoom | null>(null);
    // Our stable player id (from the session) — NOT socket.id, which
    // changes on every reconnect.
    const [playerId, setPlayerId] = useState<string | undefined>(undefined);
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const session = loadSession();

        // No seat in this room (e.g. a friend opened a shared link):
        // send them to the home page with the code pre-filled to join.
        if (!session || session.roomCode !== roomCode) {
            router.replace(`/?room=${roomCode}`);
            return;
        }

        // playerId arrives via SESSION and chat via CHAT_HISTORY — both sent
        // by the server in reply to resume, before the first room state.
        const resume = () => {
            socket.emit(EVENTS.RESUME_SESSION, {
                roomCode,
                token: session.token,
            });
        };

        const onSession = (next: StoredSession) => {
            saveSession(next);
            setPlayerId(next.playerId);
        };

        const onRoomState = ({ room }: { room: PublicRoom }) => {
            setRoom(room);
        };

        const onNewMessage = ({ message }: { message: ChatMessage }) => {
            setMessages((prev) => [...prev, message]);
        };

        const onChatHistory = ({ messages }: { messages: ChatMessage[] }) => {
            setMessages(messages);
        };

        const onError = (err: { error?: string } | undefined) => {
            setError(err?.error ?? "Something went wrong. Please try again.");
        };

        const onLeftRoom = () => {
            clearSession();
            router.replace("/");
        };

        // Seat is gone (grace period expired, room deleted): offer to rejoin.
        const onSessionInvalid = () => {
            clearSession();
            router.replace(`/?room=${roomCode}`);
        };

        // The host removed us from the room.
        const onKicked = () => {
            clearSession();
            router.replace("/");
        };

        // This seat was resumed in another tab; that tab owns it now.
        const onSessionReplaced = () => {
            router.replace("/");
        };

        // A backgrounded tab can have its timers/rendering throttled by the
        // browser; re-sync with the authoritative server state as soon as the
        // tab becomes visible again instead of waiting on a stale render.
        const onVisibilityChange = () => {
            if (document.visibilityState === "visible" && socket.connected) {
                socket.emit(EVENTS.GET_ROOM, { roomCode });
            }
        };

        // Every (re)connection — first load, refresh, network blip — resumes the seat.
        socket.on("connect", resume);
        socket.on(EVENTS.SESSION, onSession);
        socket.on(EVENTS.ROOM_STATE, onRoomState);
        socket.on(EVENTS.NEW_MESSAGE, onNewMessage);
        socket.on(EVENTS.CHAT_HISTORY, onChatHistory);
        socket.on(EVENTS.ERROR, onError);
        socket.on(EVENTS.LEFT_ROOM, onLeftRoom);
        socket.on(EVENTS.SESSION_INVALID, onSessionInvalid);
        socket.on(EVENTS.SESSION_REPLACED, onSessionReplaced);
        socket.on(EVENTS.KICKED, onKicked);
        document.addEventListener("visibilitychange", onVisibilityChange);

        if (socket.connected) {
            resume();
        } else {
            socket.connect();
        }

        return () => {
            socket.off("connect", resume);
            socket.off(EVENTS.SESSION, onSession);
            socket.off(EVENTS.ROOM_STATE, onRoomState);
            socket.off(EVENTS.NEW_MESSAGE, onNewMessage);
            socket.off(EVENTS.CHAT_HISTORY, onChatHistory);
            socket.off(EVENTS.ERROR, onError);
            socket.off(EVENTS.LEFT_ROOM, onLeftRoom);
            socket.off(EVENTS.SESSION_INVALID, onSessionInvalid);
            socket.off(EVENTS.SESSION_REPLACED, onSessionReplaced);
            socket.off(EVENTS.KICKED, onKicked);
            document.removeEventListener("visibilitychange", onVisibilityChange);
        };
    }, [roomCode, router]);

    const toggleReady = () => {
        const self = room?.players.find((player) => player.id === playerId);

        socket.emit(EVENTS.TOGGLE_READY, {
            roomCode,
            isReady: !self?.isReady,
        });
    };

    const startGame = () => {
        socket.emit(EVENTS.START_GAME, { roomCode });
    };

    const selectWord = (word: string) => {
        socket.emit(EVENTS.SELECT_WORD, { roomCode, word });
    };

    const returnToLobby = () => {
        socket.emit(EVENTS.RETURN_TO_LOBBY, { roomCode });
    };

    const leaveRoom = () => {
        socket.emit(EVENTS.LEAVE_ROOM, { roomCode });
    };

    const sendMessage = (message: string) => {
        socket.emit(EVENTS.SEND_MESSAGE, { roomCode, message });
    };

    if (!room) {
        return <>Loading...</>;
    }

    return (
        <Page
            room={room}
            socketId={playerId}
            onReady={toggleReady}
            onStart={startGame}
            onLeave={leaveRoom}
            onSelectWord={selectWord}
            onReturnToLobby={returnToLobby}
            messages={messages}
            onSendMessage={sendMessage}
            error={error}
            onDismissError={() => setError(null)}
        />
    );
}
