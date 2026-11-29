import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { ProfanityFilter } from "../services/ProfanityFilter";
import { isCloseGuess, isCorrectGuess } from "../utils/guessMatching";
import { WORDS } from "../../shared/words";
import { createTestGame, startAndDraw } from "./helpers";

describe("guess matching", () => {
    test("ignores case, spacing, accents and punctuation", () => {
        assert.ok(isCorrectGuess("  hot DOG ", "Hotdog"));
        assert.ok(isCorrectGuess("polarbear", "Polar Bear"));
        assert.ok(isCorrectGuess("yoyo", "Yo-Yo"));
        assert.ok(isCorrectGuess("café", "Cafe"));
        assert.ok(!isCorrectGuess("pizzas", "Pizza"));
        assert.ok(!isCorrectGuess("!!!", "Pizza"));
    });

    test("close = one typo (two for 8+ letters), never for short words", () => {
        assert.ok(isCloseGuess("pizzza", "Pizza"));
        assert.ok(isCloseGuess("kangaruu", "Kangaroo"));
        assert.ok(!isCloseGuess("pozzo", "Pizza"));
        assert.ok(!isCloseGuess("bat", "Cat"));
        assert.ok(!isCloseGuess("pizza", "Pizza"));
        assert.ok(!isCloseGuess("x".repeat(200), "Pizza"));
    });
});

describe("profanity filter", () => {
    const filter = new ProfanityFilter();

    test("no built-in word is flagged", () => {
        const flagged = WORDS.filter((w) => filter.containsProfanity(w) || filter.mask(w) !== w);
        assert.deepEqual(flagged, []);
    });

    test("sees through disguises in usernames", () => {
        for (const name of ["fuck", "FuCk", "f.u.c.k", "s h i t", "$h1t", "fuuuuck", "xXfuckXx", "a$$"]) {
            assert.ok(filter.containsProfanity(name), name);
        }
    });

    test("leaves innocent names alone (Scunthorpe problem)", () => {
        for (const name of ["Mish Itoh", "Classy", "Peacock", "Hancock", "Dickens", "Assassin", "Analyst"]) {
            assert.ok(!filter.containsProfanity(name), name);
        }
    });

    test("masks whole words in chat", () => {
        assert.equal(filter.mask("you are an ass lol"), "you are an *** lol");
        assert.equal(filter.mask("what the $h1t"), "what the ****");
        assert.equal(filter.mask("nice grass in the class"), "nice grass in the class");
    });
});

describe("ChatManager — who sees what", () => {
    const setup = () => {
        const game = createTestGame(["Ana", "Ben", "Cy"]); // Ana draws
        const word = startAndDraw(game);
        const send = (id: string, text: string) =>
            game.chatManager.sendMessage(game.room, id, text).data!;
        return { ...game, word, send };
    };

    test("a correct guess is never echoed — only announced", () => {
        const { send, ids, word, room } = setup();
        const result = send(ids[1], word.toUpperCase());

        assert.equal(result.correctGuess, true);
        assert.equal(result.deliveries.length, 1);
        assert.equal(result.deliveries[0].message.message, "Ben guessed the word!");
        assert.ok(room.guessedPlayerIds.has(ids[1]));
    });

    test("drawer and players who guessed only talk among themselves", () => {
        const { send, ids, word } = setup();
        send(ids[1], word);

        const fromGuessed = send(ids[1], `it's ${word}`).deliveries[0];
        const fromDrawer = send(ids[0], "nice").deliveries[0];

        for (const delivery of [fromGuessed, fromDrawer]) {
            assert.equal(delivery.message.audience, "GUESSED");
            assert.deepEqual([...delivery.recipientIds!].sort(), [ids[0], ids[1]]);
        }
    });

    test("a near miss is hidden from other guessers, with a private nudge", () => {
        const { send, ids, word } = setup();
        const [guess, nudge] = send(ids[1], word + word.at(-1)).deliveries;

        assert.ok(!guess.recipientIds!.includes(ids[2]));
        assert.equal(nudge.message.type, "CLOSE_GUESS");
        assert.deepEqual(nudge.recipientIds, [ids[1]]);
    });

    test("ordinary wrong guesses go to everyone, profanity masked", () => {
        const { send, ids } = setup();
        const [delivery] = send(ids[2], "is it a $h1t banana").deliveries;

        assert.equal(delivery.recipientIds, undefined);
        assert.equal(delivery.message.message, "is it a **** banana");
    });

    test("history replays only what each player was allowed to see", () => {
        const { chatManager, send, ids, word, room } = setup();
        send(ids[1], word);
        for (const delivery of send(ids[1], "secret insider chat").deliveries) {
            chatManager.record(room.roomCode, delivery);
        }

        const texts = (id: string) => chatManager.getHistory(room.roomCode, id).map((m) => m.message);
        assert.ok(texts(ids[0]).includes("secret insider chat"));
        assert.ok(!texts(ids[2]).includes("secret insider chat"));
    });
});
