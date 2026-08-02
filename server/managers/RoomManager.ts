import { Result } from "../../shared/result";
import { Player } from "../types/player";
import { Room } from "../types/room";
import { generateRoomCode } from "../utils/generateRoomCode";
import { ROOM_ERRORS } from "../../shared/error";
import { GAME_CONFIG } from "../../shared/game";
import { isGameInProgress } from "../../shared/gameState";
import { createInitialGameFields } from "../utils/gameDefaults";

export class RoomManager {
    private rooms = new Map<string, Room>();

    private playerRooms = new Map<string, string>();

    toggleReady(
        roomCode: string,
        socketId: string,
        isReady: boolean
    ): Result<Room> {
        const room = this.rooms.get(roomCode);

        if (!room) {
            return {
                success: false,
                error: ROOM_ERRORS.ROOM_NOT_FOUND,
            };
        }

        const player = room.players.get(socketId);

        if (!player) {
            return {
                success: false,
                error: ROOM_ERRORS.PLAYER_NOT_FOUND,
            };
        }

        player.isReady = isReady;

        return {
            success: true,
            data: room,
        };
    }

    createRoom(host: Player): Room {
        let roomCode = generateRoomCode();

        while (this.rooms.has(roomCode)) {
            roomCode = generateRoomCode();
        }

        const hostPlayer: Player = {
            ...host,
            isHost: true,
        };

        const room: Room = {
            roomCode,
            hostSocketId: host.id,
            players: new Map([[hostPlayer.id, hostPlayer]]),
            maxPlayers: GAME_CONFIG.MAX_PLAYERS,
            allowMidGameJoin: true,
            createdAt: new Date(),
            ...createInitialGameFields(),
        };

        this.rooms.set(roomCode, room);
        this.playerRooms.set(host.id, room.roomCode);

        // console.log([...this.rooms.keys()])

        return room;
    }

    getRoom(roomCode: string) {
        return this.rooms.get(roomCode);
    }


    joinRoom(roomCode: string, player: Player): Result<Room> {
        const room = this.rooms.get(roomCode);

        // console.log([...this.rooms.keys()]);


        if (!room) {
            return {
                success: false,
                error: ROOM_ERRORS.ROOM_NOT_FOUND,
            };
        }

        if (room.players.size >= GAME_CONFIG.MAX_PLAYERS) {
            return {
                success: false,
                error: ROOM_ERRORS.ROOM_FULL,
            };
        }

        const usernameExists = [...room.players.values()].some(
            (existingPlayer) => existingPlayer.username === player.username
        );

        if (usernameExists) {
            return {
                success: false,
                error: ROOM_ERRORS.USERNAME_TAKEN,
            };
        }

        if (room.isGameStarted) {
            return {
                success: false,
                error: ROOM_ERRORS.GAME_ALREADY_STARTED,
            };
        }

        const newPlayer: Player = {
            ...player,
            isHost: false,
        };

        room.players.set(newPlayer.id, newPlayer);
        this.playerRooms.set(player.id, room.roomCode);

        return {
            success: true,
            data: room,
        };
    }


    quickJoin(): Room | null {
        for (const room of this.rooms.values()) {
            if (room.players.size >= room.maxPlayers) continue;

            if (
                room.gameState === "LOBBY" ||
                (isGameInProgress(room.gameState) && room.allowMidGameJoin)
            ) {
                return room;
            }
        }

        return null;
    }


    startGame(
        roomCode: string,
        hostSocketId: string
    ): Result<Room> {
        const room = this.rooms.get(roomCode);

        if (!room) {
            return {
                success: false,
                error: ROOM_ERRORS.ROOM_NOT_FOUND,
            };
        }

        if (room.hostSocketId !== hostSocketId) {
            return {
                success: false,
                error: ROOM_ERRORS.NOT_HOST,
            };
        }

        if (room.players.size < 2) {
            return {
                success: false,
                error: ROOM_ERRORS.NOT_ENOUGH_PLAYERS,
            };
        }

        const everyoneReady = [...room.players.values()].every(
            (player) => player.isReady
        );

        if (!everyoneReady) {
            return {
                success: false,
                error: ROOM_ERRORS.PLAYERS_NOT_READY,
            };
        }

        if (room.isGameStarted) {
            return {
                success: false,
                error: ROOM_ERRORS.GAME_ALREADY_STARTED,
            };
        }

        return {
            success: true,
            data: room,
        };
    }


    leaveRoom(roomCode: string, socketId: string): Result<Room | null> {
        const room = this.rooms.get(roomCode);

        if (!room) {
            return {
                success: false,
                error: ROOM_ERRORS.ROOM_NOT_FOUND,
            };
        }

        const player = room.players.get(socketId);

        if (!player) {
            return {
                success: false,
                error: ROOM_ERRORS.PLAYER_NOT_FOUND,
            };
        }

        const wasHost = player.isHost;

        // Remove player
        room.players.delete(socketId);
        this.playerRooms.delete(socketId);
        console.log("player removed")

        // Delete room if empty
        if (room.players.size === 0) {
            this.rooms.delete(roomCode);
            console.log("Room Deleted")

            return {
                success: true,
                data: null,
            };
        }

        // Promote a new host if needed
        if (wasHost) {
            const newHost = room.players.values().next().value;

            if (newHost) {
                newHost.isHost = true;
                room.hostSocketId = newHost.id;
                console.log("Neww Host: ", newHost.id)
            }
        }

        return {
            success: true,
            data: room,
        };
    }


    getPlayerRoom(socketId: string) {
        return this.playerRooms.get(socketId);
    }


}


