@AGENTS.md

# Project Overview

Real-time multiplayer drawing-and-guessing game (skribbl.io-style). Each turn one player picks a word and draws it; everyone else guesses in chat, and faster guesses score more. Game state (rooms, turns, timers, canvas strokes, chat routing) is fully server-authoritative and pushed to clients over Socket.IO.

**Status (2026-11):** the backend went through a seven-batch hardening pass (validation and security, room lifecycle, state machine, reconnect, chat and guessing, gameplay features, cleanup). The **frontend is scheduled for a full redesign**. Its current components are the old UI with only the minimal edits needed to keep it working against the new backend, so several new server features have no UI yet (see Known Gaps).

# Tech Stack

- **Frontend**: Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, Framer Motion, lucide-react.
- **Game server**: Node.js + Express 5 + Socket.IO 4, run as its own process with `tsx` (not a Next.js API route).
- **Tests**: Node's built-in runner (`node:test`) through `tsx --test`. No test framework dependency.
- **No database.** All state is in memory in the server process. (A Prisma demo was removed in commit `dacd690`.)

# Folder Structure

```
server/                 Socket.IO game server (separate process, default port 5000)
  index.ts                Express + Socket.IO bootstrap, CORS/origin check, graceful shutdown
  context.ts              Singleton managers (constructor-injected dependencies)
  config/
    env.ts                PORT, CLIENT_ORIGINS, RECONNECT_GRACE_MS, SOCKET_MAX_PAYLOAD_BYTES
    rateLimits.ts         Per-socket token-bucket rules (RATE_LIMITS)
  socket/
    index.ts              Per-connection setup: one RateLimiter, one guarded `on`, register handlers
    guard.ts              createGuardedOn: rate limit → parse payload → resolve playerId → run (try/catch)
    room.socket.ts        create/join/quick-join, resume-session, get-room, ready, settings, kick, leave, disconnect
    game.socket.ts        start-game, select-word, return-to-lobby
    chat.socket.ts        send-message (guess evaluation, routed delivery)
    canvas.socket.ts      start/draw/end-stroke, clear-canvas, get-canvas (snapshot)
  managers/
    RoomManager.ts        Room lifecycle, quick-join matching, ready, settings, kick checks
    GameManager.ts        Turn/round state machine, scoring, hints, player-left/disconnect repair
    SessionManager.ts     Player ids, secret session tokens, seat↔socket binding, grace-period timers
    chatManager.ts        Message → deliveries (who sees what), close guesses, per-room history
    CanvasManager.ts      Per-turn stroke buffer (capped), drawer-only validation, snapshots
    TimerManager.ts       One setTimeout per room (state-agnostic)
  services/
    WordService.ts        WordProvider: random words with exclude/custom-word options
    ProfanityFilter.ts    Username check + chat masking (leetspeak-aware, Scunthorpe-safe)
  validation/payloads.ts  A parser for every incoming event payload
  utils/
    broadcastRoom.ts      emitRoomState (per-viewer), schedulePhaseTimer (the room timer loop)
    broadcastChat.ts      deliverChat (whole room or listed recipients) + announce
    roomMembership.ts     bindSocketToSeat, removePlayer (single exit path), handleSocketDisconnect
    serializeRoom.ts      Room → PublicRoom per viewer (word masking, host-only fields)
    guessMatching.ts      normalizeGuess / isCorrectGuess / isCloseGuess
    gameDefaults.ts       createInitialGameFields / resetTurnFields
    rateLimiter.ts, logger.ts, createPlayer.ts, generateRoomCode.ts
  types/                  Server-only types (Room, Player, payload types)
  tests/                  Unit tests per module + socket.test.ts (end-to-end, in-process server)

shared/                 Imported by BOTH client and server (keep framework-agnostic)
  event.ts                EVENTS — every socket event name
  error.ts                REQUEST/ROOM/USERNAME/GAME/SETTINGS/CHAT error codes
  game.ts                 GAME_CONFIG — fixed durations, scoring points, grace period
  settings.ts             RoomSettings, SETTINGS_LIMITS, DEFAULT_ROOM_SETTINGS
  gameState.ts            GAME_STATE + isGameInProgress
  room.ts                 PublicRoom / PublicPlayer (what clients receive)
  chat.ts                 ChatMessage, CHAT_MESSAGE_TYPE, CHAT_AUDIENCE, CHAT_CONFIG
  canvas.ts               CANVAS_CONFIG, stroke + snapshot types
  validation.ts           validateUsername, normalizeDisplayText, normalizeRoomCode
  result.ts, words.ts     Result<T>; 570+ word bank (WORDS)

src/
  app/page.tsx            Home: owns socket listeners for create/join; saves the session; reads ?room=
  app/room/[roomCode]/page.tsx  Room: resumes the seat on every connect; owns room/messages/playerId state
  components/Home/, components/Room/   Current (pre-redesign) UI
  lib/socket.ts           Client socket (NEXT_PUBLIC_SOCKET_URL, autoConnect off)
  lib/session.ts          save/load/clear the seat in sessionStorage (guarded)
  lib/fonts.ts            next/font families
```

