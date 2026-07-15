"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { socket } from "@/lib/socket";
import { EVENTS } from "../../../shared/event";

export default function CreatePage() {
    const router = useRouter();

    useEffect(() => {
        const createRoom = () => {
            socket.emit(EVENTS.CREATE_ROOM, {
                username: "Atharva",
            });
        };

        const onRoomCreated = ({ room }: { room: any }) => {
            console.log(room);

            router.push(`/room/${room.roomCode}`);
        };

        socket.connect();

        if (socket.connected) {
            createRoom();
        } else {
            socket.on("connect", createRoom);
        }

        socket.on(EVENTS.ROOM_CREATED, onRoomCreated);

        return () => {
            socket.off("connect", createRoom);
            socket.off(EVENTS.ROOM_CREATED, onRoomCreated);
        };
    }, [router]);

    return <div>Creating Room...</div>;
}