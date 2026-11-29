<div align="center">

<img src="docs/screenshots/social-card.png" alt="Doodly — draw. guess. gotcha." width="820" />

# Doodly

**A real-time multiplayer drawing and guessing game.**
One player draws, everyone else races to guess in chat — no sign-up, in a game in seconds.

[**Play it live →**](https://doodly-io.vercel.app) &nbsp;·&nbsp; [Architecture](docs/ARCHITECTURE.md) &nbsp;·&nbsp; [Design system](DESIGN.md)

![Next.js](https://img.shields.io/badge/Next.js_16-000?logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React_19-20232a?logo=react&logoColor=61dafb)
![TypeScript](https://img.shields.io/badge/TypeScript-3178c6?logo=typescript&logoColor=white)
![Socket.IO](https://img.shields.io/badge/Socket.IO_4-010101?logo=socketdotio&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS_4-0b1120?logo=tailwindcss&logoColor=38bdf8)

</div>

---

## Screenshots

|                                  Drawing                                   |                                       Guessing                                       |
| :------------------------------------------------------------------------: | :----------------------------------------------------------------------------------: |
| ![The drawer's view with the canvas toolbar](docs/screenshots/drawing.jpg) | ![A guesser's view with hint letters and live scores](docs/screenshots/guessing.jpg) |
|                **Turn end — the word comes into register**                 |                          **Lobby with live host settings**                           |
|    ![Turn-end reveal with points gained](docs/screenshots/turn-end.jpg)    |             ![The lobby with game settings](docs/screenshots/lobby.jpg)              |

<p align="center"><img src="docs/screenshots/home-desktop.png" alt="Home page" width="820" /></p>

## Features

- **Real-time multiplayer canvas.** The drawer's strokes stream live to every player, rendered at device pixel ratio, with ten inks, four brush sizes and an eraser. Late joiners and reconnecting players get the drawing replayed.
- **Guessing that can't be spoiled.** Chat doubles as the guess box. A correct guess is never echoed, players who already know the word only talk among themselves, and near-misses are hidden from everyone else and answered with a private "close!" nudge.
- **Fair, time-based scoring.** Faster guesses score more, the drawer scores per correct guesser, and letter hints reveal over time.
- **Instant start.** Quick Play matches you into the fullest public room (or opens one). Private rooms are shared by code or link.
- **Host settings.** Rounds, turn length, word choices, hints, max players, and custom word lists.
- **Resilient sessions.** A refresh or dropped connection keeps your seat for 30 seconds; the canvas and chat are restored.
- **Moderation.** Host kick in private rooms; majority vote-kick in public rooms; usernames and chat are profanity-filtered.
- **Crafted feel.** A two-ink risograph design system, synthesized Web Audio sound effects with a mute, and full `prefers-reduced-motion` support.

## How it works

Doodly is two services that talk only over WebSockets:

```mermaid
flowchart LR
    subgraph Browser
        UI["Next.js client<br/>(renders state, emits intents)"]
    end
    subgraph Server["Game server — Node.js + Socket.IO"]
        G["Guard<br/>rate limit → validate"] --> M["Managers<br/>rooms · game · chat · canvas · sessions"]
        M --> B["Broadcast<br/>per-viewer room state"]
    end
    UI -- "socket events" --> G
    B -- "room-state, chat, strokes" --> UI
```

- **Server-authoritative.** The client never decides game state. It sends intents (`select-word`, `send-message`, …) and renders the `room-state` the server pushes back.
- **Per-viewer state.** Each player receives their own serialization: the drawer sees the word, guessers see masked letters, and secrets (session tokens, custom words) never leave the server.
- **One timer per room** drives the whole state machine: word choice → drawing (with hint reveals) → turn end → next drawer … → game over → lobby.
- **Every socket event** passes a per-connection rate limiter and a payload parser before it reaches game logic, so malformed input can't crash the server.

Read the full write-up in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Tech stack

| Layer             | Tools                                                         |
| ----------------- | ------------------------------------------------------------- |
| Frontend          | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4 |
| Realtime server   | Node.js, Express 5, Socket.IO 4, run with `tsx`               |
| Testing & quality | Node's built-in test runner, ESLint, Prettier                 |
| Hosting           | Vercel (frontend), Render (game server)                       |

No UI, animation or icon libraries: motion is CSS, icons are an authored SVG set, and sound is synthesized with the Web Audio API.

## Getting started

Requires **Node.js 20+**.

```bash
git clone https://github.com/atharva-dashore/Doodly.io.git
cd Doodly.io
npm install              # the defaults below work for local development, no .env needed

npm run server           # game server → http://localhost:5000
npm run dev              # web app     → http://localhost:3000
```

Open http://localhost:3000 in two browser tabs — each tab is its own player.

### Scripts

| Command                                                 | Description                                        |
| ------------------------------------------------------- | -------------------------------------------------- |
| `npm run dev`                                           | Next.js dev server                                 |
| `npm run server`                                        | Game server with auto-restart                      |
| `npm run start:server`                                  | Game server for production                         |
| `npm run build` / `npm start`                           | Production build / serve of the web app            |
| `npm test`                                              | Server test suite (unit + end-to-end socket tests) |
| `npm run typecheck` · `npm run lint` · `npm run format` | Static checks and formatting                       |

### Configuration

Set these in a `.env` file or your host's dashboard; the defaults work for local development.

| Variable                  | Service     | Default                                                 |
| ------------------------- | ----------- | ------------------------------------------------------- |
| `NEXT_PUBLIC_SOCKET_URL`  | web app     | `http://localhost:5000`                                 |
| `PORT`                    | game server | `5000`                                                  |
| `CLIENT_ORIGIN`           | game server | `https://doodly-io.vercel.app`, `http://localhost:3000` |
| `RECONNECT_GRACE_SECONDS` | game server | `30`                                                    |
| `LOG_LEVEL`               | game server | `info` in production, `debug` otherwise                 |

## Project structure

```
src/            Next.js app — pages, UI components, client hooks
  app/            routes (home, room), icon, social card, 404
  components/     ui/ primitives · Home/ · Room/
  lib/            socket client, session storage, sound, helpers
server/         Socket.IO game server
  socket/         event handlers (all wrapped by guard.ts)
  managers/       rooms, game state machine, chat, canvas, sessions, timers
  validation/     a parser for every incoming payload
  tests/          unit tests + an end-to-end socket test
shared/         types and constants used by both sides
docs/           architecture notes and screenshots
```

## Deployment

- **Web app → Vercel.** Set `NEXT_PUBLIC_SOCKET_URL` to the game server's URL.
- **Game server → Render.** [`render.yaml`](render.yaml) describes the service: build with `npm ci`, start with `npm run start:server`, health check on `/`.

Game state lives in memory on a single server process — a deliberate trade-off for a small real-time game; a restart ends active rooms.

## Author

Built by [Atharva](https://github.com/atharva-dashore) as a portfolio project.
