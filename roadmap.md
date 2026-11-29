# ROADMAP

Derived from the current code. See `CLAUDE.md` for the architecture behind each item.

# Completed

**Backend hardening pass (2026-11):**

- **Validation & security**: every socket event goes through `server/socket/guard.ts`, which rate-limits per connection, then parses and validates the payload, then runs the handler with errors caught. Malformed payloads can't crash the server. CORS and WebSocket origins are limited to `CLIENT_ORIGIN`, payloads are capped at 16 KB, and room codes are cryptographically random.
- **Usernames**: normalized (invisible characters stripped), 1–20 characters, reserved names blocked, unique per room ignoring case, profanity-filtered.
- **Rooms**: private (code/link only) and public (Quick Join). Quick Join fills the fullest public room or creates one. A player holds one seat at a time. Empty rooms are deleted along with their timer, canvas and chat.
- **State machine**: no freezes when players leave. The drawer leaving ends or skips the turn, falling below 2 players ends the game, and the last un-guessed player leaving ends the turn. Game Over returns to the lobby after 10 seconds (or right away, by the host). A failed phase transition ends the game instead of freezing it.
- **Reconnect**: a stable player ID plus a secret session token, a 30-second grace period (shown as "away"), resume after a refresh with chat history and canvas replay, and the newest tab wins if the same seat is open twice.
- **Chat & guessing**: no word leaks (insider chat, hidden near-misses), private close-guess nudges, guesses that ignore case, accents, spacing and punctuation, and a profanity filter.
- **Gameplay**: host settings (rounds, turn length, word choices, max players, hints, custom words / custom only), letter hints over time, no repeated words within a game, points per turn, and kick.
- **Cleanup**: dead code removed, `server/node_modules` untracked, structured logger, graceful shutdown, a test suite (`npm test`), `.env.example`.

**Earlier:** room system, ready system, chat, time-based scoring, a multiplayer canvas (5 colors, 3 sizes, clear), and a 570+ word bank.

**Frontend redesign (2026-11):** the "Two Ink" risograph design system (`DESIGN.md`), a rebuilt home page with a looping example round, a rebuilt room (lobby with host settings, a sharp canvas with ten colors, brush sizes and an eraser, phase overlays, the turn-end word reveal and game over), friendly error messages, synthesized sound with mute, vote-kick for public rooms, an app icon, a social preview card and a 404 page.

# Remaining

This is a portfolio project, so these are optional:

- Canvas undo and a fill bucket; player avatars.
- Frontend tests; checks on real touch devices and on Safari/Firefox.
- State is in memory on a single server process, so a restart ends every room.
