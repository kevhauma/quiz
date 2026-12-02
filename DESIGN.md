# Quiz: design document

Status: **round 3. Studio Night is the chosen world; five directions within it are on the table.** Round 1 narrowed the field to Studio Night, Marquee and On Air, and round 2 picked Studio Night. Part 1 applies whichever direction wins. Part 2 describes the five round 3 directions. Once one is picked, Part 2 shrinks to that one's tokens.

Mockups: open `design/round-3/index.html` in a browser (earlier rounds: `design/round-2/index.html`, `design/index.html`). Each page shows the same moment, question 4 of 10: the TV in PC control, the TV reveal with the scoreboard in phone control, the player's phone while answering (tap to change the pick), and the player's phone at the reveal. "Replay reveal" reruns both reveal animations.

---

## Part 1: Foundation

### The scene

A group in a living room in the evening, lights low. The TV is about 3 m away and everyone has a phone in hand. That scene decides three things:

- **Dark grounds** on every game screen. A bright screen glares in a dim room, and coloured light reads best against dark.
- **TV type is sized for 3 m.** The TV is designed as a fixed 16:9 canvas that scales as one unit, like a console game, so sizes are given as a share of screen width. On a 1920 px TV: question ≥ 2.7% (≈ 52 px), options ≥ 2% (≈ 40 px), names and scores ≥ 1.4% (≈ 27 px). Nothing the room needs to read goes below that.
- **The phone is for one-handed tapping.** Answer buttons fill the width, are at least 56 px tall, and scroll when there are many.

### What we take from Buzz!, and what we leave

We take the feeling of a PS2-era TV quiz show: the screen is a studio set, answers are big colour-coded panels, the contestants are on screen all the time with their scores, and the host builds tension before the reveal.

We leave everything that belongs to Sony: the Buzz! name and logo, the host character, the contestant characters, the buzzer controller's look, the music and sound effects. The mockups contain none of these. The only "Buzz!" on any page is in our own notes ("Closeness to Buzz!").

### Option identity (fixed in PRODUCT.md)

- Options are numbered 1–16. The **number is the identity**, and colour is the second signal, never the only one.
- 8 colour roles cycle: `c1` blue, `c2` orange, `c3` green, `c4` yellow, `c5` red, `c6` purple, `c7` pink, `c8` teal. Option 9 is blue again, and so on. Each direction tunes the hex values in its own palette, but the order never changes.
- When text sits directly on an option colour, it uses that colour's ink token (`i1`–`i8`): white on blue, red and purple, a dark tint of the hue on orange, green, yellow, pink and teal. Light colours never carry white text.
- **Layout by count** (TV): 2–6 options in one column or a 2×3 grid. 7–12 options in two columns. 13–16 options in two columns of 8 compact rows (row height down to 3.4% of width, which is the floor). The phone is always one scrolling column.

### Phases, screen by screen

| Phase | TV (display) | Player phone | Host remote (phone control) |
|---|---|---|---|
| Lobby | Room code very large, QR to `/join/CODE`, 16 seats that fill with avatar + name as people join | Join: nickname + avatar grid, taken avatars greyed out → "You're in" + own avatar | Player count, Start (needs ≥ 1), control-mode choice |
| Question | Question, all options, contestants with an "answered" light, PC bar if PC control | Question + option buttons. The pick stays changeable, with a check on the current one | Mini view + **Close** |
| Reveal | Scoring options light up with their points, zero-point options dim, picks per option shown. Then the scoreboard slides in | Your pick, its points, your new total and rank, the scoreboard with your row highlighted | Mini view + **Next** (or **Podium** after the last question) |
| Podium | Top 3 large, the rest listed. "Play again" in PC control | Your final place | **Play again**, **End room** |
| Ended | "Thanks for playing" for a few seconds, then idle | Same, with a "Join another game" link | Back to My quizzes |

### Reveal choreography (shared timing)

| t (ms) | What happens |
|---|---|
| 0 | Host presses Close |
| 250 | Answers reveal. Scoring options light up and a points tag pops in (+N, or −N in red). Zero-point options dim to about 40%. Pick counts and the pickers' avatars appear on each option |
| 1300 | The scoreboard slides in from the side (0.8 s, ease-out-expo) |
| 2400 | Rows glide to their new positions (0.9 s). Totals count up from the old score (1.1 s). "+N" and ▲/▼ fade in |

- With `prefers-reduced-motion` set, the screen jumps straight to the end state.
- Each direction owns how this looks (stamp, gel pop, wipe, podium flood), never when it happens.
- How it's built: rows are absolutely positioned at `top: calc(var(--b) * var(--rh))` and switch to `var(--a)` when the board settles, so the reorder is one class change. Totals use a registered `@property --n` integer counter. See `design/shared/gallery.css`.

### Scoreboard row

Rank · avatar · nickname · +N this question · total · ▲/▼ change. Tied players share a rank and are listed by nickname (the mock data has a tie at rank 5: Sem and Yuki). The ▲/▼ arrows are drawn icons, not text glyphs. The phone shows the same list with the player's own row highlighted.

