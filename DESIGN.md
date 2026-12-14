# Quiz: design document

The game's look is **Broadway**: a Saturday-night variety show on a velvet stage, with a gold proscenium, a sign ringed with chasing bulbs, and every answer its own lit sign. Part 1 is the foundation every screen follows, and Part 2 is Broadway itself.

Mockup: open `design/broadway.html` in a browser. It shows question 4 of 10 four ways: the TV in PC control, the TV reveal with the scoreboard in phone control, the player's phone while answering (tap to change the pick), and the player's phone at the reveal. "Replay reveal" reruns both reveal animations.

---

## Part 1: Foundation

### The scene

A group in a living room in the evening, lights low. The TV is about 3 m away and everyone has a phone in hand. That scene decides three things:

- **Dark grounds** on every game screen. A bright screen glares in a dim room, and coloured light reads best against dark.
- **TV type is sized for 3 m.** The TV is designed as a fixed 16:9 canvas that scales as one unit, like a console game, so sizes are given as a share of screen width. On a 1920 px TV: question ≥ 2.7% (≈ 52 px), options ≥ 2% (≈ 40 px), names and scores ≥ 1.4% (≈ 27 px). Nothing the room needs to read goes below that.
- **The phone is for one-handed tapping.** Answer buttons fill the width, are at least 56 px tall, and scroll when there are many.

### What we take from Buzz!, and what we leave

We take the feeling of a PS2-era TV quiz show: the screen is a studio set, answers are big colour-coded panels, the contestants are on screen all the time with their scores, and the host builds tension before the reveal.

We leave everything that belongs to Sony: the Buzz! name and logo, the host character, the contestant characters, the buzzer controller's look, the music and sound effects. The mockup contains none of these.

### Option identity (fixed in PRODUCT.md)

- Options are numbered 1–16. The **number is the identity**, and colour is the second signal, never the only one.
- 8 colour roles cycle: `c1` blue, `c2` orange, `c3` green, `c4` yellow, `c5` red, `c6` purple, `c7` pink, `c8` teal. Option 9 is blue again, and so on. Broadway sets the hex values (Part 2), but the order never changes.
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
- How it's built: rows are absolutely positioned at `top: calc(var(--b) * var(--rh))` and switch to `var(--a)` when the board settles, so the reorder is one class change. Totals use a registered `@property --n` integer counter. See `design/broadway.html`.

### Scoreboard row

Rank · avatar · nickname · +N this question · total · ▲/▼ change. Tied players share a rank and are listed by nickname (the mock data has a tie at rank 5: Sem and Yuki). The ▲/▼ arrows are drawn icons, not text glyphs. The phone shows the same list with the player's own row highlighted.

### Host controls (PC control)

A slim bar along the bottom of the TV: quiz title · answered meter ("6 of 8 answered") · **End room** (secondary) · the phase's primary action (**Close question** / **Next** / **Podium**) with its keyboard shortcut (Space). The bar stays on the dark ground so it never competes with the answers.

### Avatars

The 16 shipped placeholders are coloured circles with a number. Broadway frames them as bulb-ringed mirrors. The frame is square or round so owner art at 256×256 or larger drops in without cropping.

### States to draw

- Answered / not answered (no hint of *which* option was picked)
- Player reconnecting: avatar dimmed with a small "reconnecting" label. Their seat is kept
- No host connected: the TV shows "Waiting for the host" over the current phase
- 16 options, 16 players, a 100-character option text, and a 300-character question (shrinks one step, then wraps to three lines at most)
- Empty or negative totals (a total can go below 0)

### Accessibility and browser surfaces

Body text contrast ≥ 4.5:1, large text ≥ 3:1. Focus rings are white and offset on every control. Phone targets are ≥ 48 px. Text selection, scrollbars and the caret are themed from the palette. Colour is never the only signal (option numbers, ▲/▼ shapes, the + and − signs).

### Light is the material

On the game screens, glow, spotlight washes, bulb halos and stage haze are allowed, because a TV studio is made of light. The rule: glow only comes from something that would emit light on a real set (a lamp, an LED edge, a lit panel). It never comes from a card, an input or text. Home and the quizmaster screens (My quizzes, Editor, Account, Privacy) stand on the same stage as the game (Part 2, Work screens), but their work areas stay calm enough to read and type in.

### Implementation notes

