import express from "express";
import { createServer } from "http";
import { Server } from "socket.io";
import { setupSocket } from "./socket";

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

setupSocket(io)

httpServer.listen(5000, () => {
    console.log("Server running on http://localhost:5000");
});