### Host controls (PC control)

A slim bar along the bottom of the TV: quiz title · answered meter ("6 of 8 answered") · **End room** (secondary) · the phase's primary action (**Close question** / **Next** / **Podium**) with its keyboard shortcut (Space). The bar stays on the dark ground so it never competes with the answers.

### Avatars

The 16 shipped placeholders are coloured circles with a number. Every direction frames avatars in its own way (a glass plate, a chrome podium head, a bulb-ringed mirror, a bubble, a broadcast card), and the frame is square or round so owner art at 256×256 or larger drops in without cropping.

### States every direction must draw

- Answered / not answered (no hint of *which* option was picked)
- Player reconnecting: avatar dimmed with a small "reconnecting" label. Their seat is kept
- No host connected: the TV shows "Waiting for the host" over the current phase
- 16 options, 16 players, a 100-character option text, and a 300-character question (shrinks one step, then wraps to three lines at most)
- Empty or negative totals (a total can go below 0)

### Accessibility and browser surfaces

Body text contrast ≥ 4.5:1, large text ≥ 3:1. Focus rings are white and offset on every control. Phone targets are ≥ 48 px. Text selection, scrollbars and the caret are themed from each palette. Colour is never the only signal (option numbers, ▲/▼ shapes, the + and − signs).

### Light is the material

On the game screens, glow, spotlight washes, bulb halos and stage haze are allowed, because a TV studio is made of light. The rule: glow only comes from something that would emit light on a real set (a lamp, an LED edge, a lit panel). It never comes from a card, an input or text. The quizmaster screens (My quizzes, Editor, Account, Privacy) are work screens: they take the chosen direction's palette and type, use standard controls, and have no glow.

### Implementation notes

- Fonts: the mockups load Google Fonts. **The real app self-hosts its fonts**, because PRODUCT.md promises no tracking and the Google Fonts CDN exposes each visitor's IP address.
- Tokens become CSS custom properties fed into Tailwind's theme. The TV canvas is a `container-type: inline-size` box sized in `cqw`, with an inner layer carrying `font-size: 1cqw`. (A `cqw` value set on the container itself resolves against the viewport, a trap we hit in the mockups.)
- **One addition to PLAN.md:** the answered meter needs the server to broadcast an *answered count* (not picks) during the question phase. It's cheap, but it isn't in the plan yet.

---

## Part 2: Studio Night, five directions (round 3)

**Studio Night is the chosen world.** Every direction below keeps its structure, built once in `design/round-3/sn.js` and `sn-base.css`:

- a question banner across the top, with the question count on its left;
- numbered answer panels in a column on the left;
- a contestant column on the right that **becomes the scoreboard**: plates during the question, plates lit in each player's pick colour at Close, then the column widens into the standings and re-sorts;
- the stage staircase in the centre, and the host bar along the bottom in PC control.

The directions differ only in rendering, so any of them can be combined with details from another (for example, Studio Now's layout calm with Full Volume's solid answer slabs).

### 1. Full Volume: bolder

- **Answers are solid slabs of colour**, not outlined frames. Each has a glossy top half, a darker 3D bottom edge, a white rim, and a navy number disc with the number in the option colour. Text uses the per-colour ink tokens.
- **The banner runs edge to edge**, with gold rules above and below and a gold question count.
- **The stage lights sweep in the option colours** (pink, blue, yellow, teal), blended with `screen`.
- **The reveal crushes and lifts.** Wrong answers shrink, slide back and go grey (20%). Right answers scale up 5% with a white flash and a white ring. A penalty answer shakes. Points tags are bigger and tilted. Contestant plates flood with *solid* pick colours and pop.
- **Tokens:** `c1–c8 #1f6bff #ff7a00 #12c93a #ffd000 #ff1f3d #9a3dff #ff3fae #00d2c4`, ink `i1–i8 #fff #2a1200 #022a0c #2e2400 #fff #fff #3a0020 #00302c`, gold `#ffd23a`. M PLUS Rounded 1c 900, one size up everywhere.
- **Risk:** the most tiring to look at for 10+ questions. Six solid slabs is the limit before the screen gets busy; at 13–16 options, drop back to outlined frames.

### 2. Studio 2004: older (redone)

Studio Night as a 2004 console game: **low poly, flat lighting, high contrast, chunky, chrome and glossy plastic.**

