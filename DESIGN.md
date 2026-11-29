# Doodly — Design system ("Two Ink")

Doodly is a two-colour risograph print you play in. The drawer prints in fluoro **pink**, guessers print in federal **blue**, and a correct guess is where the two inks overlap: **purple**. Everything below serves that one idea.

Tokens live in `src/app/globals.css` (`@theme inline`). Primitives live in `src/components/ui/`.

## Colour

| Token                     | Value                 | Use                                                                  |
| ------------------------- | --------------------- | -------------------------------------------------------------------- |
| `paper`                   | `#E9EAE5`             | Page ground (cool newsprint), always with the `.halftone` dot screen |
| `panel`                   | `#F4F5F1`             | Cards and panels                                                     |
| `blank`                   | `#FBFBF8`             | Drawing surface, inputs                                              |
| `blue`                    | `#2B4BA8`             | Headings, lines, primary fills, links                                |
| `ink`                     | `#1B2A66`             | Body text                                                            |
| `ink-muted` / `ink-faint` | `#4A5584` / `#5B6690` | Secondary text (both ≥ 4.5:1 on paper)                               |
| `blue-mist`               | `#D5D7E2`             | Tracks, quiet fills; never text                                      |
| `pink`                    | `#FF48B0`             | The drawer's ink, shapes, misregistration layer; **never text**      |
| `pink-deep`               | `#A3165F`             | The rare pink word (close-guess nudge, danger)                       |
| `pink-wash`               | pink at 16%           | The drawer's row, nudge backgrounds                                  |
| `overlap`                 | `#5A2A8C`             | Success: correct guess, ready, winner                                |

**Rules:**

- Pink never carries text.
- Success is always purple.
- State never relies on colour alone: every state chip pairs its ink with an icon and a word.

## Type

- **Display:** Bagel Fat One, always lowercase, set through `<Misprint>`: a blue layer over a pink copy offset by about 0.045em, both multiplied.
- **UI and body:** Figtree, 500–800.
- **Numerals:** tabular for scores and timers.

## Components (`src/components/ui`)

- **Misprint:** two-ink display type. The `animate` prop makes the pink layer drift into register (used for turn-end word reveals and the home headline).
- **Button:** pills.
  - `primary`: blue, with the pink layer printed off register, which shifts on hover and snaps back on press. One per screen.
  - `overlap` (purple confirm), `outline`, `quiet`, `danger`.
- **IconButton:** a round 44px target.
- **Field:** a pill input with a real label; errors are announced and shown in `pink-deep`.
- **Stamp:** state chips:
  - drawing: pink wash and a pencil
  - guessed / ready: purple and a check
  - guessing: blue ring
  - away: faint, with wifi-off
  - host: blue and a crown
  - waiting: dashed
- **Card:** rounded 22px printed card with a soft blue-tinted shadow; optional `tilt`.
- **Notice:** error slip with a thick pink rule. Always shows `friendlyError()` text, never a raw code.
- **SoundToggle:** persistent mute.
- **Icon:** a single authored stroke set (24px grid, 2.2 stroke).

## Shape, depth, motion

- **Shape:** pills for controls, 22px radius for cards and panels, round swatches.
- **Depth:** soft offset shadows tinted blue (`--shadow-card`, `--shadow-panel`). The only hard offset is the pink misregistration on primary buttons, which is the world's grammar, not a shadow.
- **Motion:**
  - Exponential ease-out (`--ease-out-expo`).
  - Signature moments: ink layers registering (`register-in`), the purple pill blooming (`overlap-bloom`), chat lines feeding in (`line-in`), strokes printing on the home page's example round.
  - `prefers-reduced-motion` stops all of it: animations collapse to their end state, and the example round shows finished.

## Sound

Sounds are synthesized with Web Audio (`src/lib/sound.ts`), so there are no files:

- a paper "thunk" plus a major chord for your correct guess
- a soft pop when someone else guesses
- a wobble for a close guess
- ticks in the last 5 seconds
- cues for turn start, turn end and game over

Mute is remembered per device, and audio only starts after the first interaction.

## Layout

- **Desktop:** three columns: players (260px), the canvas (an 8:5 sheet sized to fit the viewport height), and chat (320px).
- **Phones:** the canvas first, then a Chat/Players tab bar.
- **Home:** a split hero (headline and form on the left; the looping example round over the ink circles on the right), then "how a round works".
