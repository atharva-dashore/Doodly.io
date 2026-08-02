@AGENTS.md

# Project Overview

Real-time multiplayer drawing-and-guessing game (skribbl.io clone). A drawer is chosen each turn, is given word choices, draws the selected word, and other players guess it in chat for points. Game state (rooms, turns, timers, canvas strokes) is fully server-authoritative and pushed to clients over Socket.IO. Chat doubles as the guess-submission channel, drawing is a live multiplayer canvas, and scoring is time-based.

# Tech Stack

- **Frontend**: Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, Framer Motion, lucide-react icons.
- **Realtime server**: Node.js + Express 5 + Socket.IO 4, run standalone via `tsx watch server/index.ts` (not a Next.js API route).
- **Database**: PostgreSQL via Prisma 7 (`@prisma/client` + `@prisma/adapter-pg`). Currently only backs a minimal `User` model used by one demo API route — not yet wired into the game/auth flow.
- **Fonts**: next/font/google (Bungee, Raleway, Jersey_25, Oswald) — see `src/lib/fonts.ts`.

# Folder Structure

```
server/            Socket.IO game server (separate Node process, port 5000)
  index.ts           Express + Socket.IO bootstrap
  context.ts         Singleton instances of RoomManager / CanvasManager / GameManager / TimerManager / ChatManager
  socket/            Socket event handler registration (per domain)
    index.ts           Registers room, game, chat, and canvas handlers per connection
    room.socket.ts      create/join/quick-join/toggle-ready/leave/get-room + disconnect
    game.socket.ts      start-game, select-word
    chat.socket.ts      send-message (also drives guess evaluation + scoring)
    canvas.socket.ts    start-stroke/draw-stroke/end-stroke/clear-canvas
  managers/          Server-authoritative game/room/timer/canvas/chat logic
    RoomManager.ts      Room lifecycle (Map-keyed, in-memory)
    GameManager.ts      Turn/round state machine + scoring math
    TimerManager.ts     Generic per-room setTimeout scheduler (state-agnostic)
    CanvasManager.ts    Per-room in-memory stroke buffer + drawer-only validation
    chatManager.ts      Message validation + guess-correctness + score delegation
  services/          WordService (word bank provider)
  types/             Server-only types (Player, Room, payload shapes, ...)
  utils/             Room/game helper functions (serialization, broadcasting, defaults)

shared/             Code imported by BOTH client and server (framework-agnostic)
  event.ts            Socket.IO event name constants (EVENTS)
  game.ts             GAME_CONFIG (durations, scoring points, max players/rounds)
  gameState.ts        GAME_STATE enum + phase-classification helpers
  room.ts             PublicRoom / PublicPlayer (client-facing, serialized) types
  chat.ts             ChatMessage type + CHAT_MESSAGE_TYPE (CHAT/SYSTEM) + CHAT_CONFIG
  canvas.ts           StrokeStartData / StrokePointData (drawing wire types)
  error.ts            ROOM_ERRORS / GAME_ERRORS / CHAT_ERRORS string constants
  result.ts           Generic Result<T> success/error wrapper
  words.ts            Categorized 500+ word bank, flattened + de-duplicated into WORDS

src/app/            Next.js App Router pages
  page.tsx             Home page (create/join/quick-join room)
  room/[roomCode]/page.tsx   Room page — owns the socket connection & room state
  api/users/route.ts   Demo-only Prisma API route (GET/POST users), unrelated to game flow
  layout.tsx, globals.css

src/components/     React components
  Home/                Landing page UI (Sidebar, ActionCard, QuickJoinCard, TipCard)
  Room/                In-room UI: room.tsx orchestrates the room screen
    components/          Canvas (real drawing surface), Timer, RoundProgress(progressBar)
    UI/                   PlayersPanel, DrawArea (toolbar), ChatArea (functional chat/guess UI),
                          WordSelection (drawer modal), WordSelectionWaiting (guesser view),
                          LobbyBanner, TurnEnd, GameOver, gameStateBanner(stub, unused)
  blueprintBackground/  Shared decorative page background/frame

src/lib/            socket.ts (client Socket.IO instance), prisma.ts (Prisma client), fonts.ts

prisma/             schema.prisma + migrations (Postgres)
src/generated/prisma/  Generated Prisma client (do not hand-edit)
doc/                Human developer's ad-hoc notes (Works.md) — dev journal, not fully authoritative
public/             Static images (decorative UI assets)
```

# Architecture

Two independent processes, no shared runtime:

