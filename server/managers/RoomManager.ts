import { Result } from "../../shared/result";
import { Player } from "../types/player";
import { CreateRoomOptions, Room } from "../types/room";
import { generateRoomCode } from "../utils/generateRoomCode";
import { GAME_ERRORS, ROOM_ERRORS, SETTINGS_ERRORS } from "../../shared/error";
import { DEFAULT_ROOM_SETTINGS, RoomSettings, SETTINGS_LIMITS } from "../../shared/settings";
import { GAME_STATE } from "../../shared/gameState";
import { createInitialGameFields } from "../utils/gameDefaults";

const DEFAULT_ROOM_OPTIONS: CreateRoomOptions = {
    isPrivate: true,
    allowMidGameJoin: false,
};

/** Quick Join always creates/fills open public rooms. */
const PUBLIC_ROOM_OPTIONS: CreateRoomOptions = {
    isPrivate: false,
    allowMidGameJoin: true,
};

export class RoomManager {
    private rooms = new Map<string, Room>();

    /** playerId → roomCode. A player is in exactly one room. */
    private playerRooms = new Map<string, string>();

    toggleReady(
        roomCode: string,
        playerId: string,
        isReady: boolean
    ): Result<Room> {
        const room = this.rooms.get(roomCode);

        if (!room) {
            return {
                success: false,
                error: ROOM_ERRORS.ROOM_NOT_FOUND,
            };
        }

        const player = room.players.get(playerId);

        if (!player) {
            return {
                success: false,
                error: ROOM_ERRORS.PLAYER_NOT_FOUND,
            };
        }

        // Readiness only gates starting a game; it means nothing mid-game.
        if (room.gameState !== GAME_STATE.LOBBY) {
            return {
                success: false,
                error: GAME_ERRORS.INVALID_GAME_STATE,
            };
        }

        player.isReady = isReady;

        return {
            success: true,
            data: room,
        };
    }

    createRoom(
        host: Player,
        options: CreateRoomOptions = DEFAULT_ROOM_OPTIONS
    ): Result<Room> {
        if (this.playerRooms.has(host.id)) {
            return {
                success: false,
                error: ROOM_ERRORS.ALREADY_IN_ROOM,
            };
        }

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
            hostId: host.id,
            players: new Map([[hostPlayer.id, hostPlayer]]),
            isPrivate: options.isPrivate,
            settings: {
                ...DEFAULT_ROOM_SETTINGS,
                customWords: [...DEFAULT_ROOM_SETTINGS.customWords],
            },
            allowMidGameJoin: options.allowMidGameJoin,
            voteKicks: new Map(),
            createdAt: new Date(),
            ...createInitialGameFields(),
        };

        this.rooms.set(roomCode, room);
        this.playerRooms.set(host.id, room.roomCode);

