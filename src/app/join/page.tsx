"use client";

import { useEffect } from "react";
import { socket } from "@/lib/socket";
import { EVENTS } from "../../../shared/event";
import { useRouter } from "next/navigation";

export default function Home() {
    const router = useRouter();

    useEffect(() => {
        const joinRoom = () => {
            console.log("Connected:", socket.id);

            socket.emit(EVENTS.JOIN_ROOM, {
                roomCode: "NJDO6G",
                username: "👤Developers",
            });
        };

        const onRoomState = ({ room }: { room: any }) => {
            console.log(room);
            router.push(`/room/${room.roomCode}`);
        };

        const onError = (error: unknown) => {
            console.log(error);
        };

        socket.on(EVENTS.ROOM_STATE, onRoomState);
        socket.on(EVENTS.ERROR, onError);

        socket.connect();

        if (socket.connected) {
            joinRoom();
        } else {
            socket.on("connect", joinRoom);
        }

        return () => {
            socket.off("connect", joinRoom);
            socket.off(EVENTS.ROOM_STATE, onRoomState);
            socket.off(EVENTS.ERROR, onError);
        };
    }, []);

    return <div>Browser 2</div>;
}