/**
 * End-to-end: a real Socket.IO server in-process on a random port, driven
 * by real clients. Covers the flows that only show up across the wire —
 * sessions, reconnect, per-viewer state and chat routing.
 */
import { after, before, describe, test } from "node:test";
import assert from "node:assert/strict";
import { createServer, Server as HttpServer } from "node:http";
import { AddressInfo } from "node:net";
import type { Server } from "socket.io";
import { io as connect, Socket as ClientSocket } from "socket.io-client";
import type { CanvasSnapshot } from "../../shared/canvas";
import type { ChatMessage } from "../../shared/chat";
import type { PublicPlayer, PublicRoom } from "../../shared/room";

// Must be set before server modules load (config is read at import time).
process.env.RECONNECT_GRACE_SECONDS = "1";
process.env.LOG_LEVEL = "error";

interface TestClient {
    socket: ClientSocket;
    states: PublicRoom[];
    messages: ChatMessage[];
    errors: string[];
    session?: { token: string; playerId: string; roomCode: string };
    history?: ChatMessage[];
}

let httpServer: HttpServer;
let ioServer: Server;
let url: string;
const clients: TestClient[] = [];

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function waitUntil<T>(read: () => T | undefined | null | false, timeoutMs = 3000): Promise<T> {
    const end = Date.now() + timeoutMs;
    while (Date.now() < end) {
        const value = read();
        if (value) return value;
        await sleep(20);
    }
    throw new Error("timed out waiting for condition");
}

async function client(): Promise<TestClient> {
    const socket = connect(url, { transports: ["websocket"], reconnection: false });
    const c: TestClient = { socket, states: [], messages: [], errors: [] };
    socket.on("room-state", ({ room }) => c.states.push(room));
    socket.on("new-message", ({ message }) => c.messages.push(message));
    socket.on("error", (e) => c.errors.push(e?.error));
    socket.on("session", (s) => (c.session = s));
    socket.on("chat-history", ({ messages }) => (c.history = messages));
    await new Promise<void>((resolve) => socket.on("connect", () => resolve()));
    clients.push(c);
    return c;
}

const last = (c: TestClient) => c.states.at(-1);

before(async () => {
    const { Server } = await import("socket.io");
    const { registerSockets } = await import("../socket/index");

    httpServer = createServer();
    ioServer = new Server(httpServer);
    registerSockets(ioServer);
    await new Promise<void>((resolve) => httpServer.listen(0, resolve));
    url = `http://localhost:${(httpServer.address() as AddressInfo).port}`;
});

after(async () => {
    clients.forEach((c) => c.socket.close());
    await new Promise<void>((resolve) => ioServer.close(() => resolve()));
});

/** Ana hosts, Ben and Cy join; everyone ready; game started with Ana drawing. */
async function startedGame() {
    const ana = await client();
    ana.socket.emit("create-room", { username: "Ana" });
    const code = (await waitUntil(() => last(ana)?.roomCode)) as string;

    const others: TestClient[] = [];
    for (const name of ["Ben", "Cy"]) {
        const c = await client();
        c.socket.emit("join-room", { roomCode: code, username: name });
        await waitUntil(() => last(c)?.roomCode === code);
        others.push(c);
    }

    for (const c of [ana, ...others]) c.socket.emit("toggle-ready", { roomCode: code, isReady: true });
    await waitUntil(
        () => last(ana)?.players.every((p: PublicPlayer) => p.isReady) && last(ana)!.players.length === 3
    );
    ana.socket.emit("start-game", { roomCode: code });
    await waitUntil(() => last(ana)?.gameState === "WORD_SELECTION");

    return { code, ana, ben: others[0], cy: others[1] };
}

describe("socket server end-to-end", () => {
    test("a malformed payload is rejected without hurting the server", async () => {
        const c = await client();
        c.socket.emit("create-room");
        c.socket.emit("send-message", { roomCode: "ABCDEF", message: { evil: true } });
        await waitUntil(() => c.errors.length >= 2);

        assert.ok(c.errors.every((e) => e === "INVALID_PAYLOAD"));
        assert.ok(c.socket.connected);
    });

    test("full turn: per-viewer word, guessing, insider chat, turn end", async () => {
        const { code, ana, ben, cy } = await startedGame();
        const word = last(ana)!.wordOptions![0];
        ana.socket.emit("select-word", { roomCode: code, word });
        await waitUntil(() => last(ben)?.gameState === "DRAWING");

        assert.equal(last(ana)!.currentWord, word, "drawer sees the word");
        assert.notEqual(last(ben)!.currentWord, word, "guesser sees it masked");
        assert.ok(!JSON.stringify(ben.states).includes(ana.session!.token), "tokens never broadcast");

        ben.socket.emit("send-message", { roomCode: code, message: word.toLowerCase() });
        await waitUntil(() => cy.messages.some((m) => m.message === "Ben guessed the word!"));
        assert.ok(cy.messages.every((m) => !m.message.toLowerCase().includes(word.toLowerCase())));
        await waitUntil(() => last(ben)?.currentWord === word);

        ben.socket.emit("send-message", { roomCode: code, message: "insider only" });
        await waitUntil(() => ana.messages.some((m) => m.message === "insider only"));
        await sleep(100);
        assert.ok(!cy.messages.some((m) => m.message === "insider only"), "word can't leak to Cy");

        cy.socket.emit("send-message", { roomCode: code, message: word });
        const ended = await waitUntil(() => last(ana)?.gameState === "TURN_END" && last(ana));
        assert.ok(ended.turnScores[ben.session!.playerId] > 0);
    });

    test("a refresh keeps the seat, history and drawing; expiry removes it", async () => {
        const { code, ana, ben } = await startedGame();
        ana.socket.emit("select-word", { roomCode: code, word: last(ana)!.wordOptions![0] });
        await waitUntil(() => last(ben)?.gameState === "DRAWING");
        ana.socket.emit("start-stroke", { roomCode: code, x: 10, y: 20, color: "#ff0000", size: 6 });
        ana.socket.emit("draw-stroke", { roomCode: code, x: 30, y: 40 });
        ben.socket.emit("send-message", { roomCode: code, message: "before refresh" });
        await sleep(150);

        // Refresh: new socket, same token.
        const { token, playerId } = ben.session!;
        ben.socket.close();
        await waitUntil(
            () => last(ana)?.players.find((p: PublicPlayer) => p.id === playerId)?.isConnected === false
        );

        const ben2 = await client();
        const snapshot = new Promise<CanvasSnapshot>((resolve) => ben2.socket.on("canvas-snapshot", resolve));
        ben2.socket.emit("resume-session", { roomCode: code, token });
        await waitUntil(() => ben2.session?.playerId === playerId);
        ben2.socket.emit("get-canvas", { roomCode: code });

        assert.deepEqual((await snapshot).strokes[0].points, [10, 20, 30, 40]);
        assert.ok(ben2.history?.some((m) => m.message === "before refresh"));
        await waitUntil(
            () => last(ana)?.players.find((p: PublicPlayer) => p.id === playerId)?.isConnected === true
        );

        // Drop for good: removed after the (1s) grace period.
        ben2.socket.close();
        await waitUntil(() => last(ana)?.players.length === 2, 3000);
        assert.ok(ana.messages.some((m) => m.message === "Ben left the room."));
    });
});
