import { RoomSettings } from "../../shared/settings";
import { CanvasManager } from "../managers/CanvasManager";
import { ChatManager } from "../managers/chatManager";
import { GameManager } from "../managers/GameManager";
import { RoomManager } from "../managers/RoomManager";
import { ProfanityFilter } from "../services/ProfanityFilter";
import { WordPickOptions, WordProvider } from "../services/WordService";
import { Room } from "../types/room";
import { createPlayer } from "../utils/createPlayer";

/** Deterministic word source: always the first `count` unused words, in order. */
export class FixedWordProvider implements WordProvider {
    constructor(
        private readonly words: string[] = ["Apple", "Banana", "Cherry", "Ice Cream", "Kangaroo"]
    ) {}

    getRandomWords(count: number, options: WordPickOptions = {}): string[] {
        const excluded = new Set((options.exclude ?? []).map((w) => w.toLowerCase()));
        return this.words.filter((w) => !excluded.has(w.toLowerCase())).slice(0, count);
    }
}

export interface TestGame {
    room: Room;
    /** Player ids in join order; ids are "p0", "p1", ... */
    ids: string[];
    roomManager: RoomManager;
    gameManager: GameManager;
    chatManager: ChatManager;
    canvasManager: CanvasManager;
}

/** A lobby room with the given players (first one hosts), wired to fresh managers. */
export function createTestGame(
    names: string[],
    settings: Partial<RoomSettings> = {}
): TestGame {
    const roomManager = new RoomManager();
    const canvasManager = new CanvasManager();
    const gameManager = new GameManager(new FixedWordProvider(), canvasManager);
    const chatManager = new ChatManager(gameManager, new ProfanityFilter());

    const players = names.map((name, i) => createPlayer(`p${i}`, name));
    const created = roomManager.createRoom(players[0]);

    if (!created.success || !created.data) {
        throw new Error(`createRoom failed: ${created.error}`);
    }

    const room = created.data;

    for (const player of players.slice(1)) {
        const joined = roomManager.joinRoom(room.roomCode, player);
        if (!joined.success) throw new Error(`joinRoom failed: ${joined.error}`);
    }

    Object.assign(room.settings, settings);

    return {
        room,
        ids: players.map((p) => p.id),
        roomManager,
        gameManager,
        chatManager,
        canvasManager,
    };
}

/** Starts the game and has the drawer pick the first word option. */
export function startAndDraw(game: TestGame): string {
    game.gameManager.startGame(game.room);
    return pickWord(game);
}

export function pickWord(game: TestGame): string {
    const { room, gameManager } = game;
    const word = room.wordOptions[0];
    const result = gameManager.selectWord(room, room.currentDrawerId!, word);
    if (!result.success) throw new Error(`selectWord failed: ${result.error}`);
    return word;
}
