# Contributing

Thanks for taking a look. Doodly is a small portfolio project, but it follows a normal pull-request workflow.

## Setup

```bash
npm install
cp .env.example .env
npm run server    # terminal 1 — game server on :5000
npm run dev       # terminal 2 — web app on :3000
```

Open two browser tabs to play against yourself.

## Before opening a pull request

```bash
npm run typecheck
npm run lint
npm run format:check   # or `npm run format` to fix
npm test
npm run build
```

CI runs the same checks on every push and pull request.

## Guidelines

- **Architecture:** see [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md). The server is authoritative; the client only sends intents.
- **Code conventions:** the server event pattern, `Result<T>`, the single `removePlayer()` exit path, and the frontend rules are listed in [AGENTS.md](AGENTS.md#conventions).
- **Design:** UI changes use the Two Ink tokens and primitives in [DESIGN.md](DESIGN.md).
- **Tests:** add or update a server test for any change to game rules, validation or routing.
- **Commits:** keep them focused, with a short imperative subject line ("Add vote-kick to public rooms").
