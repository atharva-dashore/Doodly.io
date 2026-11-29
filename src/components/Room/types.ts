import type { RoomSettings } from "../../../shared/settings";

/** Everything the room screen can ask the server to do. Emitted by the room page. */
export type RoomActions = {
    toggleReady: () => void;
    startGame: () => void;
    selectWord: (word: string) => void;
    sendMessage: (message: string) => void;
    leave: () => void;
    returnToLobby: () => void;
    updateSettings: (patch: Partial<RoomSettings>) => void;
    kick: (playerId: string) => void;
    voteKick: (playerId: string) => void;
};
