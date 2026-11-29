# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Teens and adults playing with **strangers online**. Most sessions start from Quick Join into a public room with people the player doesn't know; private rooms shared by code or link are secondary. Play is desktop-first (mouse drawing on a large canvas); phones must work, but they aren't the primary device.

## Product Purpose

Doodly is a real-time multiplayer drawing and guessing game. Each turn one player picks a word and draws it on a shared canvas while everyone else races to guess it in chat; faster guesses score more. Success means a stranger lands in a game within seconds, understands what's happening without instructions, and stays for another round.

## Positioning

Doodly competes with long-established, old-school drawing-guessing games on three things they lack:

- **Fair, clean play:** the word can't leak through chat (the drawer and players who have already guessed only see each other, and near-miss guesses are hidden from other guessers). Usernames and chat are profanity-filtered. A refresh or dropped connection keeps your seat.
- **Premium feel:** polish, motion and sound that make the game feel crafted, not like a utility.
- **Instant start:** no account or sign-up. Pick a name and you're in a game with one click, or through a shared link.

## Operating Context

- Players arrive cold from a link or the home page, type a name, and hit Play. Quick Join drops them into the fullest public room or creates one.
- **A round:** the lobby (ready up, the host starts) → the drawer picks from N words → drawing with a countdown and letter hints → a turn-end scoreboard with points gained → the next drawer. After the last turn comes a final scoreboard and back to the lobby.
- **Chat does double duty** as the guess input. Players see system lines (joins, leaves, correct guesses), private "close!" nudges, and insider chat between the drawer and those who already guessed.
- **The host's controls:** room settings (rounds, turn length 30–240s, word choices 1–5, max players 2–12, hints 0–5, custom words or custom only), kick, and returning to the lobby early.
- Sessions are short and social; players are often on a voice call or in a stream at the same time.

## Capabilities and Constraints

- The frontend is Next.js 16 (App Router) + React 19 + Tailwind 4, deployed on Vercel at https://doodly-io.vercel.app. A separate Socket.IO game server runs on Render. The server is authoritative: the client only renders `room-state` and emits events.
- The canvas has a fixed 800×500 internal resolution. Brushes come in a range of colors and sizes (server-validated: 6-digit hex, size 1–40), and there's a clear action. The current toolbar's extra tools (eraser, shapes) aren't implemented yet.
- **Identity:** a username per tab (1–20 characters); there are no accounts, avatars, or persistent profiles.
- **One fixed visual theme** (no light/dark switch). Desktop-first; mobile must work.
- **Sound effects are planned** (correct guess, timer, turn start) and must be easy to mute.
- **Server error codes** (e.g. `USERNAME_TAKEN`, `ROOM_FULL`, `RATE_LIMITED`) must be shown as friendly messages, never raw.
- **Undecided:** vote-kick, avatars, any accounts or persistence.

## Brand Commitments

- **Name:** Doodly. It replaces every "Skribbl"/"Skribble" reference, which belongs to another product and must not appear.
- **Audience tone:** teens and adults. The voice can be playful and irreverent, not childish.
- Existing raster assets in `public/` (logo, tape, paper clips, pins) may be kept only if they fit the new visual world; otherwise they are replaced.

## Evidence on Hand

- A 570+ word bank across 10 categories (`shared/words.ts`).
- No testimonials, player counts, ratings or press exist. Never fabricate live player numbers, room counts or social proof; only show counts the server actually reports.

## Product Principles

1. **Seconds to a game.** Every screen between landing and drawing is friction; collapse it.
2. **Always legible state.** At a glance a player knows who's drawing, how long is left, what they must do now, and how they're doing.
3. **Fairness you can feel.** Make anti-cheat and fairness visible where it reassures (insider chat, hidden near-misses), never noisy.
4. **The canvas is the stage.** Chrome supports the drawing; it never competes with it.
5. **Delight in moments, not everywhere.** Correct guesses, turn reveals and the final podium get the motion and sound; the rest stays calm.

## Accessibility & Inclusion

- Keyboard-operable everywhere outside the canvas itself (chat, word choice, lobby, settings).
- `prefers-reduced-motion` must be respected, and sound has a persistent mute.
- State must never rely on color alone (ready/not ready, guessed, drawer), and text must meet WCAG AA contrast.
