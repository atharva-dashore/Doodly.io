"use client";

import { use, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { socket } from "@/lib/socket";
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
    const { roomCode } = use(params);

    const [room, setRoom] = useState<PublicRoom | null>(null);
    const [socketId, setSocketId] = useState<string | undefined>(
        socket.id ?? undefined
    );
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        setMessages([]);

        const getRoom = () => {
            socket.emit(EVENTS.GET_ROOM, { roomCode });
        };

        const onConnect = () => {
            setSocketId(socket.id);
            getRoom();
        };

        const onRoomState = ({ room }: { room: PublicRoom }) => {
            setRoom(room);
        };

        const onNewMessage = ({ message }: { message: ChatMessage }) => {
            setMessages((prev) => [...prev, message]);
        };

        const onError = (err: any) => {
            setError(err?.error ?? "Something went wrong. Please try again.");
        };

        const onLeftRoom = () => {
            router.replace("/");
        };

        // A backgrounded tab can have its timers/rendering throttled by the
        // browser; re-sync with the authoritative server state as soon as the
        // tab becomes visible again instead of waiting on a stale render.
        const onVisibilityChange = () => {
            if (document.visibilityState === "visible" && socket.connected) {
                getRoom();
            }
        };

        socket.on("connect", onConnect);
        socket.on(EVENTS.ROOM_STATE, onRoomState);
        socket.on(EVENTS.NEW_MESSAGE, onNewMessage);
        socket.on(EVENTS.ERROR, onError);
        socket.on(EVENTS.LEFT_ROOM, onLeftRoom);
        document.addEventListener("visibilitychange", onVisibilityChange);

        socket.connect();

        if (socket.connected) {
            setSocketId(socket.id);
            getRoom();
        }

        return () => {
            socket.off("connect", onConnect);
            socket.off(EVENTS.ROOM_STATE, onRoomState);
            socket.off(EVENTS.NEW_MESSAGE, onNewMessage);
            socket.off(EVENTS.ERROR, onError);
            socket.off(EVENTS.LEFT_ROOM, onLeftRoom);
            document.removeEventListener("visibilitychange", onVisibilityChange);
        };
    }, [roomCode, router]);

    const toggleReady = () => {
        socket.emit(EVENTS.TOGGLE_READY, {
            roomCode,
            isReady: true,
        });
    };

    const startGame = () => {
        socket.emit(EVENTS.START_GAME, { roomCode });
    };

    const selectWord = (word: string) => {
        socket.emit(EVENTS.SELECT_WORD, { roomCode, word });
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
            socketId={socketId}
            onReady={toggleReady}
            onStart={startGame}
            onLeave={leaveRoom}
            onSelectWord={selectWord}
            messages={messages}
            onSendMessage={sendMessage}
            error={error}
            onDismissError={() => setError(null)}
        />
    );
}