- **Low-poly set.** The backdrop is a jittered grid of triangles, each filled with one flat colour (no gradient inside a facet), brighter towards the stage. It's generated in the page (about 220 facets, deterministic seed), so it scales to any screen and is not an image file. The beams are flat translucent wedges, the staircase is hard bands, and the truss lamps are faceted diamonds.
- **Flat lighting, high contrast.** No glow, no blur and no soft shadows anywhere. Shading is two or three flat tones per surface, with white or near-black text on saturated plastic.
- **Chunky chamfered frames in faceted chrome.** Every panel has cut corners (an 8-point clip) and a thick chrome border whose bands are hard-stopped at an angle (`#fff / #c7d0dd / #56637a / #eef2f7 / #98a4b8 / #66728a`), so the metal itself looks low poly. A white **shine sweeps across** the banner, the answers (staggered) and the host bar every 6 s.
- **Glossy plastic surfaces.** Inside the chrome, each slab is opaque plastic in its option colour: a lighter top 68%, a darker bottom band, and a hard specular stripe across the top third. Answer numbers sit in chrome hexagons with a dark plastic centre.
- **Type:** Titan One, chunky, with no outlines; dark ink on light plastics (`i1–i8`) for contrast. Arimo Bold for small labels.
- **Reveal:** right answers get a gold chrome frame, nudge right and blink white in hard steps. Wrong answers turn to dull grey plastic. Contestant plates switch to their pick-colour plastic, then back to navy as the column widens into the standings.
- **Kept from the first 2004 take:** the TV-safe margin (everything 7.5% in from the edges). Dropped: scanlines, banded backgrounds and outlined text.
- **Tokens:** `c1–c8 #1e5cff #ff7b00 #14b83c #ffd000 #f0142f #8a2be2 #ff3ea5 #00bfae`, navy plastic `#1f4596 / #132d68`, dull plastic `#5a6680 / #3d475c`, gold plastic `#ffe24a / #dba200`, gold chrome for the selected and correct states.
- **Risk:** the clip-path chamfers rule out soft drop shadows (a clip cuts them off), which suits the flat-lighting brief. With 16 options the frames need to get thinner (`--bw` down to 0.35% of width) so the plastic stays readable.

### 3. Studio Now: modern

- **Today's broadcast build:** an LED-volume backdrop (large soft colour fields drifting slowly), a faint LED-tile grid near the floor, and thin light lines in place of the lit staircase.
- **Flat panels:** 5% white on near-black, 1 px hairlines, a light backdrop blur. Option colour lives in a rounded number tile.
- **Sentence case.** Unbounded (wide, modern) for the question and numbers, Manrope 700 for everything else.
- **The reveal:** right answers fill with their colour from the left (a scaled wipe) and nudge right. Wrong ones fade and blur slightly. Points sit in a white tag.
- **Tokens:** ground `#05070f`, panel `rgba(255,255,255,.055)`, line `rgba(255,255,255,.12)`, `c1–c8 #3d7bff #ff8a3d #34d27a #ffd33d #ff4d6a #9b6bff #ff6fcf #2ad4c8`.
- **Risk:** the least Buzz! of the five. Next to the others it can read as "a nice app" rather than "a game show"; the drifting backdrop does a lot of the work.

### 4. After Dark: cinematic

- **A near-black stage in haze with one warm key light** (`rgb(255,207,134)`) falling on the banner. Film grain (an SVG noise overlay), and staircase edges picked out in thin amber lines.
- **Matte panels** with a warm top rim light. The option colour shows as a strip along the bottom edge and as the number tile.
- **Type:** Archivo at 62–70% width, 800, tracked caps.
- **The reveal is a lighting cue:** the whole stage dims to 45%, wrong answers drop to about 25%, and right answers *snap* on (a hard cut, no fade) with a warm pool of light from above. Points glow in warm outline tags.
- **Risk:** a dark screen in a lit living room loses contrast. Test it on a real TV in daylight; a "lights on" variant may be needed.

### 5. Cel Shaded: cartoon

- **Drawn, not rendered:** thick navy ink outlines (`#0b1640`) on everything, flat two-tone shading (hard stop at 38–40%), hard ink shadows, and a halftone dot backdrop.
- **Type:** Lilita One, white with an ink outline, so it reads on every option colour without per-colour ink.
- **The reveal bounces:** right answers squash and stretch, then get a white ring. Wrong answers sag and tilt. Contestant plates wobble one after another as they flood. Points badges pop in tilted.
- **Tokens:** ground `#2a6ef0 / #1c55cf`, ink `#0b1640`, highlight yellow `#ffd21f`, the round-1 option colours.
- **Risk:** very playful. That suits a party crowd but may feel childish for a pub quiz. The ink outlines are the identity: every new component needs them, or it looks unfinished.

---

## Recommendation

**Full Volume or the new Studio 2004.** Full Volume is the bolder Studio Night and reads best from 3 m. The redone Studio 2004 has the strongest identity in the set: chrome, plastic and facets nobody would mistake for a generic app. It's also the closest to what a PS2 quiz actually looked like. If the colour slabs feel too loud over a whole quiz, Studio Now is the calm fallback in the same structure.

## Next

1. Pick a direction (or a combination; they share one markup file, so mixing is cheap).
2. Draw the remaining screens in it: lobby, podium, host remote, join flow, and the quizmaster screens (palette and type only, standard controls).
3. Add the answered count to PLAN.md's room messages.
4. Self-host the chosen fonts.
