import { GAME_CONFIG } from "../../shared/game";
import { GAME_STATE, isGameInProgress } from "../../shared/gameState";
import { GAME_ERRORS, ROOM_ERRORS } from "../../shared/error";
import { Result } from "../../shared/result";
import { WordProvider } from "../services/WordService";
import { CanvasManager } from "./CanvasManager";
import { Room } from "../types/room";
import { createInitialGameFields, resetTurnFields } from "../utils/gameDefaults";

/**
 * Turn/round state machine:
 *
 *   LOBBY → WORD_SELECTION → DRAWING → TURN_END → WORD_SELECTION (next drawer)
 *                                    ↘ GAME_OVER (last turn) → LOBBY (after delay)
 *
 * Every transition that starts a timed phase sets `phaseEndsAt`. The socket
 * layer keeps one timer per room, aimed at `getNextTimerAt()` — the phase end
 * or, while drawing, the next hint — and calls `handleTimer()` when it fires.
 */

/** Letters and digits can be revealed as hints; spaces/punctuation are always shown. */
const GUESSABLE = /[A-Za-z0-9]/;

/** A timer firing up to this early (setTimeout rounding) still counts as on time. */
const TIMER_TOLERANCE_MS = 25;
export class GameManager {
    constructor(
        private readonly wordProvider: WordProvider,
        private readonly canvasManager: CanvasManager
    ) {}

    startGame(room: Room): Result<Room> {
        if (room.players.size < GAME_CONFIG.MIN_PLAYERS) {
            return {
                success: false,
                error: GAME_ERRORS.NOT_ENOUGH_PLAYERS,
            };
        }

        room.drawerOrder = [...room.players.keys()];
        room.currentRound = 1;
        room.currentTurn = 0;
        room.currentDrawerIndex = 0;
        room.isGameStarted = true;
        room.usedWords.clear();

        for (const player of room.players.values()) {
            player.score = 0;
            player.isReady = false;
            player.isDrawer = false;
        }

        return this.startTurn(room);
    }

    startTurn(room: Room): Result<Room> {
        resetTurnFields(room);
        this.canvasManager.resetForNewTurn(room.roomCode);

        // Defensive: drop any rotation entries for players no longer here,
        // so a stale id can never stall the game.
        room.currentDrawerIndex = Math.max(0, room.currentDrawerIndex);
        while (
            room.currentDrawerIndex < room.drawerOrder.length &&
            !room.players.has(room.drawerOrder[room.currentDrawerIndex])
        ) {
            room.drawerOrder.splice(room.currentDrawerIndex, 1);
        }

        if (room.drawerOrder.length === 0) {
            return this.endGame(room);
        }

        if (room.currentDrawerIndex >= room.drawerOrder.length) {
            return this.nextRound(room);
        }

        room.currentTurn += 1;
        room.currentDrawerId = room.drawerOrder[room.currentDrawerIndex];
        this.syncDrawerFlags(room);

        room.wordOptions = this.wordProvider.getRandomWords(
            room.settings.wordOptionCount,
            {
                exclude: [...room.usedWords],
                customWords: room.settings.customWords,
                customOnly: room.settings.customWordsOnly,
            }
        );
        room.gameState = GAME_STATE.WORD_SELECTION;
        this.startPhaseTimer(room, room.wordSelectionDuration);

        return {
            success: true,
            data: room,
        };
    }

    selectWord(room: Room, playerId: string, word: string): Result<Room> {
        if (room.gameState !== GAME_STATE.WORD_SELECTION) {
            return {
                success: false,
                error: GAME_ERRORS.INVALID_GAME_STATE,
            };
        }

        if (room.currentDrawerId !== playerId) {
            return {
                success: false,
                error: GAME_ERRORS.NOT_DRAWER,
            };
        }

        if (!room.wordOptions.includes(word)) {
            return {
                success: false,
                error: GAME_ERRORS.INVALID_WORD,
            };
        }

        room.currentWord = word;
        room.usedWords.add(word);
        room.wordOptions = [];
        room.gameState = GAME_STATE.DRAWING;
        this.startPhaseTimer(room, room.settings.turnDuration);
        this.scheduleHints(room);

        return {
            success: true,
            data: room,
        };
    }