        return {
            success: true,
            data: room,
        };
    }

    getRoom(roomCode: string) {
        return this.rooms.get(roomCode);
    }

    joinRoom(roomCode: string, player: Player): Result<Room> {
        if (this.playerRooms.has(player.id)) {
            return {
                success: false,
                error: ROOM_ERRORS.ALREADY_IN_ROOM,
            };
        }

        const room = this.rooms.get(roomCode);

        if (!room) {
            return {
                success: false,
                error: ROOM_ERRORS.ROOM_NOT_FOUND,
            };
        }

        if (room.players.size >= room.settings.maxPlayers) {
            return {
                success: false,
                error: ROOM_ERRORS.ROOM_FULL,
            };
        }

        const requestedName = player.username.toLowerCase();
        const usernameExists = [...room.players.values()].some(
            (existingPlayer) =>
                existingPlayer.username.toLowerCase() === requestedName
        );

        if (usernameExists) {
            return {
                success: false,
                error: ROOM_ERRORS.USERNAME_TAKEN,
            };
        }

        if (room.isGameStarted && !room.allowMidGameJoin) {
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

        // A mid-game joiner guesses from now on and takes a drawing turn at
        // the end of the current rotation.
        if (room.isGameStarted) {
            room.drawerOrder.push(newPlayer.id);
        }

        return {
            success: true,
            data: room,
        };
    }

    /**
     * Places the player in the fullest open public room they can join (so
     * public games fill up instead of fragmenting), or creates a new public
     * room with them as host when none fits. Never touches private rooms.
     */
    quickJoin(player: Player): Result<Room> {
        const candidates = [...this.rooms.values()]
            .filter(
                (room) =>
                    !room.isPrivate &&
                    room.players.size < room.settings.maxPlayers &&
                    (!room.isGameStarted || room.allowMidGameJoin)
            )
            .sort((a, b) => b.players.size - a.players.size);

        for (const room of candidates) {
            const result = this.joinRoom(room.roomCode, player);

            if (result.success) {
                return result;
            }

            // Name clash in this room — try the next one. Anything else
            // (e.g. ALREADY_IN_ROOM) would fail every room the same way.
            if (result.error !== ROOM_ERRORS.USERNAME_TAKEN) {
                return result;
            }
        }

        return this.createRoom(player, PUBLIC_ROOM_OPTIONS);
    }

    startGame(
        roomCode: string,
        hostId: string
    ): Result<Room> {
        const room = this.rooms.get(roomCode);

        if (!room) {
            return {
                success: false,
                error: ROOM_ERRORS.ROOM_NOT_FOUND,
            };
        }

        if (room.hostId !== hostId) {
            return {
                success: false,
                error: ROOM_ERRORS.NOT_HOST,
            };
        }

        if (room.isGameStarted) {
            return {
                success: false,
                error: ROOM_ERRORS.GAME_ALREADY_STARTED,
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

        return {
            success: true,
            data: room,
        };
    }

    /** Returns the updated room, or `data: null` when the room was emptied and deleted. */
    leaveRoom(roomCode: string, playerId: string): Result<Room | null> {
        const room = this.rooms.get(roomCode);

        if (!room) {
            return {
                success: false,
                error: ROOM_ERRORS.ROOM_NOT_FOUND,
            };
        }

        const player = room.players.get(playerId);

        if (!player) {
            return {
                success: false,
                error: ROOM_ERRORS.PLAYER_NOT_FOUND,
            };
        }

        const wasHost = player.isHost;

        room.players.delete(playerId);
        this.playerRooms.delete(playerId);

        // Their pending vote-kick (against them, or by them) no longer counts.
        room.voteKicks.delete(playerId);
        for (const voters of room.voteKicks.values()) voters.delete(playerId);

        if (room.players.size === 0) {
            this.rooms.delete(roomCode);

            return {
                success: true,
                data: null,
            };
        }

        if (wasHost) {
            const newHost = room.players.values().next().value;

            if (newHost) {
                newHost.isHost = true;
                room.hostId = newHost.id;
            }
        }

        return {
            success: true,
            data: room,
        };
    }

    /**
     * Host-only, lobby-only. `patch` has already been shape- and range-checked
     * by the payload parser; this enforces the rules that depend on the room.
     */
    updateSettings(
        roomCode: string,
        playerId: string,
        patch: Partial<RoomSettings>
    ): Result<Room> {
        const room = this.rooms.get(roomCode);

        if (!room) {
            return { success: false, error: ROOM_ERRORS.ROOM_NOT_FOUND };
        }

        if (room.hostId !== playerId) {
            return { success: false, error: ROOM_ERRORS.NOT_HOST };
        }

        if (room.gameState !== GAME_STATE.LOBBY) {
            return { success: false, error: GAME_ERRORS.INVALID_GAME_STATE };
        }

        const next: RoomSettings = { ...room.settings, ...patch };

        if (next.maxPlayers < room.players.size) {
            return { success: false, error: SETTINGS_ERRORS.MAX_PLAYERS_TOO_LOW };
        }

        if (
            next.customWordsOnly &&
            next.customWords.length < SETTINGS_LIMITS.customWords.minForCustomOnly
        ) {
            return { success: false, error: SETTINGS_ERRORS.NOT_ENOUGH_CUSTOM_WORDS };
        }

        room.settings = next;

        return { success: true, data: room };
    }

    /** Host-only check for removing another player; the removal itself is the caller's. */
    canKick(roomCode: string, hostId: string, targetId: string): Result<Room> {
        const room = this.rooms.get(roomCode);

        if (!room) {
            return { success: false, error: ROOM_ERRORS.ROOM_NOT_FOUND };
        }

        if (room.hostId !== hostId) {
            return { success: false, error: ROOM_ERRORS.NOT_HOST };
        }

        if (hostId === targetId) {
            return { success: false, error: SETTINGS_ERRORS.CANNOT_KICK_SELF };
        }

        if (!room.players.has(targetId)) {
            return { success: false, error: ROOM_ERRORS.PLAYER_NOT_FOUND };
        }

        return { success: true, data: room };
    }

    /**
     * Public rooms have no trusted host, so players remove each other by vote:
     * a majority of the other connected players. Returns whether the target
     * is now out (the caller removes them).
     */
    voteKick(roomCode: string, voterId: string, targetId: string): Result<{ room: Room; kicked: boolean }> {
        const room = this.rooms.get(roomCode);

        if (!room) {
            return { success: false, error: ROOM_ERRORS.ROOM_NOT_FOUND };
        }

        if (room.isPrivate) {
            return { success: false, error: SETTINGS_ERRORS.VOTE_KICK_UNAVAILABLE };
        }

        if (voterId === targetId) {
            return { success: false, error: SETTINGS_ERRORS.CANNOT_KICK_SELF };
        }

        if (!room.players.has(voterId) || !room.players.has(targetId)) {
            return { success: false, error: ROOM_ERRORS.PLAYER_NOT_FOUND };
        }

        const voters = room.voteKicks.get(targetId) ?? new Set<string>();
        voters.add(voterId);
        room.voteKicks.set(targetId, voters);

        const eligible = [...room.players.values()].filter(
            (player) => player.id !== targetId && player.isConnected
        ).length;
        const needed = Math.floor(eligible / 2) + 1;

        return { success: true, data: { room, kicked: voters.size >= needed } };
    }

    getRoomCount(): number {
        return this.rooms.size;
    }

    getPlayerRoom(playerId: string) {
        return this.playerRooms.get(playerId);
    }

    /** Flags a player as connected / in their reconnect grace period. */
    setPlayerConnected(playerId: string, isConnected: boolean): Room | undefined {
        const roomCode = this.playerRooms.get(playerId);
        const room = roomCode ? this.rooms.get(roomCode) : undefined;
        const player = room?.players.get(playerId);

        if (!room || !player) {
            return undefined;
        }

        player.isConnected = isConnected;
        return room;
    }
}
