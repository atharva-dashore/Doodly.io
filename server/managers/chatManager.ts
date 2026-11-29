import { randomUUID } from "crypto";
import {
    CHAT_AUDIENCE,
    CHAT_CONFIG,
    CHAT_MESSAGE_TYPE,
    ChatAudience,
    ChatMessage,
} from "../../shared/chat";
import { CHAT_ERRORS, ROOM_ERRORS } from "../../shared/error";
import { GAME_STATE } from "../../shared/gameState";
import { Result } from "../../shared/result";
import { ProfanityFilter } from "../services/ProfanityFilter";
import { isCloseGuess, isCorrectGuess } from "../utils/guessMatching";
import { GameManager } from "./GameManager";
import { Room } from "../types/room";

/**
 * A message plus who may receive it. `recipientIds` undefined = the whole
 * room; otherwise only those players (and only they get it in history).
 */
export interface ChatDelivery {
    message: ChatMessage;
    recipientIds?: string[];
}

export interface SendMessageResult {
    deliveries: ChatDelivery[];
    /** True if this message was a correct guess (consumed as one, never shown). */
    correctGuess: boolean;
    /** True if every connected non-drawer player has now guessed correctly. */
    allGuessed: boolean;
}

interface StoredDelivery {
    message: ChatMessage;
    recipientIds?: ReadonlySet<string>;
}

export class ChatManager {
    /** Recent deliveries per room, replayed to reconnecting players. */
    private history = new Map<string, StoredDelivery[]>();

    constructor(
        private readonly gameManager: GameManager,
        private readonly profanityFilter: ProfanityFilter
    ) {}

    /**
     * Turns one incoming message into the deliveries it causes:
     *
     *  - Guessers mid-turn: their message is checked as a guess. Correct →
     *    replaced by "X guessed the word!". Close (a typo away) → seen only by
     *    the guesser and those who know the word, plus a private "close!"
     *    nudge. Anything else → shown to everyone.
     *  - The drawer and players who already guessed, mid-turn: only each
     *    other see it, so nobody can leak the word to those still guessing.
     *  - Any other phase: ordinary chat for everyone.
     */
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

        const word = room.currentWord;
        const isTurnLive = room.gameState === GAME_STATE.DRAWING && !!word;
        const isDrawer = senderId === room.currentDrawerId;
        const hasGuessed = room.guessedPlayerIds.has(senderId);
        const text = this.profanityFilter.mask(trimmed);

        if (isTurnLive && (isDrawer || hasGuessed)) {
            return this.ok([
                {
                    message: this.createChatMessage(player.id, player.username, text, CHAT_AUDIENCE.GUESSED),
                    recipientIds: this.insiderIds(room),
                },
            ]);
        }

        if (isTurnLive && isCorrectGuess(trimmed, word)) {
            room.guessedPlayerIds.add(senderId);
            this.gameManager.awardCorrectGuess(room, senderId);

            return {
                success: true,
                data: {
                    deliveries: [
                        { message: this.createSystemMessage(`${player.username} guessed the word!`) },
                    ],
                    correctGuess: true,
                    allGuessed: this.gameManager.haveAllGuessed(room),
                },
            };
        }

        if (isTurnLive && isCloseGuess(trimmed, word)) {
            // A near miss is one typo from the answer — showing it to other
            // guessers would hand them the word. Only the guesser and players
            // who already know the word see it.
            return this.ok([
                {
                    message: this.createChatMessage(player.id, player.username, text, CHAT_AUDIENCE.PRIVATE),
                    recipientIds: [...new Set([senderId, ...this.insiderIds(room)])],
                },
                {
                    message: this.createMessage(
                        CHAT_MESSAGE_TYPE.CLOSE_GUESS,
                        CHAT_AUDIENCE.PRIVATE,
                        "system",
                        "System",
                        `"${text}" is close!`
                    ),
                    recipientIds: [senderId],
                },
            ]);
        }

        return this.ok([
            { message: this.createChatMessage(player.id, player.username, text, CHAT_AUDIENCE.EVERYONE) },
        ]);
    }

    /** Game-generated chat line for the whole room (joins, leaves, correct guesses). */
    createSystemMessage(message: string): ChatMessage {
        return this.createMessage(
            CHAT_MESSAGE_TYPE.SYSTEM,
            CHAT_AUDIENCE.EVERYONE,
            "system",
            "System",
            message
        );
    }

    /** Stores a delivered message, keeping only the latest few per room. */
    record(roomCode: string, delivery: ChatDelivery): void {
        const entries = this.history.get(roomCode) ?? [];
        entries.push({
            message: delivery.message,
            recipientIds: delivery.recipientIds
                ? new Set(delivery.recipientIds)
                : undefined,
        });

        if (entries.length > CHAT_CONFIG.HISTORY_LIMIT) {
            entries.splice(0, entries.length - CHAT_CONFIG.HISTORY_LIMIT);
        }

        this.history.set(roomCode, entries);
    }

    /** History as this player originally saw it — restricted messages only if they received them. */
    getHistory(roomCode: string, viewerId: string): ChatMessage[] {
        return (this.history.get(roomCode) ?? [])
            .filter((entry) => !entry.recipientIds || entry.recipientIds.has(viewerId))
            .map((entry) => entry.message);
    }

    deleteRoom(roomCode: string): void {
        this.history.delete(roomCode);
    }

    /** The drawer plus everyone who has guessed this turn. */
    private insiderIds(room: Room): string[] {
        const ids = new Set(room.guessedPlayerIds);

        if (room.currentDrawerId) {
            ids.add(room.currentDrawerId);
        }

        return [...ids];
    }

    private ok(deliveries: ChatDelivery[]): Result<SendMessageResult> {
        return {
            success: true,
            data: { deliveries, correctGuess: false, allGuessed: false },
        };
    }

    private createChatMessage(
        senderId: string,
        senderName: string,
        message: string,
        audience: ChatAudience
    ): ChatMessage {
        return this.createMessage(CHAT_MESSAGE_TYPE.CHAT, audience, senderId, senderName, message);
    }

    private createMessage(
        type: ChatMessage["type"],
        audience: ChatAudience,
        senderId: string,
        senderName: string,
        message: string
    ): ChatMessage {
        return {
            id: randomUUID(),
            type,
            audience,
            senderId,
            senderName,
            message,
            timestamp: Date.now(),
        };
    }
}
