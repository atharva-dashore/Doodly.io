import express from "express";
import { createServer } from "http";
import { Server } from "socket.io";
import { CLIENT_ORIGINS, PORT, SOCKET_MAX_PAYLOAD_BYTES } from "./config/env";
import { roomManager, timerManager } from "./context";
import { registerSockets } from "./socket/index";
import { createLogger } from "./utils/logger";

const log = createLogger("server");

const app = express();
app.disable("x-powered-by");

const httpServer = createServer(app);

const io = new Server(httpServer, {
    cors: {
        origin: [...CLIENT_ORIGINS],
        methods: ["GET", "POST"],
    },
    // `cors` only covers the HTTP polling handshake; this also rejects
    // direct WebSocket upgrades sent from other websites' pages.
    allowRequest: (req, callback) => {
        const origin = req.headers.origin;
        callback(null, !origin || CLIENT_ORIGINS.includes(origin));
    },
    maxHttpBufferSize: SOCKET_MAX_PAYLOAD_BYTES,
});

app.get("/", (_req, res) => {
    res.json({ status: "ok", rooms: roomManager.getRoomCount() });
});

registerSockets(io);

process.on("unhandledRejection", (reason) => {
    log.error("unhandled promise rejection", reason);
});

httpServer.listen(PORT, () => {
    log.info(`listening on port ${PORT}`, { allowedOrigins: CLIENT_ORIGINS });
});

/**
 * On SIGTERM/SIGINT (deploys, restarts, Ctrl+C): stop timers, close every
 * socket and the HTTP server, then exit. All game state is in memory, so
 * active rooms end here; clients reconnect to the next instance and land
 * back on the home page. A hard exit after 5s stops a stuck close from
 * hanging the shutdown.
 */
let shuttingDown = false;

function shutdown(signal: string): void {
    if (shuttingDown) {
        return;
    }

    shuttingDown = true;
    log.info(`${signal} received, shutting down`, { rooms: roomManager.getRoomCount() });

    timerManager.clearAll();

    setTimeout(() => {
        log.warn("shutdown timed out, forcing exit");
        process.exit(1);
    }, 5000).unref();

    io.close(() => {
        log.info("shutdown complete");
        process.exit(0);
    });
}

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
