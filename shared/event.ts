export const EVENTS = {
    CREATE_ROOM: "create-room",
    ROOM_CREATED: "room-created",
  
    JOIN_ROOM: "join-room",
    PLAYER_JOINED: "player-joined",
  
    GET_ROOM: "get-room",
    ROOM_STATE: "room-state",

    PLAYER_READY: "player-ready",
    TOGGLE_READY: "toggle-ready",

    START_GAME: "start-game",
  
    ERROR: "error",
  } as const;