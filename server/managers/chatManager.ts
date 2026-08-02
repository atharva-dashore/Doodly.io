import { randomUUID } from "crypto";
import { CHAT_CONFIG, CHAT_MESSAGE_TYPE, ChatMessage } from "../../shared/chat";
import { CHAT_ERRORS, ROOM_ERRORS } from "../../shared/error";
import { GAME_STATE } from "../../shared/gameState";
import { Result } from "../../shared/result";
import { GameManager } from "./GameManager";
import { Room } from "../types/room";

export interface SendMessageResult {
    chatMessage: ChatMessage;
    /** True if this message was a correct guess (and was consumed as one, not shown in chat). */
    correctGuess: boolean;
    /** True if every non-drawer player has now guessed correctly. */
    allGuessed: boolean;
}

export class ChatManager {
    constructor(private readonly gameManager: GameManager) {}

    sendMessage(
        room: Room,
        senderId: string,
        message: string
    ): Result<SendMessageResult> {
        const player = room.players.get(senderId);

        if (!player) {
            return {
                success: false,
                error: ROOM_ERRORS.PLAYER_NOT_FOUND,
            };
        }

        const trimmed = message.trim();

        if (!trimmed) {
            return {
                success: false,
                error: CHAT_ERRORS.EMPTY_MESSAGE,
            };
        }

        if (trimmed.length > CHAT_CONFIG.MAX_MESSAGE_LENGTH) {
            return {
                success: false,
                error: CHAT_ERRORS.MESSAGE_TOO_LONG,
            };
        }

        if (this.isCorrectGuess(room, senderId, trimmed)) {
            room.guessedPlayerIds.add(senderId);
            this.gameManager.awardCorrectGuess(room, senderId);

            return {
                success: true,
                data: {
                    chatMessage: this.buildSystemMessage(
                        `${player.username} guessed the word!`
                    ),
                    correctGuess: true,
                    allGuessed: this.haveAllNonDrawersGuessed(room),
                },
            };
        }

        return {
            success: true,
            data: {
                chatMessage: this.buildChatMessage(
                    senderId,
                    player.username,
                    trimmed
                ),
                correctGuess: false,
                allGuessed: false,
            },
        };
    }

    /** Drawer messages, already-guessed players, and non-drawing phases are never treated as guesses. */
    private isCorrectGuess(
        room: Room,
        senderId: string,
        trimmed: string
    ): boolean {
        const isDrawer = senderId === room.currentDrawerId;
        const alreadyGuessed = room.guessedPlayerIds.has(senderId);
        const isDrawingPhase = room.gameState === GAME_STATE.DRAWING;

        if (isDrawer || alreadyGuessed || !isDrawingPhase || !room.currentWord) {
            return false;
        }

        return trimmed.toLowerCase() === room.currentWord.toLowerCase();
    }

    private haveAllNonDrawersGuessed(room: Room): boolean {
        const guessableCount = [...room.players.keys()].filter(
            (id) => id !== room.currentDrawerId
        ).length;

        return guessableCount > 0 && room.guessedPlayerIds.size >= guessableCount;
    }

    private buildChatMessage(
        senderId: string,
        senderName: string,
        message: string
    ): ChatMessage {
        return {
            id: randomUUID(),
            type: CHAT_MESSAGE_TYPE.CHAT,
            senderId,
            senderName,
            message,
            timestamp: Date.now(),
        };
    }

    private buildSystemMessage(message: string): ChatMessage {
        return {
            id: randomUUID(),
            type: CHAT_MESSAGE_TYPE.SYSTEM,
            senderId: "system",
            senderName: "System",
            message,
            timestamp: Date.now(),
        };
    }
}
