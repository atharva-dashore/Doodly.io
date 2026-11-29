import { CanvasManager } from "./managers/CanvasManager";
import { ChatManager } from "./managers/chatManager";
import { GameManager } from "./managers/GameManager";
import { RoomManager } from "./managers/RoomManager";
import { SessionManager } from "./managers/SessionManager";
import { TimerManager } from "./managers/TimerManager";
import { profanityFilter } from "./services/ProfanityFilter";
import { wordService } from "./services/WordService";

export const roomManager = new RoomManager();
export const sessionManager = new SessionManager();
export const canvasManager = new CanvasManager();
export const gameManager = new GameManager(wordService, canvasManager);
export const timerManager = new TimerManager();
export const chatManager = new ChatManager(gameManager, profanityFilter);
