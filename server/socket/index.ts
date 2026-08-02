import { Server } from "socket.io";
import { canvasManager, chatManager, gameManager, roomManager, timerManager } from "../context";
import { registerCanvasHandlers } from "./canvas.socket";
import { registerChatHandlers } from "./chat.socket";
import { registerGameHandlers } from "./game.socket";
import { registerRoomHandlers } from "./room.socket";

export function registerSockets(io: Server): void {
    io.on("connection", (socket) => {
        console.log("Connected:", socket.id);

        registerRoomHandlers({
            io,
            socket,
            roomManager,
            timerManager,
        });

        registerGameHandlers({
            io,
            socket,
            roomManager,
            gameManager,
            timerManager,
        });

        registerChatHandlers({
            io,
            socket,
            roomManager,
            chatManager,
            gameManager,
            timerManager,
        });

        registerCanvasHandlers({
            io,
            socket,
            roomManager,
            canvasManager,
        });

        socket.on("disconnect", () => {
            console.log("Disconnected:", socket.id);
        });
    });
}