1. **Next.js app** (`npm run dev`, port 3000) — serves all pages/components. Talks to the game server only via a client-side Socket.IO connection (`src/lib/socket.ts`, hardcoded to `http://localhost:5000`).
2. **Game server** (`npm run server`, port 5000) — Express + Socket.IO. Express itself only serves a health-check root route (`"Server running 🚀"`); all real functionality is socket-based. CORS is locked to `http://localhost:3000`.

Data flow is unidirectional and server-authoritative:
- Client emits an event (e.g. `create-room`, `toggle-ready`, `select-word`, `send-message`, `start-stroke`) from `src/app/**/page.tsx` or from `Canvas`/`ChatArea` (which import the shared `socket` singleton directly for high-frequency drawing events — the two `page.tsx` files remain the primary owners of connection lifecycle and low-frequency state).
- A handler in `server/socket/*.socket.ts` validates via a manager (`RoomManager`/`GameManager`/`ChatManager`/`CanvasManager`) which returns a `Result<T>`.
- On success, `server/utils/broadcastRoom.ts` serializes the internal `Room` (server type, `Map`/`Set`-based) into a `PublicRoom` (shared type, array-based, word-masked) per-recipient via `serializeRoom()`, and emits `room-state` to every socket in that Socket.IO room. Chat messages and canvas strokes are broadcast on their own events (`new-message`, `start-stroke`/`draw-stroke`/`end-stroke`/`clear-canvas`) rather than folded into `room-state`.
- On failure, the emitting socket alone receives an `error` event with the `Result` — **except** canvas events, which are silently dropped for invalid senders (non-drawer or wrong phase) since they fire at high frequency and a rejection there is an expected no-op, not a client mistake.
- The client never computes game state locally beyond a client-side visual countdown tick (`room.tsx` derives `timeLeft` from the server-provided `phaseEndsAt` timestamp) and the drawer's own optimistic canvas rendering (draws locally immediately, then emits to the server for relay to others).

**Turn/phase timers**: `TimerManager` holds one `setTimeout` per room code and is completely state-agnostic (just `schedule`/`clear`/`clearAll`). `schedulePhaseTimer()` (in `broadcastRoom.ts`) reschedules itself recursively after each phase transition, driven by `GameManager.handlePhaseTimeout()`, which dispatches on `room.gameState`.

**Gameplay flow** (what a client actually observes):

```
LOBBY → WORD_SELECTION → DRAWING → TURN_END (5s scoreboard) → WORD_SELECTION (next drawer)
                                                              → GAME_OVER (if that was the last turn)
```

- `ROUND_END` still exists as a real `GAME_STATE` and real `GameManager` methods (`nextRound`/`startNextRoundTurn`), but it is now an **instantaneous internal transition**: `nextRound()` sets `gameState = ROUND_END` and, in the same synchronous call, chains straight into `startTurn()` before ever returning to the broadcast layer. No timer is scheduled for it and no client ever observes it — there is no round-end banner/UI.
- `endTurn()` checks whether the finishing turn was the last turn of the last round (`isLastTurn()`, mirroring the same conditions `advanceTurn`/`nextRound` use) and, if so, calls `endGame()` directly instead of entering `TURN_END` — so the final turn goes `DRAWING → GAME_OVER` with no scoreboard pause. This fix lives entirely in `GameManager`; both the natural drawing-timeout path and the "everyone guessed early" path (in `chat.socket.ts`) funnel through this same method, so both get it for free.
- During `WORD_SELECTION`, the drawer sees a 3-option picker (`WordSelection`); everyone else sees `WordSelectionWaiting` (drawer avatar/name, "is choosing a word…", animated dots, and its own countdown reusing the `Timer` component). These two are mutually exclusive, derived purely from `room.gameState`/`currentDrawerId`/`socketId` on every render — no stale state involved.
- Every chat message is evaluated as a guess unless the sender is the drawer, has already guessed correctly this turn, or the game isn't in `DRAWING`. A correct guess never echoes the actual word back to chat — it's replaced with a `SYSTEM`-typed `ChatMessage` ("X guessed the word!"), the guesser is added to `guessedPlayerIds`, and `GameManager.awardCorrectGuess()` scores both the guesser (time-based, more points for faster guesses) and the drawer (fixed points per guesser). If every non-drawer has now guessed, the turn ends immediately via `GameManager.endTurn()` — no early-end logic is duplicated in the socket handler.

# Frontend

