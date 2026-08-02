import { GAME_CONFIG } from "../../shared/game";
import { GAME_STATE } from "../../shared/gameState";
import { GAME_ERRORS } from "../../shared/error";
import { Result } from "../../shared/result";
import { WordProvider } from "../services/WordService";
import { CanvasManager } from "./CanvasManager";
import { Room } from "../types/room";
import { resetTurnFields } from "../utils/gameDefaults";

export class GameManager {
    constructor(
        private readonly wordProvider: WordProvider,
        private readonly canvasManager: CanvasManager
    ) {}

    startGame(room: Room): Result<Room> {
        if (room.players.size < 2) {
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

        const drawerId = room.drawerOrder[room.currentDrawerIndex];

        if (!drawerId || !room.players.has(drawerId)) {
            return {
                success: false,
                error: GAME_ERRORS.INVALID_DRAWER,
            };
        }

        room.currentTurn += 1;
        room.currentDrawerId = drawerId;
        this.syncDrawerFlags(room);

        room.wordOptions = this.wordProvider.getRandomWords(3);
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
        room.wordOptions = [];
        room.gameState = GAME_STATE.DRAWING;
        this.startPhaseTimer(room, room.turnDuration);

        return {
            success: true,
            data: room,
        };
    }

    /** Awards points to a correct guesser and to the drawer. Safe to call once per correct guess. */
    awardCorrectGuess(room: Room, guesserId: string): void {
        const guesser = room.players.get(guesserId);

        if (guesser) {
            guesser.score += this.calculateGuessPoints(room);
        }

        const drawer = room.currentDrawerId
            ? room.players.get(room.currentDrawerId)
            : undefined;

        if (drawer) {
            drawer.score += GAME_CONFIG.DRAWER_POINTS_PER_GUESS;
        }
    }

    /** Earlier guesses (more remaining time) score closer to MAX_GUESS_POINTS. */
    private calculateGuessPoints(room: Room): number {
        const { MIN_GUESS_POINTS, MAX_GUESS_POINTS } = GAME_CONFIG;

        if (!room.phaseEndsAt) {
            return MIN_GUESS_POINTS;
        }

        const totalMs = room.turnDuration * 1000;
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

        if (room.wordOptions.length === 0) {
            return {
                success: false,
                error: GAME_ERRORS.NO_WORD_OPTIONS,
            };
        }

        const autoSelectedWord =
            room.wordOptions[
                Math.floor(Math.random() * room.wordOptions.length)
            ];

        return this.selectWord(room, room.currentDrawerId!, autoSelectedWord);
    }

    handlePhaseTimeout(room: Room): Result<Room> {
        switch (room.gameState) {
            case GAME_STATE.WORD_SELECTION:
                return this.handleWordSelectionTimeout(room);
            case GAME_STATE.DRAWING:
                return this.endTurn(room);
            case GAME_STATE.TURN_END:
                return this.advanceTurn(room);
            case GAME_STATE.ROUND_END:
                return this.startNextRoundTurn(room);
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
        const isLastRound = room.currentRound >= room.maxRounds;

        return isLastDrawerInRound && isLastRound;
    }

    advanceTurn(room: Room): Result<Room> {
        if (room.gameState !== GAME_STATE.TURN_END) {
            return {
                success: false,
                error: GAME_ERRORS.INVALID_GAME_STATE,
            };
        }

        const nextDrawerIndex = room.currentDrawerIndex + 1;

        if (nextDrawerIndex >= room.drawerOrder.length) {
            return this.nextRound(room);
        }

        room.currentDrawerIndex = nextDrawerIndex;

        return this.startTurn(room);
    }

    nextRound(room: Room): Result<Room> {
        const nextRoundNumber = room.currentRound + 1;

        if (nextRoundNumber > room.maxRounds) {
            return this.endGame(room);
        }

        room.currentRound = nextRoundNumber;
        room.currentDrawerIndex = 0;
        room.gameState = GAME_STATE.ROUND_END;

        // ROUND_END is an instantaneous internal transition — no timer, no
        // broadcast. Chain straight into the next turn so clients only ever
        // observe WORD_SELECTION.
        return this.startNextRoundTurn(room);
    }

    startNextRoundTurn(room: Room): Result<Room> {
        if (room.gameState !== GAME_STATE.ROUND_END) {
            return {
                success: false,
                error: GAME_ERRORS.INVALID_GAME_STATE,
            };
        }

        return this.startTurn(room);
    }

    endGame(room: Room): Result<Room> {
        room.gameState = GAME_STATE.GAME_OVER;
        room.currentDrawerId = undefined;
        room.currentWord = undefined;
        room.wordOptions = [];
        room.remainingTime = 0;
        room.phaseEndsAt = null;
        this.syncDrawerFlags(room);

        return {
            success: true,
            data: room,
        };
    }

    private startPhaseTimer(room: Room, durationSeconds: number): void {
        room.remainingTime = durationSeconds;
        room.phaseEndsAt = Date.now() + durationSeconds * 1000;
    }

    private syncDrawerFlags(room: Room): void {
        for (const player of room.players.values()) {
            player.isDrawer = player.id === room.currentDrawerId;
        }
    }
}
