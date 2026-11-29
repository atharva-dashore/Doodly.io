import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { RateLimiter } from "../utils/rateLimiter";
import {
    parseCreateRoomPayload,
    parseJoinRoomPayload,
    parseSendMessagePayload,
    parseStartStrokePayload,
    parseUpdateSettingsPayload,
} from "../validation/payloads";

describe("payload parsers", () => {
    test("reject non-object payloads instead of throwing", () => {
        for (const junk of [undefined, null, 42, "x", [], () => 1]) {
            assert.equal(parseJoinRoomPayload(junk).error, "INVALID_PAYLOAD");
        }
    });

    test("usernames are normalized and checked", () => {
        assert.equal(parseCreateRoomPayload({ username: "  Ana​  " }).data?.username, "Ana");
        assert.equal(parseCreateRoomPayload({ username: "   " }).error, "USERNAME_REQUIRED");
        assert.equal(parseCreateRoomPayload({ username: "x".repeat(21) }).error, "USERNAME_TOO_LONG");
        assert.equal(parseCreateRoomPayload({ username: "System" }).error, "USERNAME_RESERVED");
        assert.equal(parseCreateRoomPayload({ username: "f.u.c.k" }).error, "USERNAME_INAPPROPRIATE");
    });

    test("room codes are upper-cased and format-checked", () => {
        assert.equal(parseJoinRoomPayload({ roomCode: "ab12cd", username: "Ana" }).data?.roomCode, "AB12CD");
        assert.equal(parseJoinRoomPayload({ roomCode: "!!", username: "Ana" }).error, "INVALID_ROOM_CODE");
    });

    test("room options must be real booleans when present", () => {
        assert.equal(parseCreateRoomPayload({ username: "Ana" }).data?.isPrivate, true);
        assert.equal(parseCreateRoomPayload({ username: "Ana", isPrivate: "yes" }).error, "INVALID_PAYLOAD");
    });

    test("strokes: only known fields survive, coordinates clamp, bad style rejected", () => {
        const ok = parseStartStrokePayload({
            roomCode: "AB12CD",
            x: 9999,
            y: -5,
            color: "#ff0000",
            size: 8,
            evil: 1,
        });
        assert.deepEqual(ok.data, { roomCode: "AB12CD", x: 800, y: 0, color: "#ff0000", size: 8 });

        assert.equal(
            parseStartStrokePayload({ roomCode: "AB12CD", x: 1, y: 1, color: "red", size: 8 }).success,
            false
        );
        assert.equal(
            parseStartStrokePayload({ roomCode: "AB12CD", x: 1, y: 1, color: "#000000", size: 999 }).success,
            false
        );
        assert.equal(
            parseStartStrokePayload({ roomCode: "AB12CD", x: NaN, y: 1, color: "#000000", size: 4 }).success,
            false
        );
    });

    test("chat text is normalized; non-strings rejected", () => {
        assert.equal(
            parseSendMessagePayload({ roomCode: "AB12CD", message: "hi‮  there" }).data?.message,
            "hi there"
        );
        assert.equal(
            parseSendMessagePayload({ roomCode: "AB12CD", message: { x: 1 } }).error,
            "INVALID_PAYLOAD"
        );
    });

    test("settings: ranges and types checked, custom words cleaned", () => {
        const parse = (settings: unknown) => parseUpdateSettingsPayload({ roomCode: "AB12CD", settings });

        assert.equal(parse({ turnDuration: 10 }).error, "INVALID_SETTING");
        assert.equal(parse({ maxRounds: 2.5 }).error, "INVALID_SETTING");
        assert.equal(parse({ hintCount: "3" }).error, "INVALID_SETTING");
        assert.deepEqual(parse({ maxRounds: 4 }).data?.settings, { maxRounds: 4 });
        assert.deepEqual(
            parse({ customWords: ["Moon", "moon", "x", "fuck", "<b>", " Dragon-Fly "] }).data?.settings
                .customWords,
            ["Moon", "Dragon-Fly"]
        );
    });
});

describe("RateLimiter", () => {
    const rule = { capacity: 3, refillPerSecond: 1 };

    test("allows a burst, then limits, then refills over time", () => {
        const limiter = new RateLimiter();
        const at = (ms: number) => limiter.consume("chat", rule, ms).allowed;

        assert.deepEqual([at(0), at(0), at(0), at(0)], [true, true, true, false]);
        assert.equal(at(1000), true);
        assert.equal(at(1000), false);
    });

    test("notifies only once per streak of rejections", () => {
        const limiter = new RateLimiter();
        for (let i = 0; i < 3; i++) limiter.consume("chat", rule, 0);

        const notifications = [1, 2, 3].map(() => limiter.consume("chat", rule, 0).shouldNotify);
        assert.deepEqual(notifications, [true, false, false]);
    });
});
