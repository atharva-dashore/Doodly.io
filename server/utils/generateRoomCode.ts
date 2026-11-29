import { randomInt } from "crypto";
import { GAME_CONFIG } from "../../shared/game";

const CHARACTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";

/** Cryptographically random, so private room codes can't be predicted. */
export function generateRoomCode(
    length: number = GAME_CONFIG.ROOM_CODE_LENGTH
): string {
    let roomCode = "";

    for (let i = 0; i < length; i++) {
        roomCode += CHARACTERS[randomInt(CHARACTERS.length)];
    }

    return roomCode;
}
