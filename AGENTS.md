<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.

<!-- END:nextjs-agent-rules -->

# AGENTS.md

Guide for AI coding agents working in this repository. Read this first; it is the source of truth for how the project is built and changed. Humans should start at [README.md](README.md).

## What this is

**Doodly** is a real-time multiplayer drawing and guessing game. A Next.js web app (`src/`) talks over Socket.IO to a separate Node game server (`server/`); `shared/` holds types and constants used by both. The server is authoritative, and all game state is in memory.

This is a **portfolio project**. Changes should be demo-quality, clean and readable. Don't add heavy infrastructure or exhaustive edge-case handling unless asked.

## Commands

```bash
npm install
npm run server        # game server, http://localhost:5000 (auto-restart)
npm run dev           # web app, http://localhost:3000
npm test              # server test suite (node:test via tsx)
npm run typecheck     # tsc --noEmit across src, server, shared
npm run lint          # eslint
npm run format        # prettier --write (format:check to verify)
npm run build         # production build of the web app
```

Before finishing any change, run `npm run typecheck`, `npm run lint`, `npm test`, `npm run format:check` and `npm run build`.

## Map

| Path                            | What lives there                                                                                           |
| ------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `server/socket/`                | Event handlers, all registered through `guard.ts`                                                          |
| `server/managers/`              | Game logic: `RoomManager`, `GameManager`, `ChatManager`, `CanvasManager`, `SessionManager`, `TimerManager` |
| `server/validation/payloads.ts` | One parser per incoming event payload                                                                      |
| `server/utils/`                 | Broadcasting, per-viewer serialization, `removePlayer` (single exit path), logger                          |
| `server/tests/`                 | Unit tests + `socket.test.ts` (end-to-end, in-process server)                                              |
| `shared/`                       | `EVENTS`, error codes, `GAME_CONFIG`, settings limits, public types, word bank                             |
| `src/app/`                      | Routes (thin pages), icon, social card, 404                                                                |
| `src/components/ui/`            | Design-system primitives — see `DESIGN.md`                                                                 |
| `src/components/Home/`, `Room/` | Screens, plus the hooks that own each page's socket lifecycle                                              |
| `src/lib/`                      | Socket client, session storage, sound, friendly errors, small hooks                                        |
| `docs/ARCHITECTURE.md`          | How the system works: request path, sessions, state machine, chat routing                                  |
| `DESIGN.md` / `PRODUCT.md`      | Design system and product context (also read by the `impeccable` design skill)                             |

## Conventions

### Server

- Register every client event with `on(EVENT, { parse, rateLimit, requirePlayer?, silent? }, handler)` in `server/socket/*.socket.ts`. Add the event name to `shared/event.ts` and a parser to `validation/payloads.ts`. Never call `socket.on` directly for client events (the built-in `disconnect` is the only exception).
- Handlers act as the `playerId` the guard passes in, **never `socket.id`**.
- Managers return `Result<T>` (`{ success, data?, error? }`), never throw for expected failures, and never import socket.io.
- Remove players only through `removePlayer()` (`server/utils/roomMembership.ts`).
- Send chat only through `deliverChat()` / `announce()`, so history matches what was delivered.
- Log with `createLogger(scope)`, never `console.*`. Never log tokens or chat content.

### Shared

- Keep `shared/` framework-agnostic (no Next.js, React or Express imports).
- Constants are `as const` maps with SCREAMING_SNAKE_CASE keys (event values are kebab-case).
- New error codes need a friendly message in `src/lib/errors.ts`.

### Frontend

- Pages in `src/app` stay thin; put socket logic in a hook next to the screen it serves.
- Use the Two Ink tokens and primitives (`DESIGN.md`). Pink never carries text, and success is purple.
- State must not rely on colour alone (pair it with an icon and a word), keep 44px touch targets, and use real buttons, labels and inputs.
- Errors reach the player only through `<Notice>` / `friendlyError()`, never as a raw code.
- Respect `prefers-reduced-motion` (handled globally in `globals.css`; use `useReducedMotion()` for JS-driven motion).

### Style

- Prettier (4 spaces, 110 columns) and ESLint `next/core-web-vitals` + TypeScript strict.
- `@/*` maps to `src/*`. `server/` and `shared/` use relative imports.
- Comments explain _why_, not what.

## Rules for agents

- **Never push, deploy, or rewrite git history without the maintainer's explicit approval for that action.** Pushing `main` deploys to production (Vercel + Render).
- Commit messages carry no AI attribution (no `Co-Authored-By` trailers).
- Never commit secrets. `.env*` is git-ignored; environment variables are documented in `README.md`.
- Read the Next.js docs in `node_modules/next/dist/docs/` before using a Next API (see the block at the top).
- Keep `README.md`, `docs/ARCHITECTURE.md` and this file accurate when you change behaviour they describe.
- Don't invent features or facts in docs; check the code.
