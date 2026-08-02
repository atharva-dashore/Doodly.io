# 📓 Development Journal

## 2026-08-02 — Chat, Guessing, Scoring, Canvas, ROUND_END refactor, Word-selection UX, Word bank, Bug fixes

### Features completed
- Room-scoped chat system (`send-message` → `new-message`), with `CHAT`/`SYSTEM` message types.
- Guessing: every chat message from a non-drawer, non-already-guessed player is evaluated against `currentWord` (case/whitespace-insensitive). Correct guesses never leak the word into chat — replaced with a system message.
- Scoring: time-based points for the guesser (faster = more) plus fixed points for the drawer per correct guesser; persists across turns/rounds, resets only at `startGame`.
- Multiplayer drawing canvas: drawer-only strokes broadcast live to guessers, brush color/size selectable, drawer-only clear, canvas auto-clears every new turn (server buffer + every client's bitmap).
- Word-selection UX: drawer keeps the 3-option picker (visually polished); guessers now see a proper "X is choosing a word…" view (avatar, name, animated dots, own countdown) instead of a blank screen.
- Replaced the old 15-word placeholder list with a 500+ word, 10-category bank (`shared/words.ts`) — still behind the existing `WordProvider` interface, no architecture change needed in `WordService`.

### Major architecture changes
- New managers: `CanvasManager` (per-room in-memory stroke buffer + drawer-only validation), `ChatManager` (message validation + guess evaluation, delegates scoring to `GameManager`).
- New socket handler domains: `chat.socket.ts`, `canvas.socket.ts` — same `register*Handlers({ io, socket, ...managers })` pattern as the existing `room.socket.ts`/`game.socket.ts`.
- Cross-manager dependency injection: `GameManager` now takes a `CanvasManager` (to reset canvas state on every `startTurn`); `ChatManager` takes a `GameManager` (to delegate score mutation on a correct guess). Both wired in `server/context.ts`.
- Two new shared modules: `shared/chat.ts` (`ChatMessage`, `CHAT_MESSAGE_TYPE`, `CHAT_CONFIG`), `shared/canvas.ts` (`StrokeStartData`, `StrokePointData`).

### Important refactors
- **`ROUND_END` made instantaneous.** Kept the real `GAME_STATE` value and the real `GameManager` methods (`nextRound`, `startNextRoundTurn`) — explicitly told not to delete backend logic just because it uses `ROUND_END` — but `nextRound()` no longer schedules a timer for it. It sets `gameState = ROUND_END` then, in the same synchronous call, chains straight into `startTurn()` before returning to the broadcast layer. Net effect: `ROUND_END` is never broadcast and no client ever sees a round-end banner. Removed the now-dead `ROUND_END_DELAY` constant and the `RoundEnd` UI component (`src/components/Room/UI/roundEnd.tsx`), since it became genuinely unreachable UI.
- **Final turn skips `TURN_END`.** `GameManager.endTurn()` now checks a new `isLastTurn()` helper (mirroring the exact "last drawer in round" + "last round" conditions `advanceTurn`/`nextRound` already used, so there's zero drift risk between the checks) and calls `endGame()` directly instead of entering `TURN_END`. Both the natural drawing-timeout path and the "everyone guessed early" path in `chat.socket.ts` share this one method, so both got the fix with no socket-handler changes.
- **Chat container layout bug fixed at the root.** The messages panel was a classic nested-flexbox trap: a `flex-1 overflow-y-auto` child defaults to `min-height: auto`, which won't shrink below its content — so it grew instead of scrolling, dragging the whole room layout down with it. Fixed with `min-h-0` cascaded through every level of the flex-column chain (room's main row → `<aside>` → messages div). Auto-scroll-to-latest was already implemented and needed no changes.
- **Backgrounded-tab re-sync.** `page.tsx` (room) gained a `visibilitychange` listener that calls the existing `getRoom()`/`GET_ROOM` re-fetch whenever the tab becomes visible again, so a client that was backgrounded during a phase transition doesn't keep showing stale state after refocusing.

### Bugs fixed
- **Drawer's own clear-canvas click didn't clear their own screen.** `clear-canvas` was relayed via `socket.to()` (excludes the sender) — correct for strokes, since the drawer already draws locally before emitting, but wrong for clear, which has no local-optimistic effect. Switched to `io.to()` so the sender gets the echo too.
- **Word-selection toolbar layout regression.** An earlier pass that wired up brush color/size/clear functionality had also (unintentionally) stripped 4 decorative tool icons and changed the brush-size dot sizing, subtly breaking the toolbar's original layout/alignment. Restored the exact original markup/classNames verbatim and layered the new `onClick`/state logic on top with zero visual delta (verified via before/after screenshots).
- **Chat container growing and breaking room layout** as messages accumulated — see refactors above.
- **`TURN_END` showing before `GAME_OVER` on the last turn** of the game — see refactors above.

### Decisions taken
- The "guessers occasionally see nothing during word selection" report was investigated thoroughly: a scripted 6-turn socket-level integration test proved the server broadcasts `WORD_SELECTION` correctly and promptly on *every* turn, and live browser testing confirmed the guesser view renders correctly when checked in time. Concluded this was **not a rendering logic defect** — the 15s window is just short enough to elapse while a backgrounded tab's rendering/timers are throttled by the browser. Fixed by re-syncing state on tab refocus rather than touching render conditionals that were already correct.
- Canvas events are the one place the codebase silently drops invalid actions instead of emitting `ERROR` back to the client — deliberate: a non-drawer's stray draw event is an expected high-frequency no-op, not a client mistake worth surfacing.
- `Canvas` and `ChatArea` are allowed to import the shared `socket` singleton directly (the one exception to "only `page.tsx` files touch sockets") for their own high-frequency events, to avoid forcing a full component-tree re-render on every mouse-move or keystroke.

### Remaining MVP work
- **Newly found, not fixed**: `room.socket.ts`'s `disconnect` handler calls `timerManager.clear(roomCode)` unconditionally on *any* disconnect, even when the room still has players and nothing reschedules the cleared timer afterward — a transient disconnect mid-phase can silently freeze a room's auto-progression.
- `RoomManager.createRoom()` still hardcodes `allowMidGameJoin`/`maxPlayers` instead of accepting them as parameters (see task #1 below — still open).
- `any` prop types remain in `Home.tsx`, `quickJoin.tsx`, `lobbyBanner.tsx`, `gameOver.tsx`, `turnEnd.tsx` (task #2 below — still open).
- `RoomManager.leaveRoom()` still relies on the caller to clear timers rather than doing it itself (task #3 below — still open).
- `gameStateBanner.tsx` and `GameSession` (`server/types/game.ts`) remain unused stubs.
- No canvas reconnect/snapshot support — a player who reconnects mid-turn sees a blank canvas (buffer exists in `CanvasManager`, just never replayed).

### Future polish ideas
- Replay `CanvasManager`'s buffered stroke ops to a client on reconnect/mid-game join.
- Category- or difficulty-aware word selection — the word bank is already organized by category internally before being flattened; could expose filtering without changing the `WordProvider` interface shape.
- Wire up the remaining dead UI (Share/Settings buttons, copy-room-code, Join Friends, `TipCard`) or remove them if not planned.
- Decide whether the Prisma `User` model becomes real accounts or gets dropped.

---

# 📋 Original Task List (historical)

Status annotations added retroactively — original text preserved below each.

### 1. Update `createRoom()` — ⏳ still open
* **File:** `roomManager.ts`
* **Changes:** Add `allowMidGameJoin`, `gameState`, and `maxPlayers`.

---

### 2. Remove `any` Types — ⏳ still open
* **Files:** `Home.tsx` & `QuickjoinCard.tsx`
* **Changes:** Replace `any` in component props with proper TypeScript interfaces.

---

### 3. Check Room Timer Cleanup — ⏳ still open (and see the related, newly-found disconnect bug above)
* **Target:** Room Deletion Logic
* **Task:** Verify if active timers are cleared (`clearInterval`/`clearTimeout`) when a room is deleted.

---

### 4. Remove round-end game state — ✅ resolved (with a nuance)
* **Target:** Round End Logic
* **Task:** Remove whole Round End logic from the app and update timer as well.
* **Resolution:** A later, more specific instruction asked to *keep* the `ROUND_END` state and backend methods (for state-machine cleanliness) but make it a zero-delay, zero-UI internal transition instead of fully deleting it. Implemented that way — see "Important refactors" above.

---

### 5. Fix Chat Layout — ✅ resolved
* **Issue:** When messages increase, the chat container extends and misaligns the whole UI.
* **Target:** Making it manage messages by making it scroll with the fixed height without damaging UI and older message to stay above and viewed by scroll
* **Task:** Make messages scroll inside a fixed-height container instead of expanding the entire room layout. Auto-scroll to latest message.
* **Resolution:** Root-caused to the standard nested-flexbox `min-height: auto` overflow trap; fixed with `min-h-0` — see "Important refactors" above.

### 🎨 Design Token
* **Background Color:** `#003062`
