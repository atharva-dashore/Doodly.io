"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

import { socket } from "@/lib/socket";
import { EVENTS } from "../../shared/event";

import Home from "@/components/Home/Home";



export default function HomePage() {

    const router = useRouter();


    useEffect(() => {
        const onRoomCreated = ({ room }: { room: any }) => {
            router.push(`/room/${room.roomCode}`);
        };

        const onRoomState = ({ room }: { room: any }) => {
            router.push(`/room/${room.roomCode}`);
        };

        const onError = (error: any) => {
            console.log(error);
        };

        socket.on(EVENTS.ROOM_CREATED, onRoomCreated);
        socket.on(EVENTS.ROOM_STATE, onRoomState);
        socket.on(EVENTS.ERROR, onError);

        socket.connect();

        return () => {
            socket.off(EVENTS.ROOM_CREATED, onRoomCreated);
            socket.off(EVENTS.ROOM_STATE, onRoomState);
            socket.off(EVENTS.ERROR, onError);
        };
    }, [router]);



    const createRoom = (username: string) => {
        socket.emit(EVENTS.CREATE_ROOM, {
            username,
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
        />
    );
}