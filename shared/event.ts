export const EVENTS = {
    CREATE_ROOM: "create-room",
    JOIN_ROOM: "join-room",
    QUICK_JOIN: "quick-join",

    GET_ROOM: "get-room",
    ROOM_STATE: "room-state",

    /** Server → client: your seat's credentials, sent on every create/join/resume. */
    SESSION: "session",
    /** Client → server: reclaim a seat after a refresh or dropped connection. */
    RESUME_SESSION: "resume-session",
    /** Server → client: the token no longer matches a seat in that room. */
    SESSION_INVALID: "session-invalid",
    /** Server → client: this seat was resumed from another tab/connection. */
    SESSION_REPLACED: "session-replaced",

    TOGGLE_READY: "toggle-ready",

    UPDATE_SETTINGS: "update-settings",
    KICK_PLAYER: "kick-player",
    /** Public rooms: any player can vote to remove another; a majority removes them. */
    VOTE_KICK: "vote-kick",
    /** Server → client: the host removed you from the room. */
    KICKED: "kicked",

    START_GAME: "start-game",
    RETURN_TO_LOBBY: "return-to-lobby",
    SELECT_WORD: "select-word",

    LEAVE_ROOM: "leave-room",
    LEFT_ROOM: "left-room",

    SEND_MESSAGE: "send-message",
    NEW_MESSAGE: "new-message",

    START_STROKE: "start-stroke",
    DRAW_STROKE: "draw-stroke",
    END_STROKE: "end-stroke",
    CLEAR_CANVAS: "clear-canvas",
    GET_CANVAS: "get-canvas",
    CANVAS_SNAPSHOT: "canvas-snapshot",

    CHAT_HISTORY: "chat-history",

    ERROR: "error",
} as const;
