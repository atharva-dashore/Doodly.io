import { Player } from "../types/player";

export function createPlayer(playerId: string, username: string): Player {
    return {
        id: playerId,
        username,
        score: 0,
        isHost: false,
        isDrawer: false,
        isReady: false,
        isConnected: true,
    };
}
