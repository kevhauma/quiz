# Quiz: design document

Status: **five directions on the table, none chosen yet.** Part 1 applies whichever direction wins. Part 2 describes the five. Once one is picked, Part 2 shrinks to that one's tokens and the rest are deleted.

Mockups: open `design/index.html` in a browser. Each direction page shows the same moment, question 4 of 10, three ways: the TV in PC control, the TV reveal with the scoreboard in phone control, and a player's phone (tap an option to change the pick; "Replay reveal" reruns the reveal animation).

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

## Part 2: The five directions

The directions run from a close homage (5/5) to a loose take (1/5).

### 1. Studio Night: closeness 5/5

**Thesis:** the homage. A night-time studio with glossy navy glass panels, chunky outlined answer frames, a column of contestant plates and a lit staircase centre stage.

| Token | Value | Role |
|---|---|---|
| ground | `#0a1a3c → #030817` | Studio night |
| glass | `#2160a8 / #154383 \| #0c2a5c / #0a2252` | Panels. The hard colour break at 46/52% is the glossy horizon line |
| rim | `#6fd0ff` | Panel edges, answered lamps, ranks |
| ink / ink-dim | `#f2f7ff` / `#a9c1e6` | Text |
| gold | `#ffd75a` (tag gradient `#fff0a8 → #ffc21f`) | Points, primary button |
| c1–c8 | `#2f7bff #ff8a1f #35d04a #ffd21f #ff3b4f #a35bff #ff5fb7 #1fd6c9` | Options |

- **Type:** M PLUS Rounded 1c, 800–900, all caps with slight tracking. Rounded and heavy, like PS2-era quiz type.
- **Signature move:** glass panels with a hard horizon highlight, and answer frames outlined in their colour with a soft emitted glow.
- **Reveal:** scoring panels fill with their colour and a gold capsule pops out of the right edge. Zero-point panels desaturate.
- **Phone:** the same glass language, full-width outlined buttons. The picked one fills with colour and gets a white check disc.
- **Risk:** the closest to the source. It is the most familiar look and the least our own. With 16 players the right column needs two columns of 8 plates.

### 2. Podium Row: closeness 4/5

**Thesis:** the set itself. The question sits on a chrome-framed overhead screen, and the players stand behind a row of podiums. **At Close, every podium face floods with the colour and number of that player's pick**, so "picks per option" becomes part of the set.

| Token | Value | Role |
|---|---|---|
| ground | `#2a0a38 → #17061f → #0e0314` + magenta wash `#d6237f` | Plum studio |
| chrome | `#fdfdff → #c7c7d8 → #75758f → #d9d9e6` | Screen bezel, podiums, primary button |
| amber / amber-dim | `#ffb547` / `#6b4a72` | Name strips (lit when the player has answered), leaderboard |
| ink / ink-dim | `#fff4fb` / `#c9a9d6` | Text |
| c1–c8 | `#2e7cf6 #ff8c1a #2fcf5c #ffd60a #ff3b5c #9d5cff #ff63c3 #19d3c5` | Options, podium floods |

- **Type:** Archivo at its widest (`font-stretch: 125%`), weight 800, for questions. Bungee for names, numbers and scores, like signage.
- **Reveal:** tiles light up and podium faces flood with colour (number + gain). The leaderboard tower slides in from the left while the stage slides right to make room.
- **Phone:** your own podium strip at the top. Answer tiles have a coloured bottom bar, and the picked tile floods with its colour, as your podium will on the TV.
- **Risk:** the most complex layout. With 16 players the podiums need two staggered rows, which shrinks the overhead screen. On the reveal, podium names get small, so the leaderboard has to carry the names.

### 3. Marquee: closeness 3/5

**Thesis:** a Saturday-night variety show. A velvet curtain, a gold marquee sign with chasing bulbs, cream ticket-stub answers with casino-chip numbers.

| Token | Value | Role |
|---|---|---|
| ground | velvet folds `#3e0610 / #741020 / #8a1726` | Curtain |
| gold / gold-lt / gold-dk | `#eab54e` / `#ffe39a` / `#8f5f17` | Sign frame, plaques, stamps, primary button |
| bulb | `#fff6d0` | Chaser bulbs, answered mirrors |
| ticket / tink | `#f7e8c6` / `#3a0a10` | Answer tickets and their ink |
| ink / ink-dim | `#fff3d9` / `#e3b9a0` | Text on velvet |
| c1–c8 | `#2d6fe0 #f07d14 #2aa84a #f2c40c #e2283c #8a4ce0 #e8509e #12a99c` | Chip colours |

