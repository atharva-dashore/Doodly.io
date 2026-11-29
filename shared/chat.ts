export const CHAT_CONFIG = {
    /** Max characters allowed in a single chat message. */
    MAX_MESSAGE_LENGTH: 200,
    /** Recent messages kept per room and replayed to a reconnecting player. */
    HISTORY_LIMIT: 50,
} as const;

export const CHAT_MESSAGE_TYPE = {
    /** A player's message. */
    CHAT: "CHAT",
    /** Game announcements: joins, leaves, correct guesses. */
    SYSTEM: "SYSTEM",
    /** Private nudge to a guesser whose guess was nearly right. */
    CLOSE_GUESS: "CLOSE_GUESS",
} as const;

export type ChatMessageType =
    (typeof CHAT_MESSAGE_TYPE)[keyof typeof CHAT_MESSAGE_TYPE];

/** Who a message was delivered to — lets the client style restricted messages. */
export const CHAT_AUDIENCE = {
    EVERYONE: "EVERYONE",
    /**
     * Only the drawer and players who already guessed this turn. Their chat
     * is kept away from everyone else so it can't give the word away.
     */
    GUESSED: "GUESSED",
    /** Only the one player it concerns (e.g. a close-guess nudge). */
    PRIVATE: "PRIVATE",
} as const;

export type ChatAudience = (typeof CHAT_AUDIENCE)[keyof typeof CHAT_AUDIENCE];

export interface ChatMessage {
    id: string;
    type: ChatMessageType;
    audience: ChatAudience;
    senderId: string;
    senderName: string;
    message: string;
    timestamp: number;
}
