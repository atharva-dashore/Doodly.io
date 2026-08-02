export const CHAT_CONFIG = {
    /** Max characters allowed in a single chat message. */
    MAX_MESSAGE_LENGTH: 200,
} as const;

export const CHAT_MESSAGE_TYPE = {
    CHAT: "CHAT",
    SYSTEM: "SYSTEM",
} as const;

export type ChatMessageType =
    (typeof CHAT_MESSAGE_TYPE)[keyof typeof CHAT_MESSAGE_TYPE];

export interface ChatMessage {
    id: string;
    type: ChatMessageType;
    senderId: string;
    senderName: string;
    message: string;
    timestamp: number;
}
