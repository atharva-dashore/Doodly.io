import { Player } from "../types/player";


export function createPlayer(
    socketId: string,
    username: string
): Player {
    return {
        id: socketId,
        username,
        score: 0,
        isHost: false,
        isDrawer: false,
        isReady: false,
    };
}