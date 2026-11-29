export interface Player {
    /** Stable, public player id — survives reconnects (unlike socket.id). */
    id: string;
    username: string;
    score: number;
    isHost: boolean;
    isDrawer: boolean;
    isReady: boolean;
    isConnected: boolean;
}
