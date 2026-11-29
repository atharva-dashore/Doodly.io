@AGENTS.md

# Claude Code notes

`AGENTS.md` (imported above) is the project guide. Deeper references:

- `docs/ARCHITECTURE.md`: request path, sessions, state machine, chat routing, security model.
- `DESIGN.md`: the Two Ink design system (tokens, primitives, motion, sound).
- `PRODUCT.md`: product context, used by the `impeccable` design skill along with `.impeccable/surfaces/`.

Working agreements:

- Ask before any `git push`; each push needs its own explicit yes.
- To live-test the server locally with fast disconnect scenarios, run `PORT=5055 RECONNECT_GRACE_SECONDS=2 npm run start:server`.
- `tsx watch` restarts the server on every server-file save, which ends all rooms. During manual testing this looks like a client bug, but it isn't.
