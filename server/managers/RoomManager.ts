import { Result } from "../../shared/result";
import { Player } from "../types/player";
import { Room } from "../types/room";
import { generateRoomCode } from "../utils/generateRoomCode";
import { ROOM_ERRORS } from "../../shared/error";
import { GAME_CONFIG } from "../../shared/game";

export class RoomManager {
    private rooms = new Map<string, Room>();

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
            isGameStarted: false,
            currentRound: 1,
            maxRounds: GAME_CONFIG.MAX_ROUNDS,
            createdAt: new Date(),
        };

        this.rooms.set(roomCode, room);

        console.log([...this.rooms.keys()])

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

        return {
            success: true,
            data: room,
        };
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

        room.isGameStarted = true;

        return {
            success: true,
            data: room,
        };
    }



}


