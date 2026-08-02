export class TimerManager {
    private timers = new Map<string, NodeJS.Timeout>();

    schedule(roomCode: string, delayMs: number, callback: () => void): void {
        this.clear(roomCode);

        const timer = setTimeout(() => {
            this.timers.delete(roomCode);
            callback();
        }, delayMs);

        this.timers.set(roomCode, timer);
    }

    clear(roomCode: string): void {
        const existing = this.timers.get(roomCode);

        if (existing) {
            clearTimeout(existing);
            this.timers.delete(roomCode);
        }
    }

    clearAll(): void {
        for (const roomCode of this.timers.keys()) {
            this.clear(roomCode);
        }
    }
}
