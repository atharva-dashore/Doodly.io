# ROADMAP

Derived from current source code, empty-file stubs, and `doc/Works.md`. Nothing here is invented — see `CLAUDE.md` for the architecture/evidence behind each item.

# Completed

- **Room System**: create room, join by room code, quick-join (first available room with space), leave room, empty-room deletion.
- **Host Transfer**: when the host leaves, host status and `hostSocketId` are reassigned to the next remaining player.
- **Ready System**: per-player ready toggle; `startGame` requires ≥2 players and everyone ready.
- **Start Game**: validated server-side (`RoomManager.startGame`) then handed to `GameManager.startGame`.
- **Game State Machine**: full `LOBBY → WORD_SELECTION → DRAWING → TURN_END → (next turn/round) → GAME_OVER` cycle in `GameManager`, driven by `TimerManager`-scheduled phase timeouts. `ROUND_END` still exists as a real state/methods internally but is now an **instantaneous, non-broadcast transition** (no timer, no UI) — see `CLAUDE.md` → Architecture. The final turn of the game skips `TURN_END` entirely and goes `DRAWING → GAME_OVER` directly.
- **Timers**: `TimerManager` (generic per-room `setTimeout` scheduler) + `schedulePhaseTimer` (recursive rescheduling in `broadcastRoom.ts`), driving word-selection/drawing/turn-end durations.
- **Word Selection**: 3 random options offered to the drawer each turn (auto-pick on timeout), drawn from the new 500+ word bank. Drawer sees a polished picker modal; every other player sees a dedicated "X is choosing a word…" view (avatar, name, animated dots, own countdown) instead of a blank screen.
- **Chat**: room-scoped real-time messaging (`send-message` → `new-message`), rendered in a fixed-height, auto-scrolling panel that no longer breaks the room layout as messages accumulate.
- **Guessing**: every non-drawer chat message is evaluated against `currentWord` (case/whitespace-insensitive); the drawer and already-correct guessers are exempt; a correct guess never leaks the word into chat (replaced with a `SYSTEM`-typed message) and marks the player as guessed for the turn.
- **Scoring**: time-based points for the guesser (faster = more, configurable `MIN_GUESS_POINTS`/`MAX_GUESS_POINTS`) plus fixed points for the drawer per correct guesser (`DRAWER_POINTS_PER_GUESS`); scores persist across turns/rounds and reset only at `startGame`.
- **Multiplayer Canvas**: only the current drawer can draw (validated both server- and client-side); strokes are broadcast live to everyone else in the room; canvas auto-clears at the start of every turn (server buffer + every client's bitmap).
- **Brush Colors**: 5-color palette, selectable by the drawer, applied to broadcast strokes.
- **Brush Sizes**: 3 sizes, selectable by the drawer.
- **Clear Canvas**: drawer-only clear button; broadcasts to the whole room (including the drawer themself, so their own canvas clears too — this needed `io.to()` instead of `socket.to()`, unlike strokes).
- **Disconnect Handling**: a disconnecting player is removed from the room, host is reassigned if needed, the room is deleted if now empty, and remaining players get an updated `room-state`. (See Remaining Tasks for a known gap in this area.)
- **Quick Join**: joins the first room that's in `LOBBY` or mid-game with `allowMidGameJoin` and has space.

# Remaining Tasks

Explicitly noted as outstanding in `doc/Works.md` and discovered during today's work:

- **`RoomManager.createRoom()` parameters**: still hardcodes `allowMidGameJoin: true` and `maxPlayers: GAME_CONFIG.MAX_PLAYERS` inside the method instead of accepting them as arguments.
- **Untyped `any` props**: `Home.tsx`, `quickJoin.tsx` (`QuickJoinCard`), `lobbyBanner.tsx`, `gameOver.tsx`, `turnEnd.tsx` all still destructure untyped props.
- **Timer cleanup on room deletion**: `RoomManager.leaveRoom()`'s empty-room branch still doesn't call `timerManager.clear()` itself — only the calling socket handlers (`disconnect`, `leave-room`) do it afterward. Any future room-deletion path that forgets this would leak a timer.
- **Disconnect timer-cancellation bug (newly identified)**: `room.socket.ts`'s `disconnect` handler calls `timerManager.clear(roomCode)` unconditionally on *any* disconnect, even when the room still has players left and nothing reschedules the timer afterward. A transient disconnect mid-phase can silently freeze a room's auto-progression. Found while investigating the word-selection visibility bug; not yet fixed.
- **`gameStateBanner.tsx`**: still an empty scaffold, not used anywhere.
- **`GameSession` type** (`server/types/game.ts`): still defined but unconsumed — decide whether to adopt it (split `Room`) or delete it.
- **Canvas reconnect/snapshot**: `CanvasManager` already buffers every stroke per room, but nothing replays it to a client joining/reconnecting mid-turn (they see a blank canvas until the next live stroke). Deferred by design when canvas was built ("Phase 1" scope explicitly excluded this).
- **Canvas MVP-only scope**: no undo, no eraser, no shapes, no touch/pressure support — all explicitly excluded when the canvas feature was built, not oversights.

Unknown / not determinable from code:
- Whether the `User`/Prisma layer is intended to become real authentication/accounts, or stays a disconnected demo route.
- Any UI-only elements with no wired behavior yet: Share/Settings icon buttons in `room.tsx` footer, "Copy room code" icon, `ActionCard`'s "Join Friends" feature (no `onClick` passed), `TipCard` component (imported but currently commented out of `Home.tsx`).

# Upcoming Priorities

Ordering reflects risk/impact and existing dependency chains, not arbitrary preference:

1. **Fix the disconnect timer-cancellation bug** — it's a real correctness issue (a room can get stuck) discovered this session but not yet fixed; small, contained change in `room.socket.ts`.
2. **Wire up `RoomManager.createRoom()` parameters** and **verify/centralize timer cleanup on room deletion** — small, already explicitly scoped by the developer, reduces future risk of leaked timers.
3. **Type the remaining `any` props** (`Home.tsx`, `quickJoin.tsx`, `lobbyBanner.tsx`, `gameOver.tsx`, `turnEnd.tsx`) — low-risk cleanup, improves safety net for future changes.
4. **Decide the fate of `gameStateBanner.tsx` and `GameSession`** — either adopt or delete both; they've sat unused across multiple feature passes now.
5. **Canvas reconnect snapshot** — replay `CanvasManager`'s buffered ops to a client that joins/reconnects mid-turn, once/if mid-game reconnect becomes a real priority (currently no product decision on this).
6. **Wire up remaining dead UI** (Share/Settings buttons, copy-room-code, Join Friends, TipCard) or remove them if they're not planned.
7. **Decide the Prisma/`User` direction** — real accounts, or drop the demo route.
