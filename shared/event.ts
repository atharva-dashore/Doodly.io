export const EVENTS = {
  CREATE_ROOM: "create-room",
  ROOM_CREATED: "room-created",

  JOIN_ROOM: "join-room",
  QUICK_JOIN: "quick-join",
  PLAYER_JOINED: "player-joined",

  GET_ROOM: "get-room",
  ROOM_STATE: "room-state",

  PLAYER_READY: "player-ready",
  TOGGLE_READY: "toggle-ready",

  START_GAME: "start-game",
  SELECT_WORD: "select-word",

  LEAVE_ROOM: "leave-room",
  LEFT_ROOM: "left-room",

  ROOM_DELETED: "room-deleted",

  SEND_MESSAGE: "send-message",
  NEW_MESSAGE: "new-message",

  START_STROKE: "start-stroke",
  DRAW_STROKE: "draw-stroke",
  END_STROKE: "end-stroke",
  CLEAR_CANVAS: "clear-canvas",

  ERROR: "error",


  // Development
  DEBUG_START_TURN: "debug-start-turn",
  DEBUG_END_TURN: "debug-end-turn",
  DEBUG_NEXT_ROUND: "debug-next-round",
  DEBUG_END_GAME: "debug-end-game",


} as const;