- Fonts: the mockups load Google Fonts. **The real app self-hosts its fonts**, because PRODUCT.md promises no tracking and the Google Fonts CDN exposes each visitor's IP address.
- Tokens become CSS custom properties fed into Tailwind's theme. The TV canvas is a `container-type: inline-size` box sized in `cqw`, with an inner layer carrying `font-size: 1cqw`. (A `cqw` value set on the container itself resolves against the viewport, a trap we hit in the mockups.)
- The answered meter counts `players[].answered` from the room view, which already carries whether (never what) each player answered. The reveal view also carries each option's pickers (their avatars), so signs can show them.

---

## Part 2: Broadway

Everything here is drawn in `design/broadway.html`; its `<style>` block is the reference for anything this section leaves out.

### The set

- **Proscenium** on every game screen: a dark valance with a row of gold scallops, fluted gold pilasters down both sides (each carrying a column of bulbs in a dark slot; `SideLights.tsx`, one canvas per pilaster. During a question the columns are an answer meter: they fill from the floor with the share of players who have answered, the top bulb shimmering, and flash 4 times when the question closes. The rest of the time, and on the work screens, a soft band of light swells up them every 3 s), tied-back velvet drapes, and a plank stage floor with footlights.
- **Ground:** pleated velvet (`#3e0610 → #741020 → #8a1726 → #4a0812`, a 5% width repeat), darkened at the sides, with a warm wash behind the sign.
- **The sign** hangs on two gold chains: a gold frame ringed with bulbs that chase, a deep red face, and the question in Alfa Slab One. A gold plaque under it reads "Question 4 of 10".

### Question (TV)

- **Answer signs**, two columns of 6% width rows: a face in the option colour (lighter at the top, darker at the bottom), a 1% gold frame, and a rail of bulbs along its top and bottom edges. The number sits in a cream disc with a dark gold ring. Text is Alfa Slab One in caps, in the colour's ink token.
- **The cast** stands along the stage edge: one round mirror per player, with a dotted ring of bulbs that lights when they've answered (no hint of which option). Names are in Josefin Sans caps.
- **Host bar** (PC control): a dark strip along the bottom. Quiz title in gold, "6 of 8 have answered", **End room** outlined, and **Close question** in a gold button with its Space shortcut.

### Reveal (TV)

The layout shifts: the sign shrinks, the answers stack in one column on the left, and the inner stage opens on the right. The timing is Part 1's.

| t (ms) | Broadway |
|---|---|
| 250 | Zero-point signs lose their bulbs and drop into the dark (grayscale 80%, brightness 42%). Scoring signs step forward 3% and their bulbs flash 4 times. The big sign's ring flashes 4 times, then starts chasing again. A gold seal (22-point star, tilted −14°) thumps onto each scoring sign from 2.2× scale with "+N", red with white text for "−N". Pickers' avatars and the count appear on each sign |
| 1300 | The house curtain in front of the standings parts: two velvet halves with a gold fringe bunch to 10% at the sides (1 s) |
| 2400 | Rows re-sort, totals count up, and "+N" and ▲/▼ fade in |

- **The standings** sit in their own bulb-ringed gold frame. Each row: gold rank disc · avatar · name · +N this question · total in Alfa Slab · ▲/▼. Gains are gold, losses salmon, zero dim.

### Phone

- **Answering:** the gold player pill (avatar, name, score) at the top, the question in a small bulb-ringed sign, then one scrolling column of answer signs. **Only the sign you picked has its bulbs lit.** The others' bulbs sit at 18%. The pick also gets a cream outer ring and a check. A tap moves the light.
- **Reveal:** your sign with its seal, then Total and Rank with ▲/▼, then the standings in a bulb frame with your row filled in gold.

### Work screens (home and quizmaster)

Home, My quizzes, Editor, Account and Privacy stand on the full stage at page scale (`.wk` in `broadway.css`, sized in rem rather than cqw so the page can scroll and reflow): pleated velvet, a valance with gold scallops that holds the nav, and a plank floor with footlights as the footer. At 72rem and wider, gold pilasters with their swelling bulbs and tied-back drapes are fixed to the viewport, so the page scrolls between them. Each page title hangs in a sign on two chains with chasing bulbs.

- **Home:** a marquee sign reading "Quiz", then the box office: a notched cream admit-one ticket where you type the room code on a dark sign face and press a dark Join button. Below it, the host's way in.
- **My quizzes:** the running room is a sign whose bulbs always chase. Each quiz is its own sign. Its bulbs sit unlit and light up when you hover it or focus inside it.
- **Editor:** a preview of the stage. The quiz title is typed straight into the hanging sign, and the page title moves to the plaque under it. Each question is a dark panel with a gold "Question N" plaque and round icon tools sitting on its top edge. The question text is written in a sign face. Each option row is its answer sign (same colour, number chip and Alfa Slab caps as on the TV), and its points sit in the seal it gets at the reveal: gold, red for a penalty, an empty dark star for zero. The sign you're editing lights its bulb rails and gets a cream ring, like the picked sign on a phone. The host bar is docked to the bottom.
- Account and Privacy put their text in a dark panel on the velvet.
- Text in the work areas is Josefin Sans in sentence case; buttons, labels and meta are tracked caps.