    /**
     * Awards points to a correct guesser and to the drawer, and records them
     * as this turn's gains (shown on the turn-end scoreboard). Call once per
     * correct guess.
     */
    awardCorrectGuess(room: Room, guesserId: string): void {
        const guesser = room.players.get(guesserId);

        if (guesser) {
            this.addPoints(room, guesser.id, this.calculateGuessPoints(room));
        }

        const drawer = room.currentDrawerId
            ? room.players.get(room.currentDrawerId)
            : undefined;

        if (drawer) {
            this.addPoints(room, drawer.id, GAME_CONFIG.DRAWER_POINTS_PER_GUESS);
        }
    }

    private addPoints(room: Room, playerId: string, points: number): void {
        const player = room.players.get(playerId);

        if (!player) {
            return;
        }

        player.score += points;
        room.turnScores.set(playerId, (room.turnScores.get(playerId) ?? 0) + points);
    }

    /**
     * Spreads the turn's hints evenly across the drawing time — e.g. 2 hints
     * in an 80s turn land at ~27s and ~53s. Never reveals more than half the
     * letters, so a hint can't give the whole word away.
     */
    private scheduleHints(room: Room): void {
        const word = room.currentWord;

        if (!word || !room.phaseEndsAt) {
            room.hintSchedule = [];
            return;
        }

        const letterCount = [...word].filter((char) => GUESSABLE.test(char)).length;
        const hintCount = Math.min(
            room.settings.hintCount,
            Math.floor(letterCount / 2)
        );
        const durationMs = room.settings.turnDuration * 1000;
        const startedAt = room.phaseEndsAt - durationMs;

        room.hintSchedule = Array.from(
            { length: hintCount },
            (_, i) => startedAt + (durationMs * (i + 1)) / (hintCount + 1)
        );
    }

    /** Reveals one random still-hidden letter of the current word. */
    private revealNextHint(room: Room): Result<Room> {
        room.hintSchedule.shift();

        const hidden = [...(room.currentWord ?? "")]
            .map((char, index) => ({ char, index }))
            .filter(({ char, index }) => GUESSABLE.test(char) && !room.revealedIndices.has(index));

        if (hidden.length > 0) {
            const pick = hidden[Math.floor(Math.random() * hidden.length)];
            room.revealedIndices.add(pick.index);
        }

        return {
            success: true,
            data: room,
        };
    }

    /** When the room's single timer should next fire: the next hint or the phase end. */
    getNextTimerAt(room: Room): number | null {
        const nextHint =
            room.gameState === GAME_STATE.DRAWING ? room.hintSchedule[0] : undefined;

        if (nextHint !== undefined && room.phaseEndsAt !== null && nextHint < room.phaseEndsAt) {
            return nextHint;
        }

        return room.phaseEndsAt;
    }

    /** Timer fired: reveal a due hint, or advance the phase. */
    handleTimer(room: Room, now: number = Date.now()): Result<Room> {
        const nextHint = room.hintSchedule[0];

        if (
            room.gameState === GAME_STATE.DRAWING &&
            nextHint !== undefined &&
            nextHint <= now + TIMER_TOLERANCE_MS &&
            (room.phaseEndsAt === null || nextHint < room.phaseEndsAt)
        ) {
            return this.revealNextHint(room);
        }

        return this.handlePhaseTimeout(room);
    }

    /**
     * True once every connected player other than the drawer has guessed.
     * Players inside their reconnect grace period don't hold the turn open.
     */
    haveAllGuessed(room: Room): boolean {
        const guessers = [...room.players.values()].filter(
            (player) => player.id !== room.currentDrawerId && player.isConnected
        );

        return (
            guessers.length > 0 &&
            guessers.every((player) => room.guessedPlayerIds.has(player.id))
        );
    }

