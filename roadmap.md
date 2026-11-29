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

# Remaining

**Frontend (a full redesign is planned):**

- There's no UI yet for room settings, kick, copy code/share link, or the per-letter `wordHint`.
- The canvas toolbar's pencil/eraser/line/circle/square icons are decorative. There's no undo or fill, the canvas isn't high-DPI, and pointer events aren't throttled.
- Untyped `any` props remain in `Home.tsx` and `quickJoin.tsx`, and `canvas.tsx`/`drawArea.tsx` have lowercase component names, which breaks the React hooks lint rules.
- Placeholder metadata ("Create Next App"), 6.6 MB of PNG assets, and dead buttons (Settings, Share, Join Friends).
- Raw error codes are shown to users; they need friendly messages.

**Backend, by design or out of scope:**

- State is in memory on a single process, so a restart ends every room and there's no horizontal scaling.
- Kick is not a ban: there are no accounts, so a kicked player can rejoin with the code. There's no vote-kick for public rooms.
- Custom words are Latin letters only, and the profanity filter is English-only.
