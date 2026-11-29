<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# AGENTS.md — Entry Point

Read this file first, before scanning the project. It tells you what this project is and where to find deeper information, so you don't need to re-read the whole codebase every session.

## Project Purpose

A skribbl.io clone: a real-time multiplayer drawing-and-guessing game. One player draws a word, others try to guess it in chat, points are awarded for correct/fast guesses. Built with Next.js (frontend) + a separate Express/Socket.IO server (real-time game logic). No database — all game state is in memory on the server.

## Documentation Map

| File | Consult for |
|---|---|
| `AGENTS.md` (this file) | First stop for any AI assistant. Points to everything else. |
| `CLAUDE.md` | Single source of truth: tech stack, architecture, conventions, environment variables, feature status. Read this before making changes. |
| `README.md` | Setup, scripts, environment variables, short architecture overview. |
| `roadmap.md` | What's done and what remains, derived only from what exists in code. |
| `doc/Works.md` | Ad-hoc task notes left by the human developer (not authoritative, may be stale). |
| `.env.example` | Every environment variable, with defaults. |

## Rules for Future AI Assistants

- Read `AGENTS.md` then `CLAUDE.md` before scanning source files — most architectural questions are already answered there.
- This is a dual-server app: the Next.js app (port 3000) and the Socket.IO game server (`server/`, port 5000) run as **separate processes**. Don't assume Next.js API routes handle real-time game logic — they don't; sockets do.
- Server-authoritative game state lives in `server/managers/`. The client never mutates game state directly; it only emits socket events and renders whatever `room-state` broadcasts back.
- `shared/` contains code imported by **both** the client and the server (event names, enums, config constants, types). Keep it framework-agnostic (no Next.js or Express imports).
- Run `npm test` (server suite) and `npm run typecheck` after server changes. Several frontend controls are still unwired placeholders (see "Known Gaps" in `CLAUDE.md`) — check a component's contents before assuming it works.
- Do not invent features, ratings, or product suggestions when asked to document — state "Unknown" if something can't be determined from the code.
