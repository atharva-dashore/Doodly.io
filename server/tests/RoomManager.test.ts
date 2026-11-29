import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { RoomManager } from "../managers/RoomManager";
import { createPlayer } from "../utils/createPlayer";
import { createTestGame } from "./helpers";

const player = (id: string, name = id) => createPlayer(id, name);

describe("RoomManager — rooms", () => {
    test("rooms are private by default; creator hosts", () => {
        const rooms = new RoomManager();
        const room = rooms.createRoom(player("a"))!.data!;

        assert.equal(room.isPrivate, true);
        assert.equal(room.hostId, "a");
        assert.match(room.roomCode, /^[A-Z0-9]{6}$/);
    });

    test("a player can only be in one room", () => {
        const rooms = new RoomManager();
        const room = rooms.createRoom(player("a"))!.data!;

        assert.equal(rooms.createRoom(player("a")).error, "ALREADY_IN_ROOM");
        assert.equal(rooms.joinRoom(room.roomCode, player("a", "Other")).error, "ALREADY_IN_ROOM");
    });

    test("names are unique per room, ignoring case", () => {
        const rooms = new RoomManager();
        const room = rooms.createRoom(player("a", "Alice"))!.data!;

        assert.equal(rooms.joinRoom(room.roomCode, player("b", "ALICE")).error, "USERNAME_TAKEN");
    });

    test("rooms respect their max player setting", () => {
        const { room, roomManager } = createTestGame(["A", "B"]);
        room.settings.maxPlayers = 2;

        assert.equal(roomManager.joinRoom(room.roomCode, player("x", "X")).error, "ROOM_FULL");
    });

    test("host leaving hands the crown over; last one out deletes the room", () => {
        const rooms = new RoomManager();
        const room = rooms.createRoom(player("a"))!.data!;
        rooms.joinRoom(room.roomCode, player("b"));

        rooms.leaveRoom(room.roomCode, "a");
        assert.equal(room.hostId, "b");
        assert.equal(room.players.get("b")!.isHost, true);

        assert.equal(rooms.leaveRoom(room.roomCode, "b").data, null);
        assert.equal(rooms.getRoom(room.roomCode), undefined);
    });
});

describe("RoomManager — quick join", () => {
    test("never joins private rooms; creates a public room instead", () => {
        const rooms = new RoomManager();
        const priv = rooms.createRoom(player("a"))!.data!;
        const result = rooms.quickJoin(player("b"))!.data!;

        assert.notEqual(result.roomCode, priv.roomCode);
        assert.equal(result.isPrivate, false);
        assert.equal(result.hostId, "b");
    });

    test("fills the fullest public room first, skipping name clashes", () => {
        const rooms = new RoomManager();
        const small = rooms.quickJoin(player("a", "Ann"))!.data!;
        const big = rooms.createRoom(player("b", "Bob"), { isPrivate: false, allowMidGameJoin: true })!.data!;
        rooms.joinRoom(big.roomCode, player("c", "Cat"));

        assert.equal(rooms.quickJoin(player("d", "Dan")).data!.roomCode, big.roomCode);
        assert.equal(rooms.quickJoin(player("e", "BOB")).data!.roomCode, small.roomCode);
    });
});

describe("RoomManager — ready, mid-game join, settings, kick", () => {
    test("ready toggles both ways, but only in the lobby", () => {
        const { room, roomManager, gameManager, ids } = createTestGame(["A", "B"]);

        roomManager.toggleReady(room.roomCode, ids[1], true);
        assert.equal(room.players.get(ids[1])!.isReady, true);
        roomManager.toggleReady(room.roomCode, ids[1], false);
        assert.equal(room.players.get(ids[1])!.isReady, false);

        gameManager.startGame(room);
        assert.equal(roomManager.toggleReady(room.roomCode, ids[1], true).error, "INVALID_GAME_STATE");
    });

    test("mid-game joins follow the room's setting and join the rotation", () => {
        const closed = createTestGame(["A", "B"]);
        closed.gameManager.startGame(closed.room);
        assert.equal(
            closed.roomManager.joinRoom(closed.room.roomCode, player("x", "X")).error,
            "GAME_ALREADY_STARTED"
        );

        const open = createTestGame(["A", "B"]);
        open.room.allowMidGameJoin = true;
        open.gameManager.startGame(open.room);
        assert.equal(open.roomManager.joinRoom(open.room.roomCode, player("x", "X")).success, true);
        assert.ok(open.room.drawerOrder.includes("x"));
    });

    test("settings: host only, lobby only, room-dependent rules enforced", () => {
        const { room, roomManager, gameManager, ids } = createTestGame(["A", "B", "C"]);
        const update = (who: string, patch: object) => roomManager.updateSettings(room.roomCode, who, patch);

        assert.equal(update(ids[1], { maxRounds: 5 }).error, "NOT_HOST");
        assert.equal(update(ids[0], { maxPlayers: 2 }).error, "MAX_PLAYERS_TOO_LOW");
        assert.equal(
            update(ids[0], { customWords: ["a1", "b2"], customWordsOnly: true }).error,
            "NOT_ENOUGH_CUSTOM_WORDS"
        );
        assert.equal(update(ids[0], { maxRounds: 5 }).success, true);
        assert.equal(room.settings.maxRounds, 5);

        gameManager.startGame(room);
        assert.equal(update(ids[0], { maxRounds: 2 }).error, "INVALID_GAME_STATE");
    });

    test("vote-kick: public rooms only; a majority of the others removes", () => {
        const rooms = new RoomManager();
        const room = rooms.quickJoin(player("a")).data!; // public
        ["b", "c", "d"].forEach((id) => rooms.joinRoom(room.roomCode, player(id)));

        assert.equal(rooms.voteKick(room.roomCode, "a", "a").error, "CANNOT_KICK_SELF");
        // 3 others besides "d" → 2 votes needed.
        assert.equal(rooms.voteKick(room.roomCode, "a", "d").data!.kicked, false);
        assert.equal(
            rooms.voteKick(room.roomCode, "a", "d").data!.kicked,
            false,
            "same voter twice counts once"
        );
        assert.equal(rooms.voteKick(room.roomCode, "b", "d").data!.kicked, true);

        // A leaver's votes stop counting.
        rooms.voteKick(room.roomCode, "c", "b");
        rooms.leaveRoom(room.roomCode, "c");
        assert.equal(room.voteKicks.get("b")?.size ?? 0, 0);

        const priv = createTestGame(["A", "B"]);
        assert.equal(
            priv.roomManager.voteKick(priv.room.roomCode, priv.ids[1], priv.ids[0]).error,
            "VOTE_KICK_UNAVAILABLE"
        );
    });

    test("kick: host only, never yourself, only players in the room", () => {
        const { room, roomManager, ids } = createTestGame(["A", "B"]);

        assert.equal(roomManager.canKick(room.roomCode, ids[1], ids[0]).error, "NOT_HOST");
        assert.equal(roomManager.canKick(room.roomCode, ids[0], ids[0]).error, "CANNOT_KICK_SELF");
        assert.equal(roomManager.canKick(room.roomCode, ids[0], "ghost").error, "PLAYER_NOT_FOUND");
        assert.equal(roomManager.canKick(room.roomCode, ids[0], ids[1]).success, true);
    });
});
