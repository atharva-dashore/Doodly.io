import express from "express";
import { createServer } from "http";
import { Server } from "socket.io";
import { registerSockets } from "./socket/index";

const app = express();

const httpServer = createServer(app);

const io = new Server(httpServer, {
    cors: {
        origin: "http://localhost:3000",
        methods: ["GET", "POST"],
    },
});

app.get("/", (_, res) => {
    res.send("Server running 🚀");
});

registerSockets(io);

const PORT = process.env.PORT || 5000;

httpServer.listen(PORT, () => {
    console.log("Server running on http://localhost:5000");
});