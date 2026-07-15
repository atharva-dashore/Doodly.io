"use client";

import { use, useEffect, useState } from "react";
import { socket } from "@/lib/socket";
import { EVENTS } from "../../../../shared/event";
import { Room } from "../../../../server/types/room";

export default function RoomPage({
    params,
}: {
    params: Promise<{ roomCode: string }>;
}) {
    const { roomCode } = use(params);


    //states
    const [room, setRoom] = useState<Room | any>(null);



    useEffect(() => {
        const getRoom = () => {
            // console.log("Emitting GET_ROOM", roomCode)

            socket.emit(EVENTS.GET_ROOM, {
                roomCode,
            });
        };



        const onRoomState = ({ room }: { room: any }) => {
            console.log(room)
            setRoom(room)
        };

        const onError = (error: any) => {
            console.log(error);
        };

        socket.on(EVENTS.ROOM_STATE, onRoomState);

        socket.connect();

        if (socket.connected) {
            getRoom();
        } else {
            socket.on("connect", getRoom);
        }
        socket.on(EVENTS.ERROR, onError);

        return () => {
            socket.off("connect", getRoom);
            socket.off(EVENTS.ROOM_STATE, onRoomState);
            socket.off(EVENTS.ERROR, onError);
        };
    }, [roomCode]);



    const toggleReady = () => {
        socket.emit(EVENTS.TOGGLE_READY, {
            roomCode,
            isReady: true,
        });
    };

    const startGame = () => {
        socket.emit(EVENTS.START_GAME, {
            roomCode,
        });
    };



    return (
        <div>
            <h1>Room: {roomCode}</h1>

            {!room ? (
                <p>Loading...</p>
            ) : (
                <>
                    <p>Players: {room.players.length}</p>

                    {room.players.map((player: any) => (
                        <div key={player.id}>
                            {player.isHost && "👑 "}
                            {player.username}

                            {" - "}

                            {player.isReady ? "🟢 Ready" : "🔴 Not Ready"}
                        </div>
                    ))}

                    <button onClick={toggleReady}>
                        Ready
                    </button> <br />

                    <button onClick={startGame}>
                        Start Game
                    </button>

                    <p>
                        Game Started: {room.isGameStarted ? "✅ Yes" : "❌ No"}
                    </p>

                </>
            )}
        </div>
    );
}