### Motion and reduced motion

- Always running: the sign's chase and the pilaster swell (the answer meter during a question). With `prefers-reduced-motion` the pilaster bulbs hold a steady glow, and the meter fills without shimmer or flash. Everything else moves only at Close.
- With `prefers-reduced-motion`: no chase and no flashing, all bulbs steady, and the reveal jumps to its end state.

## Colors

| Token | Value | Use |
|---|---|---|
| `c1–c8` | `#2d6fe0 #f07d14 #2aa84a #f2c40c #e2283c #8a4ce0 #e8509e #12a99c` | Option faces |
| `i1–i8` | `#fff #2a1000 #03240e #2e2200 #fff #fff #3a0420 #00302b` | Text on each face (white on blue, red, purple; dark tints on the rest) |
| `ink` / `ink-dim` | `#fff3d9` / `#e3b9a0` | Text on velvet |
| `gold` / `gold-lt` / `gold-dk` | `#eab54e` / `#ffe39a` / `#8f5f17` | Frames, plaque, buttons, rank discs |
| `bulb` | `#fff6d0`, halo `rgba(255,214,120,.55)`, glow `#ffd36b` | Every bulb |
| `tink` | `#3a0a10` | Text on gold and on cream discs |
| `face` | `#6a0f1d → #2c050b` | Sign and board faces |
| `good` / `bad` | `#9cf28a` / `#ff8a7a` | ▲ and gains / ▼ and losses on velvet |
| Seal | gold `#fff1b8 → #eab54e → #8f5f17`; penalty `#ff9a8e → #c71f30 → #7a0a16` | Points stamps |

- **Selection, scrollbars, caret:** gold `#ffe39a` on `#3a0a10`, gold thumb.

## Typography

Alfa Slab One for the question, answers, numbers, totals and seals. Josefin Sans 600/700 in tracked caps (0.06–0.14em) for names, labels, the plaque, the bar and the phone's small text. TV sizes are those in Part 1, one step larger for the question (3.2% of width) and answers (2.3%).

## Components

The sign, answer signs, seal, cast, standings and host bar are described screen by screen above (The set, Question, Reveal, Phone, Work screens). The bulbs are shared by all of them:

### Bulbs

The sign has a 2% ring with bulbs spaced evenly along it at 1.25× the ring width (`Bulbs.tsx`, an SVG stroke, so the spacing holds round the corners). They run as a three-circuit chaser, like a real marquee: every third bulb lit, hopping one bulb every 180 ms, each snapping on and cooling over a beat like a filament. Unlit bulbs show as amber glass in a dark socket. The mockup still shows the older conic sweep. Answer rails use a 1.5% pitch and are steady during the question. The phone scales the same bulbs up (5.4% of phone width on the sign).

## Open questions and risks

- **13–16 options** aren't drawn yet. The plan: two columns of compact signs (row height down to the 3.4% floor), a 0.6% frame, and a bulb rail on the top edge only. At the reveal the answers can't fit in one column, so they stay in two compact columns and the standings move beneath them. This needs a mockup.
- **Busy over a long quiz.** Six coloured signs plus chasing bulbs is a lot. If it tires people over 10+ questions, the first thing to cut is the pilaster swell (a steady glow; keep the meter), then the answer rails during the question.
- **TV browser performance.** Bulb glow uses `drop-shadow` filters and masks. Test it on a cheap smart TV or stick browser. The fallback is bulbs without the glow filter.
- **Long text.** A 100-character answer in Alfa Slab caps needs two lines and a smaller step. Check it at 16 options.

---

## Next

Implemented in the app: `src/client/broadway.css` (ported from the mockup), tokens in `src/client/index.css`, fonts self-hosted through Fontsource. Still open:

1. Mock 16 players at the reveal properly. The TV board switches to two columns over 8 players and drops the avatar and +N to fit, so long names truncate early.
2. Long text: a 300-character question is clamped to three lines on the TV (the phone shows it in full), and a 100-character answer is clamped to two.
3. Test on a cheap smart TV or stick browser (see the performance risk above).