- App Router, all interactive pages are `"use client"`.
- `src/app/page.tsx` and `src/app/room/[roomCode]/page.tsx` own the Socket.IO connection lifecycle, `room`/`messages`/`socketId` state, and pass plain props + callbacks down. `Canvas` (`src/components/Room/components/canvas.tsx`) is the one exception: it imports the shared `socket` singleton directly for its own high-frequency pointer events and remote-stroke listeners, since routing per-pixel events through `page.tsx` state would force a full-tree re-render per mouse-move.
- `page.tsx` also re-syncs room state via a `visibilitychange` listener (calls the existing `getRoom()`/`GET_ROOM` flow whenever the tab becomes visible again) so a backgrounded/throttled tab never shows stale phase state after refocusing.
- No client-side state management library — state lives in `useState`/`useEffect` at the page level, keyed off the server-pushed `room-state` event (plus the separate `new-message`/canvas events).
- `src/components/Room/room.tsx` is the main room screen: derives `isDrawer`/`isHost`/`canDraw`/phase booleans from `PublicRoom` + local `socketId`, ticks a local countdown display, and conditionally renders phase-specific overlays (`WordSelection`/`WordSelectionWaiting`, `TurnEnd`, `GameOver`, `LobbyBanner`) over the canvas. There is no `RoundEnd` overlay — it was deleted once `ROUND_END` became non-broadcast (see Architecture above).
- Styling is Tailwind utility classes inline (no CSS modules); a recurring "blueprint" theme (`BlueprintBackground` + `BlueprintFrame`) wraps both the Home and Room pages.
- Flex layouts that host unbounded/growing content (notably `ChatArea`'s message list) use `min-h-0` at every level of the flex-column chain between the constrained ancestor and the scrollable child — the standard fix for the "flex item won't shrink below its content" gotcha; without it, `overflow-y-auto` silently does nothing and the container grows instead of scrolling.

# Backend

- `server/socket/index.ts` is the single connection entry point: on each new socket it registers room, game, chat, and canvas handlers.
- Handlers are thin: they parse the socket payload, call into a manager, and either emit `error` (or, for canvas, silently return) or delegate to `broadcastRoom.ts` helpers. No business logic lives in the socket layer itself.
- `RoomManager` (in-memory `Map<roomCode, Room>` + `Map<socketId, roomCode>`) owns room lifecycle: create, join, quick-join, toggle-ready, start-game validation, leave (with host reassignment and empty-room deletion).
- `GameManager` owns turn/round state machine transitions (`startGame`, `startTurn`, `selectWord`, timeouts, `endTurn`, `advanceTurn`, `nextRound`, `endGame`), drawer-flag syncing, and — since today — scoring (`awardCorrectGuess`/`calculateGuessPoints`) and the last-turn short-circuit (`isLastTurn`). It's constructed with a `WordProvider` **and** a `CanvasManager` (dependency-injected via `server/context.ts`), the latter so `startTurn()` can clear that room's canvas buffer on every new turn.
- `ChatManager` is constructed with a `GameManager` reference. It validates/trims messages, decides whether a message is a correct guess (drawer/already-guessed/non-drawing-phase all disqualify), builds the outgoing `ChatMessage` (plain `CHAT` or `SYSTEM`), and — on a correct guess — delegates the actual score mutation to `GameManager.awardCorrectGuess()` rather than duplicating scoring math itself.
- `CanvasManager` keeps a `Map<roomCode, CanvasOp[]>` of stroke ops recorded so far in the current turn (start/draw/end), validates every op against `gameState === DRAWING && senderId === currentDrawerId`, and exposes `resetForNewTurn()` (called by `GameManager.startTurn`, no drawer check — system-initiated) plus `clearByDrawer()` (player-initiated, validated). This stored buffer isn't currently read by anything else — it exists for a future reconnect-snapshot feature, which is explicitly not implemented yet.
- `WordService.ts` (`StaticWordProvider`) shuffles/dedupes from the `WORDS` array in `shared/words.ts` (500+ words across 10 categories — animals, food, objects, nature, tech, sports, fantasy, professions, vehicles, everyday — flattened and de-duplicated via `[...new Set(...)]`). No exclusion list is passed between turns, so the whole bank is eligible every time a word trio is drawn.
- **All room/game/canvas/chat state is in-memory and process-local** — restarting the server process, or running more than one instance, loses all active rooms. `tsx watch` restarting on file changes during development will disconnect every connected client (they get routed back to `/` since `GET_ROOM` finds no matching room).

# Database

- Prisma 7 + Postgres via `@prisma/adapter-pg`. Client generated into `src/generated/prisma/` (custom output path set in `prisma/schema.prisma`; do not hand-edit generated files).
- Schema currently defines a single model:
  ```prisma
  model User {
    id        String   @id @default(cuid())
    username  String   @unique
    createdAt DateTime @default(now())
  }
  ```
- One migration exists: `prisma/migrations/20260711081045_init`.
- Not currently used by the game flow — players are ephemeral (`socket.id`-keyed), not backed by `User` rows. The only consumer is the demo route below.

# Authentication

None. Players identify themselves with a self-chosen `username` string passed at room-create/join time; their identity for the duration of the session is their Socket.IO `socket.id`. No login, sessions, cookies, or JWTs anywhere in the codebase.

# API Structure

Two separate API surfaces:
1. **Socket.IO events** (primary interface — see `shared/event.ts` for the full `EVENTS` constant map, and `server/socket/*.socket.ts` for handlers). No REST/HTTP API backs the game itself.
2. **Next.js route handler** `src/app/api/users/route.ts` — `GET` lists all `User` rows, `POST` creates a hardcoded demo user (`username: "Atharva"`). Appears to be a Prisma wiring smoke test, not part of the product flow.

# State Management

No global client state library (no Redux/Zustand/Context). Each page component holds its own `useState` and syncs it from Socket.IO events in `useEffect`. Server state is the single source of truth; the client is a thin renderer of the latest `PublicRoom` (plus its own chat message list and canvas bitmap) it received.

# Components

See "Folder Structure" above for the full component tree. Notable conventions:
- Presentational components under `Room/UI/` and `Home/UI/` receive `room`/callback props and (mostly) contain no socket logic — the two exceptions are `ChatArea` and `Canvas`, which emit socket events directly for immediacy (sending a chat message, drawing a stroke) rather than bouncing every keystroke/pointer-move through `page.tsx`.
- Several components still use untyped/`any` props (`Home.tsx`, `quickJoin.tsx`, `lobbyBanner.tsx`, `gameOver.tsx`, `turnEnd.tsx`) — flagged as a known gap in `doc/Works.md`, not yet fixed.
- Component filenames are inconsistent in casing (e.g. `canvas.tsx` default-exports a lowercase `canvas` function, `chatManager.ts` is camelCase unlike its sibling `RoomManager.ts`/`GameManager.ts`) — an existing convention quirk, not a bug to silently "fix" unless asked. New manager files added later (`CanvasManager.ts`) follow the dominant PascalCase convention instead.
- `gameStateBanner.tsx` remains an empty scaffold (typed `Props` never filled in, empty render body) and is not imported anywhere.

# Services

- `server/services/WordService.ts` — `WordProvider` interface + `StaticWordProvider` implementation, exported as a `wordService` singleton and injected into `GameManager` via `server/context.ts`. Swapping in a database/API-backed word source later only requires implementing the same `getRandomWords(count, exclude?)` shape.

# Utilities

- `server/utils/broadcastRoom.ts` — emits `room-state` to a room (per-socket serialization) and drives the recursive phase-timer scheduling loop (`schedulePhaseTimer`).
- `server/utils/serializeRoom.ts` — converts internal `Room` → `PublicRoom`; masks `currentWord` to underscores for non-drawers except during `TURN_END`/`GAME_OVER`; only includes `wordOptions` for the current drawer.
- `server/utils/gameDefaults.ts` — `createInitialGameFields()` (room creation defaults) and `resetTurnFields()` (per-turn reset, keeps scores/round intact; canvas reset is separate, via `CanvasManager.resetForNewTurn()`).
- `server/utils/createPlayer.ts`, `generateRoomCode.ts` (6-char alphanumeric, collision-checked in `RoomManager`), `getRandomWord.ts` (thin/deprecated re-export of `WordService`).

# Environment Variables

Defined in `.env` (not committed — see `.gitignore`):
- `DATABASE_URL` — Postgres connection string, consumed by `prisma.config.ts` and `src/lib/prisma.ts`.
- `NODE_ENV` — standard Next.js/Node env flag; also directly checked in `room.tsx` to gate a dev-only debug overlay panel.

**Not environment-configured** (hardcoded — relevant if deploying beyond localhost):
- Socket.IO server URL: `http://localhost:5000` in `src/lib/socket.ts`.
- Socket.IO server port: `5000` in `server/index.ts`.
- CORS allowed origin: `http://localhost:3000` in `server/index.ts`.

# Third-party Integrations

- **Socket.IO** — realtime transport (client `socket.io-client`, server `socket.io`).
- **Prisma + Postgres** — persistence layer (minimal current usage, see Database).
- No other external services (no auth providers, analytics, payment, email, etc. found in the codebase).

# Existing Features

- Room lifecycle: create room, join by code, quick-join (first available room), leave room (with host reassignment / room deletion when empty), toggle-ready, disconnect handling (player removal + host reassignment + room-state broadcast; see "Known gaps" below for a caveat).
- Game loop: start game (requires ≥2 players, all ready), per-turn word selection (3 random options, auto-pick on timeout, improved UX for both drawer and guessers), drawing phase with server-driven countdown, turn end → next turn/round, game over with final scores. The final turn of the game skips the `TURN_END` scoreboard and goes straight to `GAME_OVER`.
- Server-driven phase timers synced to clients via a shared `phaseEndsAt` timestamp (client renders a local ticking countdown from it), with a `visibilitychange`-triggered re-sync so backgrounded tabs never show stale phase state.
- Word masking: non-drawers see underscores for the current word except at `TURN_END`/`GAME_OVER`; word options are only sent to the current drawer.
- Word bank: 500+ curated words across 10 categories (`shared/words.ts`), swappable behind the existing `WordProvider` interface.
- Chat: room-scoped real-time messaging (`send-message`/`new-message`), rendered in a properly height-constrained, auto-scrolling, non-layout-breaking panel.
- Guessing: every non-drawer chat message is evaluated against `currentWord` (case/whitespace-insensitive); correct guesses never leak the word into chat (replaced by a system message) and mark the player as having guessed; the turn ends immediately once everyone (except the drawer) has guessed.
- Scoring: time-based points for the guesser (more for faster guesses, configurable min/max in `GAME_CONFIG`) plus fixed points for the drawer per correct guesser; scores persist across turns/rounds and only reset at `startGame`.
- Multiplayer canvas: only the current drawer can draw (server- and client-enforced); strokes (start/draw/end) and clears are broadcast live to everyone else in the room; brush color and size are selectable; canvas auto-clears at the start of every turn (both server-side buffer and every client's bitmap).
- Home page UI: username entry, create room, join-by-code, quick join.
- Room page UI: player panel (ready state, host crown, drawer tag, live score), round progress indicator, timer, lobby banner (ready/start buttons), word-selection views (drawer picker + guesser waiting screen), turn-end/game-over overlays, functional draw-area with toolbar, functional chat panel, dev-only debug state panel.

# Features In Progress / Known Gaps

- **`gameStateBanner.tsx`**: file scaffolded (props type defined) but component body is empty and it isn't imported/used anywhere in `room.tsx`.
- **`GameSession` type** (`server/types/game.ts`): defined but not currently used/imported anywhere else in the codebase — still looks like a planned refactor to split `Room` into lifecycle + session concerns that was never adopted.
- **Canvas reconnect/snapshot support**: `CanvasManager` already buffers every stroke op per room, but nothing replays that buffer to a client that joins/reconnects mid-turn — a player who reconnects mid-drawing sees a blank canvas until the next stroke arrives. Explicitly deferred as a "Phase 2" concern when the canvas feature was built.
- **Disconnect timer-cancellation gap**: `room.socket.ts`'s `disconnect` handler unconditionally calls `timerManager.clear(roomCode)` whenever *any* player disconnects, even if the room still has other players left and no new timer is scheduled to replace it. A transient disconnect (network blip, tab suspend) during any timed phase can silently freeze that room's auto-progression until a player action manually re-triggers a transition. Identified during the word-selection bug investigation; not fixed yet (out of scope for that task).
- Demo Prisma API route (`src/app/api/users/route.ts`) and `User` model are not integrated with the socket-based player/session flow (no persistent accounts).
- `doc/Works.md` (developer's own journal) additionally flags remaining cleanup: `RoomManager.createRoom()` still hardcodes `allowMidGameJoin`/`gameState`/`maxPlayers` instead of accepting them as parameters; `any` prop types remain in `Home.tsx`, `quickJoin.tsx`, `lobbyBanner.tsx`, `gameOver.tsx`, `turnEnd.tsx`; `RoomManager.leaveRoom()`'s empty-room branch still doesn't itself call `timerManager.clear()` (only the calling socket handlers do).

# Coding Conventions

- Strict TypeScript (`strict: true` in `tsconfig.json`); however some UI components still use untyped/`any` props (known gap, see above).
- Server logic returns `Result<T> = { success: boolean; data?: T | null; error?: string }` rather than throwing — socket handlers check `result.success` and emit `EVENTS.ERROR` on failure (canvas handlers are the one exception: they check `result.success` but return silently rather than emitting an error, since non-drawer canvas events are an expected high-frequency no-op).
- Error/event/config identifiers are centralized as `as const` object maps in `shared/` (`EVENTS`, `GAME_STATE`, `GAME_CONFIG`, `ROOM_ERRORS`, `GAME_ERRORS`, `CHAT_ERRORS`, `CHAT_MESSAGE_TYPE`) rather than string literals scattered through handlers.
- Internal server types use `Map`/`Set` for O(1) player lookups; client-facing shared types use plain arrays (serialization boundary is `serializeRoom.ts`).
- Socket handler files are grouped by domain (`room.socket.ts`, `game.socket.ts`, `chat.socket.ts`, `canvas.socket.ts`) and registered centrally in `socket/index.ts` — new event domains should follow this same `register*Handlers({ io, socket, ...managers })` pattern (canvas's handler omits `io` from its deps where it's genuinely unused, using `socket.to()` instead — see below).
- Cross-manager dependencies are constructor-injected (see `server/context.ts`): `GameManager` takes `CanvasManager` (to clear per-turn canvas state on `startTurn`), `ChatManager` takes `GameManager` (to delegate scoring on a correct guess). Managers never import `socket.io` types directly — all broadcasting happens in the socket/broadcast layer, not inside a manager.
- Broadcast scope matters and is chosen deliberately: `io.to(roomCode)` (includes the sender) is used for events where the sender has no local-optimistic echo of their own (chat messages, canvas clear); `socket.to(roomCode)` (excludes the sender) is used where the sender already rendered the effect locally before emitting (drawing strokes — the drawer draws on their own canvas immediately, then relays to everyone else).
- Path alias `@/*` → `./src/*` (see `tsconfig.json`); files under `server/` and `shared/` use relative imports instead (they're outside `src/`).

# Naming Conventions

- Socket event name constants: kebab-case string values (e.g. `"create-room"`, `"start-stroke"`), SCREAMING_SNAKE_CASE keys in the `EVENTS` object.
- Enum-like constants (`GAME_STATE`, `ROOM_ERRORS`, `GAME_ERRORS`, `CHAT_ERRORS`, `CHAT_MESSAGE_TYPE`): SCREAMING_SNAKE_CASE keys with SCREAMING_SNAKE_CASE string values.
- React component files are inconsistently cased: some default-export a `PascalCase` function from a `camelCase`/lowercase filename (e.g. `canvas.tsx` → `canvas`, `chatArea.tsx` → `ChatArea`), others match Next.js/React convention (`PascalCase` file + export, e.g. `ActionCard.tsx`, `Timer.tsx`, `WordSelectionWaiting.tsx`). Follow whichever a given directory already does rather than normalizing across the codebase.
- Server-internal types (`server/types/*`) are singular nouns (`Room`, `Player`); client-facing equivalents in `shared/` are prefixed `Public*` (`PublicRoom`, `PublicPlayer`). Payload types for a specific socket event live alongside their handler's domain in `server/types/*` (e.g. `StartStrokePayload`, `SendMessagePayload`).

# Important Context

- `README.md` still contains an unresolved git merge-conflict marker block (`<<<<<<< HEAD` / `=======` / `>>>>>>>`) mixing the default create-next-app README with a one-line project description — informational only, not something to silently "fix" without being asked.
- Git history is uninformative for tracking feature evolution: all four original commits are literally titled "Initial commit". Since then, `doc/Works.md` is the closest thing to a change log — treat it as the authoritative narrative of *why* things changed, and current file contents as the authoritative *what*.
- `tsconfig.json`'s `include` array has a stray malformed-looking extra entry (`"src/components/Room/UI/gameStateBanner"`, no extension) appended after the standard Next.js include list — likely an accidental editor artifact, not a deliberate config choice.
- A large amount of the architecture described above (chat, guessing, scoring, the multiplayer canvas, the improved word-selection UX, the 500+ word bank, and the `ROUND_END`/last-turn state-machine refinements) exists only as uncommitted local work as of this writing — check `git status` before assuming the last commit reflects current behavior.
- The dev workflow uses `tsx watch` for the server, which means editing any server-side file mid-session disconnects every connected client (their room state is wiped along with the process). This is expected during development, not a bug — but it can make a mid-game manual test look like a client-side glitch when it's actually the server restarting.
