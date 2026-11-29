import { PublicRoom } from "../../shared/room";
import { PublicRoomSettings } from "../../shared/settings";
import { Room } from "../types/room";

export interface SerializeRoomOptions {
    /** Viewer's player id — used to reveal viewer-specific fields. */
    viewerId?: string;
}

/** Letters and digits are guessable; spaces and punctuation are always shown. */
const GUESSABLE = /[A-Za-z0-9]/;

/** Per-character hint: the character, or "_" while a guessable one is hidden. */
function buildWordHint(word: string, revealed: ReadonlySet<number>): string[] {
    return [...word].map((char, index) =>
        !GUESSABLE.test(char) || revealed.has(index) ? char : "_"
    );
}

/**
 * Masked display string, e.g. "P _ z _ a", or "_ _ _      _ _ _ _ _" for
 * "Ice Cream". Word gaps use non-breaking spaces so HTML doesn't collapse them.
 */
function maskWord(hint: string[]): string {
    return hint.map((char) => (char === " " ? "  " : char)).join(" ");
}

function serializeSettings(room: Room, isHost: boolean): PublicRoomSettings {
    const { customWords, ...rest } = room.settings;

    return {
        ...rest,
        customWordCount: customWords.length,
        ...(isHost ? { customWords: [...customWords] } : {}),
    };
}

export function serializeRoom(
    room: Room,
    options: SerializeRoomOptions = {}
): PublicRoom {
    const viewerId = options.viewerId;
    const isDrawer = viewerId !== undefined && viewerId === room.currentDrawerId;
    const isHost = viewerId !== undefined && viewerId === room.hostId;
    // Players who already guessed know the word — show it to them too.
    const hasGuessed = viewerId !== undefined && room.guessedPlayerIds.has(viewerId);
    const showWord =
        isDrawer ||
        hasGuessed ||
        room.gameState === "TURN_END" ||
        room.gameState === "GAME_OVER";

    const word = room.currentWord;
    const hint = word
        ? showWord
            ? [...word]
            : buildWordHint(word, room.revealedIndices)
        : undefined;

    return {
        roomCode: room.roomCode,
        hostId: room.hostId,
        players: [...room.players.values()],
        maxPlayers: room.settings.maxPlayers,
        isPrivate: room.isPrivate,
        allowMidGameJoin: room.allowMidGameJoin,
        settings: serializeSettings(room, isHost),
        isGameStarted: room.isGameStarted,
        gameState: room.gameState,
        currentRound: room.currentRound,
        maxRounds: room.settings.maxRounds,
        currentTurn: room.currentTurn,
        currentDrawerIndex: room.currentDrawerIndex,
        currentDrawerId: room.currentDrawerId,
        drawerOrder: [...room.drawerOrder],
        currentWord: word && hint ? (showWord ? word : maskWord(hint)) : undefined,
        wordHint: hint,
        wordOptions: isDrawer ? [...room.wordOptions] : undefined,
        guessedPlayerIds: [...room.guessedPlayerIds],
        turnScores: Object.fromEntries(room.turnScores),
        voteKicks: Object.fromEntries(
            [...room.voteKicks].map(([target, voters]) => [target, [...voters]])
        ),
        turnDuration: room.settings.turnDuration,
        wordSelectionDuration: room.wordSelectionDuration,
        remainingTime: room.remainingTime,
        phaseDuration: room.phaseDuration,
        phaseEndsAt: room.phaseEndsAt,
    };
}
