# Architecture

Doodly is two independently deployed services that share TypeScript types and talk only over Socket.IO.

| Service     | Code                                | Runs on                | Port (dev) |
| ----------- | ----------------------------------- | ---------------------- | ---------- |
| Web app     | `src/` (Next.js 16, App Router)     | Vercel                 | 3000       |
| Game server | `server/` (Express 5 + Socket.IO 4) | Render (`render.yaml`) | 5000       |
| Shared      | `shared/` (framework-agnostic TS)   | imported by both       | —          |

Express serves only a health route (`GET /` → `{ status, rooms }`); everything else is socket events.

## Principles

1. **The server is the only source of truth.** The client sends intents and renders whatever `room-state` it receives. The only client-side computation is the countdown display (from the server's `phaseEndsAt`) and the drawer's own optimistic strokes.
2. **Nothing untrusted reaches game logic.** Every event is rate-limited and parsed into a fresh, typed object first.
3. **Each viewer gets their own view.** Room state is serialized per player, so secrets never leave the server.
4. **One way out.** Every way a player can leave (leave, kick, vote-kick, grace expiry) goes through a single function that repairs the game state.

## Request path

```
client emit
  → socket/guard.ts       rate limit (per connection, token bucket)
                          → parse payload (validation/payloads.ts)
                          → resolve the socket's playerId
                          → run the handler inside try/catch
  → managers/*            return Result<T> — never throw for expected failures
  → utils/broadcast*.ts   emit per-viewer room-state / routed chat
     or socket.emit("error", result) on failure
```

- Parsers build new objects, so unknown client fields are dropped and never relayed to other players.
- Canvas events are `silent`: a rejected stroke is dropped rather than answered, because strokes arrive at up to 60/second.
- Managers never import socket.io. All emitting lives in `socket/` and `utils/broadcast*`.

## Identity and sessions

- A player is a stable `playerId` (UUID), never `socket.id`, which changes on every reconnect.
- Taking a seat issues a secret session token, sent only to that socket. The client keeps it in `sessionStorage` (per tab, so two tabs are two players).
- On every (re)connection the room page emits `resume-session { roomCode, token }`. The server rebinds the new socket to the seat and replies with `session`, `chat-history` and `room-state`.
- `SessionManager` maps seats to sockets. Opening the same seat elsewhere detaches the older socket (`session-replaced`).

## Leaving vs. disconnecting

- **Disconnect:** the player is marked away and removal is scheduled after `RECONNECT_GRACE_SECONDS`. Resuming cancels it.
- **Leave, kick, vote-kick or grace expiry:** all call `removePlayer()` in `server/utils/roomMembership.ts`. It detaches the socket, deletes the session, removes the player, repairs the game (`GameManager.handlePlayerLeft`), announces it in chat, and frees the room's timer, canvas and chat history when the room empties.
- The phase timer is rescheduled only when a departure actually changes the phase, so a player dropping never freezes everyone else's game.

## Game state machine

`server/managers/GameManager.ts`

```
LOBBY → WORD_SELECTION → DRAWING → TURN_END → WORD_SELECTION (next drawer) …
                                  ↘ GAME_OVER (after the last turn) → LOBBY (after 10 s, or the host's "back to lobby")
```

- The last turn of the game goes straight to `GAME_OVER`.
- **Players leaving:** the drawer leaving mid-turn ends the turn; leaving while choosing skips to the next drawer; dropping below two players ends the game; the last un-guessed player leaving ends the turn.
- Disconnected players don't hold a turn open.
- **One timer per room** (`TimerManager`). `schedulePhaseTimer` aims it at the next event, which is the next hint reveal while drawing and otherwise the phase end. If a transition ever fails mid-game, the loop ends the game instead of leaving the room without a timer.

## Per-viewer state

`server/utils/serializeRoom.ts` turns the internal `Room` (Maps and Sets) into a `PublicRoom` for each socket:

- The word is shown in full to the drawer, to players who already guessed it, and during turn end / game over. Everyone else gets masked letters plus any hints revealed so far.
- Word options go only to the drawer, and the custom word list only to the host (others see a count).
- Session tokens are never serialized.

## Chat and guessing

`server/managers/ChatManager.ts` turns one incoming message into routed deliveries:

| Sender / content                              | Who receives it                                         |
| --------------------------------------------- | ------------------------------------------------------- |
| Correct guess                                 | Replaced by "X guessed the word!", sent to everyone     |
| Drawer or already-guessed player, mid-turn    | Only the drawer and players who guessed                 |
| Near-miss (one edit away; two for 8+ letters) | The guesser and insiders, plus a private "close!" nudge |
| Anything else                                 | Everyone, profanity masked                              |

- Guess matching ignores case, accents, spacing and punctuation.
- Chat history is recorded with its recipients, so a reconnecting player only gets back what they were originally allowed to see.

## Scoring and hints

- A guesser earns 50–100 points depending on time left; the drawer earns 25 per correct guesser. Per-turn gains are shown on the turn-end scoreboard.
- `hintCount` letters (at most half the word) are revealed evenly across the turn.

## Canvas

- The drawer draws locally at full pointer resolution and relays a throttled stream (≈60/s). Strokes go to everyone else with `socket.to(room)`; a clear goes to everyone with `io.to(room)`.
- Coordinates live in a fixed 800×500 space (validated server-side); each client renders at device pixel ratio.
- `CanvasManager` buffers up to 15,000 ops per turn. `get-canvas` returns a compact snapshot so late joiners and reconnecting players see the drawing.

## Security model

- CORS and WebSocket origins are restricted to `CLIENT_ORIGIN`, and messages are capped at 16 KB.
- **Rate limits** use per-connection token buckets: room actions, chat, strokes and canvas clears each have their own budget, and a flood gets a single error back.
- **Validation:** every payload is type-checked and range-checked. Usernames are normalized, length-limited and profanity-filtered; stroke colors and sizes are validated; coordinates are clamped.
- Room codes come from `crypto.randomInt`, and session tokens are 256-bit random values.
- The web app sends baseline security headers (`next.config.ts`).

## Known trade-offs

- State is in memory on one process. A restart ends active rooms, and horizontal scaling would need a shared store (for example Redis) plus the Socket.IO Redis adapter.
- Kick and vote-kick are not bans (there are no accounts).
- The profanity filter is English-only.

## Frontend structure

- `src/app/*/page.tsx` are thin: each delegates its socket lifecycle to a hook (`Home/useEntrySession`, `Room/useRoomSession`) and renders a screen component.
- `src/components/ui/` holds the design-system primitives; see [`DESIGN.md`](../DESIGN.md).
- `src/components/Room/` contains the room screen: `RoomScreen` (layout), `RoomHeader`, `DrawingBoard`, `PlayerList`, `ChatPanel`, `LobbyPanel`, `Overlays` (phase overlays) and `useGameSounds`.

## Testing

`npm test` runs `server/tests/`:

- unit suites for `GameManager`, `RoomManager`, chat routing and validation
- `socket.test.ts`, which boots a real Socket.IO server in-process and drives it with real clients through a full turn, a refresh and resume, and grace-period expiry
