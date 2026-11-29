import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { GAME_STATE } from "../../shared/gameState";
import { createTestGame, pickWord, startAndDraw } from "./helpers";

describe("GameManager — game flow", () => {
    test("needs at least two players", () => {
        const { room, gameManager } = createTestGame(["Ana"]);
        assert.equal(gameManager.startGame(room).success, false);
    });

    test("start → first player chooses from the configured number of words", () => {
        const { room, gameManager, ids } = createTestGame(["Ana", "Ben"], { wordOptionCount: 4 });
        gameManager.startGame(room);

        assert.equal(room.gameState, GAME_STATE.WORD_SELECTION);
        assert.equal(room.currentDrawerId, ids[0]);
        assert.equal(room.wordOptions.length, 4);
        assert.equal(room.phaseDuration, room.wordSelectionDuration);
    });

    test("only the drawer can pick, and only an offered word", () => {
        const { room, gameManager, ids } = createTestGame(["Ana", "Ben"]);
        gameManager.startGame(room);

        assert.equal(gameManager.selectWord(room, ids[1], room.wordOptions[0]).error, "NOT_DRAWER");
        assert.equal(gameManager.selectWord(room, ids[0], "Not Offered").error, "INVALID_WORD");

        const word = room.wordOptions[0];
        assert.equal(gameManager.selectWord(room, ids[0], word).success, true);
        assert.equal(room.gameState, GAME_STATE.DRAWING);
        assert.equal(room.phaseDuration, room.settings.turnDuration);
        assert.ok(room.usedWords.has(word));
    });

    test("a 2-player, 2-round game has 4 turns; the last skips the scoreboard", () => {
        const game = createTestGame(["Ana", "Ben"], { maxRounds: 2 });
        const { room, gameManager } = game;
        const ends: string[] = [];

        gameManager.startGame(room);
        for (let turn = 1; turn <= 4; turn++) {
            assert.equal(room.currentTurn, turn);
            pickWord(game);
            gameManager.endTurn(room);
            ends.push(room.gameState);
            if (room.gameState === GAME_STATE.TURN_END) gameManager.advanceTurn(room);
        }

        assert.deepEqual(ends, ["TURN_END", "TURN_END", "TURN_END", "GAME_OVER"]);
        assert.equal(room.currentRound, 2);
    });

    test("a drawn word is never offered again in the same game", () => {
        const game = createTestGame(["Ana", "Ben"]);
        const first = startAndDraw(game);
        game.gameManager.endTurn(game.room);
        game.gameManager.advanceTurn(game.room);

        assert.ok(!game.room.wordOptions.includes(first));
    });

    test("game over returns to a reusable lobby, keeping settings and scores", () => {
        const game = createTestGame(["Ana", "Ben"], { maxRounds: 1, turnDuration: 45 });
        const { room, gameManager, ids } = game;
        startAndDraw(game);
        gameManager.awardCorrectGuess(room, ids[1]);
        gameManager.endGame(room);

        assert.equal(gameManager.returnToLobby(room).success, true);
        assert.equal(room.gameState, GAME_STATE.LOBBY);
        assert.equal(room.isGameStarted, false);
        assert.equal(room.phaseEndsAt, null);
        assert.equal(room.settings.turnDuration, 45);
        assert.ok(room.players.get(ids[1])!.score > 0);
        assert.ok([...room.players.values()].every((p) => !p.isReady));
    });

    test("only the host can skip the game-over wait", () => {
        const game = createTestGame(["Ana", "Ben"]);
        startAndDraw(game);
        game.gameManager.endGame(game.room);

        assert.equal(game.gameManager.requestReturnToLobby(game.room, game.ids[1]).error, "NOT_HOST");
        assert.equal(game.gameManager.requestReturnToLobby(game.room, game.ids[0]).success, true);
    });
});

describe("GameManager — scoring", () => {
    test("faster guesses score more; drawer earns per guess; turn scores add up", () => {
        const game = createTestGame(["Ana", "Ben", "Cy"]);
        const { room, gameManager, ids } = game;
        startAndDraw(game);

        // Ben guesses instantly, Cy at the last moment.
        gameManager.awardCorrectGuess(room, ids[1]);
        room.phaseEndsAt = Date.now();
        gameManager.awardCorrectGuess(room, ids[2]);

        const ben = room.turnScores.get(ids[1])!;
        const cy = room.turnScores.get(ids[2])!;
        assert.ok(ben > cy, `${ben} should beat ${cy}`);
        assert.equal(cy, 50);
        assert.equal(room.turnScores.get(ids[0]), 50); // 2 guesses × 25
        assert.equal(room.players.get(ids[1])!.score, ben);
    });

    test("turn scores reset at the start of each turn", () => {
        const game = createTestGame(["Ana", "Ben"]);
        startAndDraw(game);
        game.gameManager.awardCorrectGuess(game.room, game.ids[1]);
        game.gameManager.endTurn(game.room);
        game.gameManager.advanceTurn(game.room);

        assert.equal(game.room.turnScores.size, 0);
    });

    test("disconnected guessers don't hold the turn open", () => {
        const game = createTestGame(["Ana", "Ben", "Cy"]);
        const { room, gameManager, ids } = game;
        startAndDraw(game);

        room.guessedPlayerIds.add(ids[1]);
        assert.equal(gameManager.haveAllGuessed(room), false);

        room.players.get(ids[2])!.isConnected = false;
        assert.equal(gameManager.haveAllGuessed(room), true);
        assert.equal(gameManager.handlePlayerDisconnected(room).phaseChanged, true);
        assert.equal(room.gameState, GAME_STATE.TURN_END);
    });
});

