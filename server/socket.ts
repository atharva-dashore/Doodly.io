import { Server } from "socket.io";
import { RoomManager } from "./managers/RoomManager";
import { EVENTS } from "../shared/event";
import { Player } from "./types/player";
import { JoinRoomPayload } from "./types/joinRoomPayLoad";
import { createPlayer } from "./utils/createPlayer";

const roomManager = new RoomManager()

export function setupSocket(io: Server) {
    io.on("connection", (socket) => {
        console.log("Connected:", socket.id);

        socket.on("disconnect", () => {
            console.log("Disconnected:", socket.id);
        });

        socket.on(EVENTS.CREATE_ROOM, ({ username }: { username: string }) => {
            console.log("Create Room Event", username)
            const player = createPlayer(socket.id, username);

            const room = roomManager.createRoom(player);

            socket.join(room.roomCode);

            socket.emit(EVENTS.ROOM_CREATED, {
                room,
            });

        });


        socket.on(
            EVENTS.JOIN_ROOM,
            ({ roomCode, username }: JoinRoomPayload) => {
                console.log("Join Room Event", roomCode, username);

                const player = createPlayer(socket.id, username);

                const result = roomManager.joinRoom(roomCode, player);

                // console.log(result);

                if (!result.success) {
                    console.log("JOIN FAILED");
                    socket.emit(EVENTS.ERROR, result);
                    return;
                }

                console.log("JOIN SUCCESS");
                // console.log(result.data);

                const room = result.data!;              //temporary

                socket.join(roomCode);

                io.to(roomCode).emit(EVENTS.ROOM_STATE, {
                    room: {
                        ...room,
                        players: [...room.players.values()],
                    },
                });
            }
        );



        socket.on(EVENTS.GET_ROOM, ({ roomCode }: { roomCode: string }) => {
            // console.log("Get_ROOM Event", roomCode)
            const room = roomManager.getRoom(roomCode);

            // console.log("Found room", room);
            // console.log("All rooms", [...(roomManager as any).rooms.keys()]);

            if (!room) {
                socket.emit(EVENTS.ERROR, {
                    success: false,
                    error: "ROOM_NOT_FOUND",
                });
                return;
            }

            socket.emit(EVENTS.ROOM_STATE, {
                room: {
                    ...room,
                    players: [...room.players.values()],
                },
            });
        });


        socket.on(
            EVENTS.TOGGLE_READY,
            ({ roomCode, isReady }: { roomCode: string; isReady: boolean }) => {
                const result = roomManager.toggleReady(
                    roomCode,
                    socket.id,
                    isReady
                );

                if (!result.success) {
                    socket.emit(EVENTS.ERROR, result);
                    return;
                }

                io.to(roomCode).emit(EVENTS.ROOM_STATE, {
                    room: {
                        ...result.data!,
                        players: [...result.data!.players.values()],
                    },
                });
            }
        );



        socket.on(EVENTS.START_GAME, ({ roomCode }: { roomCode: string }) => {
            const result = roomManager.startGame(roomCode, socket.id);
        
            if (!result.success) {
                socket.emit(EVENTS.ERROR, result);
                return;
            }
        
            const room = result.data!;
        
            io.to(roomCode).emit(EVENTS.ROOM_STATE, {
                room: {
                    ...room,
                    players: [...room.players.values()],
                },
            });
        });



    });
}   