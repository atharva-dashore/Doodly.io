# Skribbl.io

A skribbl.io-style real-time multiplayer drawing and guessing game: one player draws a word, everyone else races to guess it in chat, and faster guesses score more.

Built with **Next.js 16 / React 19** (frontend) and a separate **Express + Socket.IO** game server. All game state is server-authoritative and held in memory.

## Features

- **Rooms**: private rooms (join by code or shared link) and public rooms via Quick Join, which fills the fullest open room or creates one.
- **Gameplay**: word choice, live drawing for the whole room, guessing in chat, letter hints over time, time-based scoring, a scoreboard after each turn and a final scoreboard, then back to the lobby.
- **Room settings** (host): rounds, turn length, number of word choices, max players, hint count, and custom words (mixed in or used on their own).
- **Reconnect**: a refresh or dropped connection keeps your seat for 30 seconds, and the canvas and chat are restored.
- **Fair chat**: the word can't leak through chat. The drawer and players who already guessed only see each other, near-miss guesses are hidden from other guessers, and close guesses get a private nudge.
- **Safety**: every socket event is validated and rate-limited, usernames and chat go through a profanity filter, and connections are allowed only from the configured frontend URL.
- **Moderation**: the host can kick players in private rooms; in public rooms anyone can vote to remove a player, and a majority of the others removes them.
- **Feel**: a Two Ink risograph look (see [`DESIGN.md`](DESIGN.md)), synthesized sound effects with a mute toggle, and reduced-motion support.

## Getting started

Requires Node.js 20+.

```bash
npm install
cp .env.example .env        # adjust if needed; defaults work locally

npm run server              # game server  → http://localhost:5000  (auto-restarts on change)
npm run dev                 # frontend     → http://localhost:3000
```

Open http://localhost:3000 in two browser tabs to play against yourself. Each tab is a separate player.

## Scripts

| Script | What it does |
|---|---|
| `npm run dev` | Next.js dev server |
| `npm run server` | Game server with auto-restart (`tsx watch`). Restarting drops all rooms. |
| `npm run start:server` | Game server for production (no watch) |
| `npm run build` / `npm start` | Production build / serve of the frontend |
| `npm test` | Server test suite (Node's built-in test runner) |
| `npm run typecheck` | TypeScript check across the whole project |
| `npm run lint` | ESLint |

## Configuration

All variables are documented in [`.env.example`](.env.example).

| Variable | Used by | Default |
|---|---|---|
| `NEXT_PUBLIC_SOCKET_URL` | frontend | `http://localhost:5000` |
| `PORT` | server | `5000` |
| `CLIENT_ORIGIN` | server | `https://doodly-io.vercel.app` and `http://localhost:3000`. Setting it replaces the defaults; comma-separate several origins |
| `RECONNECT_GRACE_SECONDS` | server | `30` |
| `LOG_LEVEL` | server | `info` in production, `debug` otherwise |

## Architecture

```
src/      Next.js app: pages, components, client socket + session storage
server/   Socket.IO game server (separate process)
  socket/     event handlers, all wrapped by guard.ts (rate limit → validate → run)
  managers/   room, game state machine, chat, canvas, sessions, timers
  validation/ payload parsers for every incoming event
  tests/      unit + end-to-end tests
shared/   types and constants used by both sides (events, errors, settings, ...)
```

- The client sends events and renders whatever `room-state` the server pushes. It never decides game state itself.
- Each player has a stable player ID and a secret session token (kept in `sessionStorage`, so each tab is its own player). Socket IDs are never used as identities, because they change on every reconnect.
- One timer per room drives the game: word choice, then drawing (with hints), then the scoreboard, then the next turn, and finally Game Over and back to the lobby.
- **State is in memory and on a single process.** Restarting the server ends every active room, and running more than one instance isn't supported.

See [`CLAUDE.md`](CLAUDE.md) for the full architecture and conventions.
