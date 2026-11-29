---
version: 1
slug: "src-app-page-tsx"
primary_target: "src/app/page.tsx"
related_targets: ["src/app/room/[roomCode]/page.tsx"]
---

# Doodly game client (home + room)

**Scope:** the whole player-facing client: the home page (`/`) and the game room (`/room/[code]`) with every phase overlay (lobby, word choice, drawing, turn end, game over) and the host controls (settings, kick).

**Mode:** Experience. The game itself leads. The home page has a Persuade job inside it: a stranger must be playing within seconds.

**Audience, task, constraints:** teens and adults matched with strangers online. Job: type a name, get into a game, then draw or guess. The design is desktop-first with mobile working, one fixed theme, and sound with a persistent mute. Raw server error codes are never shown. Respect reduced motion. State never relies on color alone.

**Memorable moment:** a correct guess. Your blue ink lands on the drawer's pink and the overlap blooms purple, with a soft print "thunk".

**Direction history:** Copy Shop (photocopy zine) was chosen first and built through the home page. The user then switched to Two Ink and asked for it to replace Copy Shop completely.

## Direction contract

THESIS: Doodly is a two-colour risograph print you play in. The drawer prints in fluoro pink, guessers print in federal blue, and a correct guess is where the two inks overlap into purple. It refuses the category default of cartoon blobs, candy gradients and mascots.

OWN-WORLD:
- **Ground:** cool newsprint (#E9EAE5) with a fine blue halftone.
- **Inks:**
  - Federal blue (#2B4BA8 for headings and lines, deep #1B2A66 for body text).
  - Fluoro pink (#FF48B0) for shapes, the drawer's ink and misregistration only, never for text.
  - Overlap purple (#5A2A8C) means success.
- **Type:** Bagel Fat One (chunky lowercase display) over Figtree (UI).
- **Components:** pill and rounded-card shapes; inks multiply where they overlap; display type and primary buttons carry a pink layer printed slightly off register, which shifts on hover.

STORY: A visitor sees a looping example round, types a name and hits play now. In the room they always know who's drawing (pink), how long is left, what to do now and their standing. A correct guess turns their row and chat line purple. Then they play again.

FIRST VIEWPORT: The left 55% holds the headline "draw. guess. gotcha." (~150px Bagel Fat One, blue over an offset pink layer), one sentence explaining the inks, the name pill and the "play now" button at about y=600. The right 45% holds two large multiply circles (pink and blue) bleeding off the edge, with the example-round card tilted over them. Three product facts sit along the bottom.

FORM: The risograph web system, a dealt challenger (competitive; held audience identification). The user switched to it from my assigned grounded candidate 5 of 7. Raises kept from the round:
- **from tensegrity:** a strict state vocabulary (drawing, guessing, guessed, away), each state with its own shape and icon.
- **from darkroom:** the turn-end word reveal, with inks registering into place.

seed:0b8d046bb2c13c18

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
