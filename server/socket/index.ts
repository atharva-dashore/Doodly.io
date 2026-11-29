import { Server } from "socket.io";
import {
    canvasManager,
    chatManager,
    gameManager,
    roomManager,
    sessionManager,
    timerManager,
} from "../context";
import { RateLimiter } from "../utils/rateLimiter";
import { RoomServices } from "../utils/roomMembership";
import { registerCanvasHandlers } from "./canvas.socket";
import { registerChatHandlers } from "./chat.socket";
import { registerGameHandlers } from "./game.socket";
import { createGuardedOn } from "./guard";
import { registerRoomHandlers } from "./room.socket";

export function registerSockets(io: Server): void {
    const services: RoomServices = {
        io,
        roomManager,
        sessionManager,
        gameManager,
        timerManager,
        canvasManager,
        chatManager,
    };

    io.on("connection", (socket) => {
        // One limiter per connection; shared by every handler domain so
        // related events (e.g. create/join/quick-join) draw from one bucket.
        const on = createGuardedOn(socket, new RateLimiter());
        const deps = { socket, on, services };

        registerRoomHandlers(deps);
        registerGameHandlers(deps);
        registerChatHandlers(deps);
        registerCanvasHandlers(deps);
    });
}
