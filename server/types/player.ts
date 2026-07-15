

export interface Player {
    id: string;          // socket.id
    username: string;
    score: number;
    isHost: boolean;
    isDrawer: boolean;
    isReady: boolean;
}