# Architecture

Two processes, no shared runtime: the Next.js app (`npm run dev`, port 3000) and the game server (`npm run server`, port 5000). They talk only over Socket.IO. Express serves just a health route (`GET /` → `{status, rooms}`).

**Request path:** client emits → `guard.ts` (rate limit, then a parser from `validation/payloads.ts`, then the socket's `playerId` if `requirePlayer`) → handler → manager returns `Result<T>` → on success, broadcast; on failure `socket.emit("error", result)`. Canvas events are `silent`: rejections are dropped, not answered, because they're high-frequency. Parsers always build fresh objects, so unknown client fields never reach managers or get relayed.

**Identity and sessions:**
- A player is a stable `playerId` (UUID). It is never `socket.id`, which changes on every reconnect.
- Taking a seat (create/join/quick-join) issues a secret session `token`, sent only to that socket via the `session` event. The client stores it in `sessionStorage`, which is per-tab, so two tabs are two players.
- Every connect on the room page emits `resume-session {roomCode, token}`. A valid token rebinds the new socket to the seat, then replies with `session`, `chat-history` and `room-state`. An invalid one gets `session-invalid`.
- `socket.data.playerId` marks which seat a socket speaks for. `SessionManager` maps the seat back to its current socket.
- Opening the same seat in a second socket detaches the old one, which gets `session-replaced`.

**Leaving vs disconnecting:**
- Disconnect: the player is marked `isConnected: false` ("away") and a removal is scheduled after `RECONNECT_GRACE_MS`. Resuming cancels it.
- Explicit `leave-room`, a kick, or the grace period expiring all go through `removePlayer()` in `roomMembership.ts`. That is the **single exit path**: it detaches the socket, deletes the session, calls `RoomManager.leaveRoom`, repairs game state via `GameManager.handlePlayerLeft`, announces in chat, and frees the timer, canvas and chat history when the room empties.
- The phase timer is only rescheduled when the departure actually changed the phase. Otherwise the running timer is left alone, which is what fixed the old "room freezes when someone disconnects" bug.

**State machine (`GameManager`):**

```
LOBBY → WORD_SELECTION → DRAWING → TURN_END → WORD_SELECTION (next drawer) …
                                  ↘ GAME_OVER (after the last turn) → LOBBY (after 10s, or host's return-to-lobby)
```

- Rounds advance directly; there is no separate round-end state. The last turn skips `TURN_END`.
- `handlePlayerLeft`:
  - The drawer leaving mid-drawing ends the turn.
  - The drawer leaving while choosing skips straight to the next drawer.
  - Fewer than `MIN_PLAYERS` left ends the game.
  - The last un-guessed player leaving ends the turn.
- The drawer order is pruned with index adjustment (`removeFromDrawerOrder`).
- `haveAllGuessed` ignores disconnected players.
- Mid-game joiners (if `allowMidGameJoin`) are appended to the drawer order.
- `returnToLobby` resets game fields but keeps settings and last scores.

**Timer loop:**
- There is one timer per room (`TimerManager`).
- `schedulePhaseTimer` aims it at `gameManager.getNextTimerAt(room)`: the next hint while drawing, otherwise the phase end. On firing it calls `handleTimer` (reveal a hint, or `handlePhaseTimeout`), broadcasts, and reschedules.
- If a transition fails while a game is in progress, the loop ends the game rather than leaving the room without a timer.

**Per-viewer state (`serializeRoom`):**
- `currentWord` is shown in full to the drawer, to players who have already guessed, and during `TURN_END`/`GAME_OVER`. Everyone else gets it masked ("P _ z _ a", with non-breaking spaces between words) with revealed hint letters filled in.
- `wordHint` is the same word as a per-character array.
- `wordOptions` goes only to the drawer, and `settings.customWords` only to the host (others see `customWordCount`).
- Tokens are never included.

**Chat routing (`ChatManager.sendMessage` returns `deliveries`):**
- **Drawer or already-guessed player, mid-turn:** delivered only to the drawer and the players who have guessed (`audience: GUESSED`).
- **Correct guess:** consumed and replaced by the system message "X guessed the word!", which goes to everyone.
- **Close guess** (one edit away, two for words of 8+ letters, never for words under 4 letters): shown only to the guesser and insiders, plus a private `CLOSE_GUESS` nudge to the guesser.
- **Anything else:** goes to everyone, with profanity masked.
- `deliverChat` sends to the room or to the recipients' sockets, and records the message with its recipient set. `getHistory(room, viewer)` returns only what that viewer received.

**Hints:** `settings.hintCount` letters (capped at half the word's letters) are spread evenly across the drawing time, e.g. 2 hints in 80 seconds come at about 27s and 53s.

**Scoring:** a guesser gets 50–100 points depending on time left, and the drawer gets 25 per correct guesser. `turnScores` records each turn's gains; it resets every turn and is shown on the turn-end scoreboard.

**Canvas:**
- The drawer draws locally, then emits. Strokes are relayed with `socket.to(room)` (everyone except the sender); a clear uses `io.to(room)`.
- `CanvasManager` buffers up to 15,000 ops per turn, so memory per room is capped.
- `get-canvas` returns a compact snapshot (whole strokes, coordinates rounded to 0.1). The client canvas requests it after mounting its listeners, so late joiners and reconnecting players see the drawing.

# Backend Conventions

- Managers return `Result<T> = { success, data?, error? }` and never throw for expected failures. They never import socket.io; all emitting happens in `socket/` and `utils/broadcast*`.
- Every new event goes through `on(EVENT, { parse, rateLimit, requirePlayer?, silent? }, handler)`, with a parser added in `validation/payloads.ts` and an event name in `shared/event.ts`. Never use `socket.on` for client events (the only exception is the built-in `disconnect`).
- Handlers act as the `playerId` the guard provides, never `socket.id`.
- Any way of removing a player must call `removePlayer()`; don't call `RoomManager.leaveRoom` directly from a handler.
- Chat goes through `deliverChat`/`announce` so history stays consistent with what was delivered.
- Error codes, events and config are `as const` maps in `shared/`, with SCREAMING_SNAKE_CASE keys and values (event values are kebab-case).
- Internal types use `Map`/`Set`; `serializeRoom` converts them to arrays/records for clients (`Public*` types).
- Logging: `createLogger(scope)` from `utils/logger.ts`, not `console.*`. Never log tokens or chat content.
- Files under `server/` and `shared/` use relative imports; `@/*` maps to `src/*` for the frontend only.

# Environment Variables

See `.env.example`. Server: `PORT` (5000), `CLIENT_ORIGIN` (comma-separated; defaults to `https://doodly-io.vercel.app` + `http://localhost:3000`, and setting it replaces the defaults), `RECONNECT_GRACE_SECONDS` (30), `LOG_LEVEL`. Frontend: `NEXT_PUBLIC_SOCKET_URL` (`http://localhost:5000`). `NODE_ENV` is also read by the logger and the config warning.

# Testing

`npm test` runs `server/tests/**/*.test.ts`: GameManager (flow, scoring, leaving, hints), RoomManager (rooms, quick join, ready, settings, kick), chat (matching, profanity, routing, history), validation (parsers, rate limiter), and `socket.test.ts` (a real in-process server with real clients: payload rejection, a full turn with per-viewer state and chat leak checks, refresh/resume with canvas and history replay, grace expiry). `helpers.ts` provides `createTestGame()` with a deterministic word provider. Also run `npm run typecheck`, plus `npx eslint server shared` for server changes.

# Known Gaps

**Frontend (to be addressed by the redesign):**
- No UI yet for: room settings, kick, copy code/share link, `wordHint` rendering, `isPrivate`/public indicators.
- Canvas toolbar tools (pencil/eraser/line/circle/square) are decorative. There's no undo, fill or high-DPI rendering, and pointer events aren't throttled.
- `canvas.tsx` and `drawArea.tsx` export lowercase component names, which breaks `react-hooks` lint. `Home.tsx` and `quickJoin.tsx` still have `any` props.
- Raw error codes (e.g. `USERNAME_TAKEN`) are shown directly in toasts.
- Placeholder page metadata, about 6.6 MB of PNGs in `public/`, and dead buttons (Settings, Share, Join Friends). `TipCard` is only referenced in commented-out code, and the `@fontsource/ibm-plex-sans` dependency is unused.

**Backend, by design:**
- State is in memory on a single process, so a restart (including `tsx watch` reloads during development) ends every room. Running multiple instances isn't supported.
- Kick is not a ban (no accounts), and there is no vote-kick.
- Custom words are Latin-alphabet only, and the profanity filter is English-only.
- A few strong profanity roots are matched inside words for usernames, so a rare real word containing one is rejected as a name.

# Important Context

- `doc/Works.md` is the human developer's own journal and may be out of date. Treat the current code as the source of truth.
- `server/node_modules` was committed by accident in the past; it's now untracked and covered by `.gitignore`.
- Live-test the server locally with `PORT=5055 RECONNECT_GRACE_SECONDS=2 npm run start:server` (a short grace period makes disconnect scenarios fast to test).