    /**
     * A player dropped but still holds their seat. The only phase change
     * this can cause is ending the turn if everyone still here has guessed.
     */
    handlePlayerDisconnected(room: Room): { phaseChanged: boolean } {
        if (
            room.gameState === GAME_STATE.DRAWING &&
            room.guessedPlayerIds.size > 0 &&
            this.haveAllGuessed(room)
        ) {
            this.endTurn(room);
            return { phaseChanged: true };
        }

        return { phaseChanged: false };
    }

    /** Earlier guesses (more remaining time) score closer to MAX_GUESS_POINTS. */
    private calculateGuessPoints(room: Room): number {
        const { MIN_GUESS_POINTS, MAX_GUESS_POINTS } = GAME_CONFIG;

        if (!room.phaseEndsAt) {
            return MIN_GUESS_POINTS;
        }

        const totalMs = room.settings.turnDuration * 1000;
        const remainingMs = room.phaseEndsAt - Date.now();
        const remainingFraction =
            totalMs > 0 ? Math.min(1, Math.max(0, remainingMs / totalMs)) : 0;

        return Math.round(
            MIN_GUESS_POINTS +
                (MAX_GUESS_POINTS - MIN_GUESS_POINTS) * remainingFraction
        );
    }

    handleWordSelectionTimeout(room: Room): Result<Room> {
        if (room.gameState !== GAME_STATE.WORD_SELECTION) {
            return {
                success: false,
                error: GAME_ERRORS.INVALID_GAME_STATE,
            };
        }

        if (room.wordOptions.length === 0 || !room.currentDrawerId) {
            return {
                success: false,
                error: GAME_ERRORS.NO_WORD_OPTIONS,
            };
        }

        const autoSelectedWord =
            room.wordOptions[
                Math.floor(Math.random() * room.wordOptions.length)
            ];

        return this.selectWord(room, room.currentDrawerId, autoSelectedWord);
    }

    handlePhaseTimeout(room: Room): Result<Room> {
        switch (room.gameState) {
            case GAME_STATE.WORD_SELECTION:
                return this.handleWordSelectionTimeout(room);
            case GAME_STATE.DRAWING:
                return this.endTurn(room);
            case GAME_STATE.TURN_END:
                return this.advanceTurn(room);
            case GAME_STATE.GAME_OVER:
                return this.returnToLobby(room);
            default:
                return {
                    success: false,
                    error: GAME_ERRORS.INVALID_GAME_STATE,
                };
        }
    }

    endTurn(room: Room): Result<Room> {
        if (room.gameState !== GAME_STATE.DRAWING) {
            return {
                success: false,
                error: GAME_ERRORS.INVALID_GAME_STATE,
            };
        }

        // On the final turn of the game there is no next turn to show a
        // scoreboard before — go straight to GAME_OVER instead.
        if (this.isLastTurn(room)) {
            return this.endGame(room);
        }

        room.gameState = GAME_STATE.TURN_END;
        room.wordOptions = [];
        this.startPhaseTimer(room, GAME_CONFIG.TURN_END_DELAY);

        return {
            success: true,
            data: room,
        };
    }

    /** True once the current drawer is the last in the current (also last) round. */
    private isLastTurn(room: Room): boolean {
        const isLastDrawerInRound =
            room.currentDrawerIndex + 1 >= room.drawerOrder.length;
        const isLastRound = room.currentRound >= room.settings.maxRounds;

        return isLastDrawerInRound && isLastRound;
    }

    advanceTurn(room: Room): Result<Room> {
        if (room.gameState !== GAME_STATE.TURN_END) {
            return {
                success: false,
                error: GAME_ERRORS.INVALID_GAME_STATE,
            };
        }

        return this.moveToNextTurn(room);
    }

    /** Next drawer in this round, or the first drawer of the next round. */
    private moveToNextTurn(room: Room): Result<Room> {
        const nextDrawerIndex = room.currentDrawerIndex + 1;

        if (nextDrawerIndex >= room.drawerOrder.length) {
            return this.nextRound(room);
        }

        room.currentDrawerIndex = nextDrawerIndex;

        return this.startTurn(room);
    }