describe("GameManager — players leaving", () => {
    const leave = (game: ReturnType<typeof createTestGame>, id: string) => {
        game.roomManager.leaveRoom(game.room.roomCode, id);
        return game.gameManager.handlePlayerLeft(game.room, id);
    };

    test("drawer leaving mid-drawing ends the turn", () => {
        const game = createTestGame(["Ana", "Ben", "Cy"]);
        startAndDraw(game);

        assert.equal(leave(game, game.ids[0]).phaseChanged, true);
        assert.equal(game.room.gameState, GAME_STATE.TURN_END);
    });

    test("drawer leaving while choosing skips straight to the next drawer", () => {
        const game = createTestGame(["Ana", "Ben", "Cy"]);
        game.gameManager.startGame(game.room);

        assert.equal(leave(game, game.ids[0]).phaseChanged, true);
        assert.equal(game.room.gameState, GAME_STATE.WORD_SELECTION);
        assert.equal(game.room.currentDrawerId, game.ids[1]);
    });

    test("dropping below two players ends the game", () => {
        const game = createTestGame(["Ana", "Ben"]);
        startAndDraw(game);

        leave(game, game.ids[1]);
        assert.equal(game.room.gameState, GAME_STATE.GAME_OVER);
    });

    test("the last player still guessing leaving ends the turn", () => {
        const game = createTestGame(["Ana", "Ben", "Cy"]);
        startAndDraw(game);
        game.room.guessedPlayerIds.add(game.ids[1]);

        assert.equal(leave(game, game.ids[2]).phaseChanged, true);
        assert.equal(game.room.gameState, GAME_STATE.TURN_END);
    });

    test("a guesser leaving otherwise changes nothing", () => {
        const game = createTestGame(["Ana", "Ben", "Cy"]);
        startAndDraw(game);

        assert.equal(leave(game, game.ids[2]).phaseChanged, false);
        assert.equal(game.room.gameState, GAME_STATE.DRAWING);
    });

    test("the rotation stays correct when an earlier drawer leaves", () => {
        const game = createTestGame(["Ana", "Ben", "Cy", "Dee"]);
        const { room, gameManager, ids } = game;
        gameManager.startGame(room);
        pickWord(game);
        gameManager.endTurn(room);
        gameManager.advanceTurn(room); // Ben is choosing

        leave(game, ids[0]); // Ana (already drew) leaves
        assert.equal(room.currentDrawerId, ids[1]);

        pickWord(game);
        gameManager.endTurn(room);
        gameManager.advanceTurn(room);
        assert.equal(room.currentDrawerId, ids[2], "Cy is next, nobody skipped");
    });
});

describe("GameManager — hints", () => {
    test("hints are spread evenly and capped at half the letters", () => {
        const game = createTestGame(["Ana", "Ben"], { hintCount: 5, turnDuration: 60 });
        startAndDraw(game); // "Apple": 5 letters → at most 2 hints
        const { room } = game;

        assert.equal(room.hintSchedule.length, 2);
        const start = room.phaseEndsAt! - 60_000;
        assert.deepEqual(
            room.hintSchedule.map((t) => Math.round((t - start) / 1000)),
            [20, 40]
        );
    });

    test("the timer aims at the next hint, which reveals one real letter", () => {
        const game = createTestGame(["Ana", "Ben"], { hintCount: 2 });
        const word = startAndDraw(game);
        const { room, gameManager } = game;
        const firstHint = room.hintSchedule[0];

        assert.equal(gameManager.getNextTimerAt(room), firstHint);

        gameManager.handleTimer(room, firstHint);
        assert.equal(room.revealedIndices.size, 1);
        assert.equal(room.gameState, GAME_STATE.DRAWING);

        const [index] = room.revealedIndices;
        assert.match(word[index], /[A-Za-z]/);
    });

    test("with hints done, the timer advances the phase", () => {
        const game = createTestGame(["Ana", "Ben"], { hintCount: 0 });
        startAndDraw(game);

        assert.equal(game.gameManager.getNextTimerAt(game.room), game.room.phaseEndsAt);
        game.gameManager.handleTimer(game.room);
        assert.equal(game.room.gameState, GAME_STATE.TURN_END);
    });
});