- **Type:** Alfa Slab One for the question, numbers and totals. Josefin Sans 700 in tracked caps for answers and labels.
- **Signature move:** bulbs chase around the sign (a rotating conic mask over a dot field). At Close they flash, and gold foil stamps slam onto the scoring tickets.
- **Phone:** a gold name plaque, a mini marquee for the question, ticket buttons. The picked ticket turns gold.
- **Risk:** cream tickets are the brightest thing in a dark room. Their 2.3%-of-width answer type sits on a light ground, so test them on a real TV for glare.

### 4. Jelly: closeness 2/5

**Thesis:** a console menu from around 2002. A deep-blue particle haze with faint orbit rings, glossy gel capsules for answers, floating bubbles for the players.

| Token | Value | Role |
|---|---|---|
| ground | `#0b4d8f → #06305f → #021630` | Deep blue |
| frost | white 20% → 5%, 1cqw backdrop blur, 35% white edge | Question pill, scoreboard, host bar |
| aqua | `#5fdcff` | Count orb, ranks, primary button |
| ink / ink-dim | `#f4fbff` / `#a7c9e6` | Text |
| c1–c8 | `#2a7bff #ff9a1f #3fd35c #ffd51f #ff3d5a #9c55ff #ff6fc6 #1ed8cb` | Gel colours |
| i1–i8 | `#fff #3a1800 #06300f #3a2b00 #fff #fff #3d0526 #003a35` | Ink on each gel |

- **Type:** Nunito 900 for everything you read. Michroma (wide, technical) only for numbers.
- **Signature move:** at Close, wrong answers *drain* to clear glass while scoring ones keep their jelly, pulse, and sprout a points bubble with a springy overshoot.
- **Phone:** gel capsules. The picked one gets a white ring and a check bubble.
- **Risk:** frosted glass and gels are expensive to render on a cheap TV-stick browser. The dark-on-colour ink tokens are mandatory, not optional.

### 5. On Air: closeness 1/5

**Thesis:** a modern broadcast graphics package. A drenched teal ground with one diagonal band, skewed white slabs, a score bug, contestant cards, and wipes instead of fades.

| Token | Value | Role |
|---|---|---|
| ground / band | `#053f39` / `#0a5a50` | Drenched teal, diagonal band |
| slab / ink | `#ffffff` / `#0b1715` | Question and answer slabs, the scoreboard panel |
| gold | `#ffc928` | Rule under the question, score bug, points, primary button |
| on / on-dim | `#eafff9` / `#9fd6cb` | Text on teal and ink |
| c1–c8 | `#2b6ff2 #ff8418 #27c24f #ffd000 #f0354b #8f4ff0 #ff5cb4 #10c6b6` | Number tabs |
| i1–i8 | `#fff #2a1300 #04240c #2e2400 #fff #fff #3a0522 #002e2a` | Ink on each tab |

- **Type:** Big Shoulders Display 900 for the question, numbers and totals. Barlow Semi Condensed 700 in caps for answers and names.
- **Signature move:** everything enters as a hard wipe (`cubic-bezier(.7,0,.2,1)`). Gold points blocks wipe out from the scoring bars, zero-point bars slide back, and the standings panel wipes in from the right.
- **Phone:** a skewed name bar, a white question slab bleeding off the left edge, stacked bars. The picked bar fills with its option colour.
- **Risk:** furthest from Buzz!, so the least nostalgic. Its clarity and speed of reading are the best of the five.

---

## Recommendation

**Build Studio Night, and take one move from Podium Row:** at Close, each contestant plate floods with the colour and number of that player's pick.

Studio Night is closest to the brief, has the simplest layout to scale to 16 options and 16 players (two columns of plates), and its glass panels carry over to the lobby, podium and phone without new ideas. What it lacks is a moment of its own. The plate flood gives the reveal that moment, and it fits a contestant column far more easily than a row of podiums does.

If you'd rather have a look that is clearly yours instead of an homage, On Air is the strongest of the loose takes.

## Next

1. Pick a direction (or the combination above).
2. Draw the remaining screens in it: lobby, podium, host remote, join flow, and the quizmaster screens (palette and type only, standard controls).
3. Add the answered count to PLAN.md's room messages.
4. Self-host the chosen fonts.