    private nextRound(room: Room): Result<Room> {
        const nextRoundNumber = room.currentRound + 1;

        if (nextRoundNumber > room.settings.maxRounds) {
            return this.endGame(room);
        }

        room.currentRound = nextRoundNumber;
        room.currentDrawerIndex = 0;

        return this.startTurn(room);
    }

    endGame(room: Room): Result<Room> {
        room.gameState = GAME_STATE.GAME_OVER;
        room.currentDrawerId = undefined;
        // Keep currentWord so the final scoreboard can reveal the last word.
        room.wordOptions = [];
        this.syncDrawerFlags(room);
        this.startPhaseTimer(room, GAME_CONFIG.GAME_OVER_DELAY);

        return {
            success: true,
            data: room,
        };
    }

    /**
     * GAME_OVER → LOBBY. Scores are kept so the lobby still shows the last
     * game's results; they reset when the next game starts.
     */
    returnToLobby(room: Room): Result<Room> {
        if (room.gameState !== GAME_STATE.GAME_OVER) {
            return {
                success: false,
                error: GAME_ERRORS.INVALID_GAME_STATE,
            };
        }

        Object.assign(room, createInitialGameFields());
        this.canvasManager.resetForNewTurn(room.roomCode);

        for (const player of room.players.values()) {
            player.isReady = false;
            player.isDrawer = false;
        }

        return {
            success: true,
            data: room,
        };
    }

    /** Host-only shortcut to skip the remaining GAME_OVER delay. */
    requestReturnToLobby(room: Room, playerId: string): Result<Room> {
        if (room.hostId !== playerId) {
            return {
                success: false,
                error: ROOM_ERRORS.NOT_HOST,
            };
        }

        return this.returnToLobby(room);
    }

    /**
     * Repairs game state after a player has already been removed from
     * `room.players`. Returns `phaseChanged: true` when the room moved to a
     * new phase, so the caller knows to reschedule the phase timer — and
     * leaves the running timer alone otherwise.
     */
    handlePlayerLeft(room: Room, playerId: string): { phaseChanged: boolean } {
        const wasDrawer = room.currentDrawerId === playerId;

        room.guessedPlayerIds.delete(playerId);
        this.removeFromDrawerOrder(room, playerId);

        if (!isGameInProgress(room.gameState)) {
            return { phaseChanged: false };
        }

        if (room.players.size < GAME_CONFIG.MIN_PLAYERS) {
            this.endGame(room);
            return { phaseChanged: true };
        }

        if (wasDrawer && room.gameState === GAME_STATE.DRAWING) {
            // Reveal the word and move on, exactly like a normal turn end.
            this.endTurn(room);
            return { phaseChanged: true };
        }

        if (wasDrawer && room.gameState === GAME_STATE.WORD_SELECTION) {
            // No word was chosen, so there's nothing to reveal — skip ahead.
            this.moveToNextTurn(room);
            return { phaseChanged: true };
        }

        if (room.gameState === GAME_STATE.DRAWING && this.haveAllGuessed(room)) {
            // The leaver was the last one who hadn't guessed yet.
            this.endTurn(room);
            return { phaseChanged: true };
        }

        return { phaseChanged: false };
    }

    /**
     * Removes a player from the rotation while keeping `currentDrawerIndex`
     * pointing at "the turn that's in progress". If the removed entry is at
     * or before the index, everything after it shifts left by one, so the
     * index shifts too — `moveToNextTurn`'s +1 then lands on the right player.
     */
    private removeFromDrawerOrder(room: Room, playerId: string): void {
        const index = room.drawerOrder.indexOf(playerId);

        if (index === -1) {
            return;
        }

        room.drawerOrder.splice(index, 1);

        if (index <= room.currentDrawerIndex) {
            room.currentDrawerIndex -= 1;
        }
    }

    private startPhaseTimer(room: Room, durationSeconds: number): void {
        room.remainingTime = durationSeconds;
        room.phaseDuration = durationSeconds;
        room.phaseEndsAt = Date.now() + durationSeconds * 1000;
    }

    private syncDrawerFlags(room: Room): void {
        for (const player of room.players.values()) {
            player.isDrawer = player.id === room.currentDrawerId;
        }
    }
}
