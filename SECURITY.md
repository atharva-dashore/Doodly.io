# Security

## Reporting a vulnerability

Please report security issues privately through GitHub's **Report a vulnerability** form on this repository (Security → Advisories), rather than in a public issue. Include steps to reproduce and the impact you expect.

## Scope and design

The game server treats every client message as untrusted:

- Origins are restricted to the configured web app (`CLIENT_ORIGIN`), and messages are capped at 16 KB.
- Every event passes a per-connection rate limit and a payload parser before reaching game logic.
- Session tokens are random 256-bit values that are only ever sent to their owner.
- Room state is serialized per player, so hidden words and custom word lists never reach other clients.

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md#security-model) for details. There are no accounts, and no personal data is stored; chat lives only in memory while a room exists.
