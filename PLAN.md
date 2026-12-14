# Quiz — plan

## Concepts

- **Quiz**: owned by one quizmaster and private to them. It has a title, settings and an ordered list of questions.
- **Question**: text plus 2–16 options. Each option has text and points (integer, −1000…1000). Any number of options can score points.
- **Room**: one live run of a quiz, held in server memory only. When it starts, it takes a copy of the quiz, so editing the quiz during a game changes nothing. Each quizmaster can have one live room at a time. Starting a second one asks "End your running room?".
- **Player**: nickname plus avatar, valid for one room only. It is deleted when the room ends.

## Game flow

Phases: `lobby → [picture] → question → reveal → [standings] → ([picture] → question → reveal → [standings])… → podium → ended`. `picture` only opens a question with a picture (Pictures below), and `standings` only follows a question with a checkpoint (Standings below).

| Host action | From | To |
|---|---|---|
| Start (≥1 player) | lobby | question 1 (or its picture step). The room locks, so nobody new can join. |
| Next | picture | the question: answers open and its timer starts |
| Close | question | reveal: scoring options are highlighted with their points, picks per option are shown (pickers' avatars, or one anonymous bar split by answer), and the scoreboard slides in from the side |
| Next | reveal | the standings if a checkpoint follows, the next question (its picture step, or answers open right away), or the podium after the last question |
| Next | standings | next question (or its picture step) |
| End room | any | ended. Everyone is disconnected and nothing is kept. |

- The quizmaster moves every step by hand, unless the quiz closes questions by itself (Timer below). No speed bonus.
- A player's last pick before Close is their answer. Not answering scores 0.
- **Scoreboard**: total points, "+N" and ▲/▼ rank change since the last standings shown, and rows that slide into their new position. Ties share a rank and are ordered by nickname. On the phone, the same list is shown with the player's own row highlighted.
- **Podium**: the top 3 large, the rest listed. The host gets "Play again", which opens a new room with the same quiz, so players have to rejoin.
- **Reconnects**: a player keeps a device token in localStorage, so refreshing or rejoining puts them back in the same seat, even after the room has locked. The host reconnects through their session.
- If no host is connected for 30 minutes, the room ends.

## Control modes (chosen at Start, can be switched from the host's menu)

- **PC control**: the TV display page shows the host controls along the bottom. One device does everything.
- **Phone control**: the display page has no controls. It shows a QR code once, for the quizmaster's phone, and the phone becomes the remote.
- The display URL carries an unguessable token, so a player can't open it to peek at the reveal.

## Join

- Room code: 6 characters from an alphabet without look-alikes (no 0/O, 1/I/L).
- The lobby on the TV shows the code, a QR code linking to `/join/CODE`, and the joined players with their avatars.
- Joining needs a nickname (1–20 characters, unique in the room) and an avatar. Each avatar can be used by one player per room, and taken avatars are greyed out.
- At most 16 players.

## Avatars

- Square SVG or PNG files in `public/avatars/`, read at startup. Every file becomes an avatar.
- If there are fewer than 16 files, the server refuses to start and says why.
- Ships with 16 placeholders (a coloured circle with a number) for the owner to replace with their own art (≥256×256, or SVG).

## Options display

Numbered 1–16 with 8 colours cycling (1 and 9 share a colour). The TV shows the question and every option. The phone shows the question and a scrollable list of full-width option buttons.

## Data model (SQLite)

```
users     id, discord_id (unique), display_name, created_at
sessions  token, user_id, expires_at
quizzes   id, owner_id, title, settings (JSON), questions (JSON), updated_at
          settings  = { timer, closeOnTimeout, closeOnAllAnswered, hideStandings }
          questions = [{ text, options: [{ text, points }], timer?, standingsAfter?, reveal?, image?: { src, small? } }]
images    owner_id, file, created_at      (file = <sha256>.<ext> in DATA_DIR/images)
pool_questions  id, submitter_id (null once deleted), question (JSON), tags (JSON), status, reason, created_at
          question = { text, options: [{ text, answer?: right | partial }], image? }; status = pending | approved | rejected
```

- Live rooms are never written to the database.
- Deleting the account deletes the user's sessions, quizzes, results, uploaded pictures, and pending and rejected pool submissions. Approved pool questions stay, without a submitter (documentation/public-pool/plan.md).

## Validation (on Save, server-side with zod)

- Title: 1–100 characters. 1–100 questions per quiz, at most 100 quizzes per account.
- Question text: 1–300 characters. 2–16 options, each with text of 1–100 characters and integer points from −1000 to 1000.
- No rule that some option must score more than 0.
- Timer lengths (quiz default and per question): whole seconds, 10–600.
- Picture: an uploaded `/images/<sha256>.<ext>` path or an `http(s)` link of at most 2000 characters. Uploads: PNG, JPEG, GIF, WebP or AVIF by content, at most 80 MB.

## Auth

- Discord OAuth only (authorization code flow with plain `fetch`, no auth library). It stores the Discord ID and display name.
- The session token goes in an httpOnly, Secure, SameSite=Lax cookie.

## Screens

1. **Landing**: "Log in with Discord" and "Join a game" (code input)
2. **My quizzes**: list, new, edit, delete, Start
3. **Quiz editor**: title, quiz settings (timer, close toggles, hide leaderboard at reveal). Per question: text, options (add/remove up to 16, text + points), picture (upload or link), timer override, reveal as avatars or bars, ↑/↓, duplicate, delete. "+ checkpoint" between questions. One Save button.
4. **Account**: log out, delete account, link to the privacy page
5. **Privacy**: what is stored (Discord ID, name, quizzes, pictures, results), what picture links expose, and how to delete it
6. **Display (TV)**: lobby → [picture] → question → reveal (+ scoreboard unless hidden) → [standings] → podium. Controls appear only in PC mode.
7. **Host remote (phone)**: the same controls, plus a mini view of the current phase (timer, picture thumbnail)
8. **Player**: join (nickname + avatar) → waiting → ["Look at the screen"] → answer → reveal (+ scoreboard unless hidden) → [standings] → podium

## Abuse limits

- Rate limit: join attempts only, about 10 per minute per IP, using a small in-memory helper of our own. Behind the tunnel, the real IP comes from the header the tunnel sets.
- Hard caps: 16 players per room, 1 live room per quizmaster, and the quiz limits above.

## Config

`.env`: `PUBLIC_URL`, `PORT`, `DISCORD_CLIENT_ID`, `DISCORD_CLIENT_SECRET`. The Discord redirect URI is `${PUBLIC_URL}/auth/discord/callback`.

## Run

- `npm run dev` for development, `npm run build && npm start` in production.
- `deploy/quiz.service`: an example systemd unit that runs `npm start` as a dedicated user.

## Tests

vitest on the core game logic only: the room's step-by-step flow and scoring/ranking (including ties).

## Out of scope (v1)

Other question types, speed bonuses, pausing or adding time, pictures on options, teams, late joiners, kicking players, sharing or publishing quizzes, import/export, saved game history, paid plans, Docker, translations.

## Feedback to pick up (2026-12-03)

From playtesting. Not started. Check each against DESIGN.md before building: the answered lights never show *which* option was picked, no Buzz! sounds, and reduced motion is respected.

- **Unanswered players:** make it clearer who hasn't answered yet, and ask the host to confirm before closing a question that not everyone has answered.
- **Podium:** animate the podium reveal.
- **Reactions after answering:** once you've answered, react while you wait, for example boo or applause sounds, or sending emojis.
- **Sounds:** game sounds in general.

## Next features (designed 2026-12-05)

Agreed in a design session. All four shipped (2026-12-05). When each one ships, update the lines above that it changes (Game flow "No timers", Data model, Validation, Screens, Out of scope) and PRODUCT.md "Text only in questions". Suggested build order: timer, standings, graph reveal, pictures.

### Timer

- **Quiz setting:** a timer length in whole seconds, 10–600, off by default.
- **Per question:** overrides the length only: "quiz default", "N seconds" or "no timer".
- **Two separate quiz toggles:**
  - **Close when time runs out.**
  - **Close when everyone has answered.** Everyone means every player, connected or not, so a player who dropped off blocks it and the host closes by hand. When the last player answers, a fixed 3s countdown runs, shown as a loader that fills. Players can still change their pick during it, but changes don't restart it.
- If both toggles are on, whichever fires first closes the question.
- With "close when time runs out" off, the timer is decoration: at 0 it shows "Time's up" and answers stay open.
- The host can always close by hand. No pausing, no adding time, no speed bonus.
- The server holds the deadline. Screens count down from it, so a reload or reconnect shows the right time left.
- The timer shows on the TV (seconds, plus a bar across the top of the screen that fills left to right), the phones, the remote and the PC host bar.

### Standings

- **Quiz setting "hide leaderboard at reveal"**, off by default.
  - Off: the reveal shows answers and standings side by side, as today.
  - On: the reveal shows only the answers, full width. Phones show only right/wrong and "+N" for the question.
- **Checkpoints:** the editor offers "+ checkpoint" between questions, in both modes, but never after the last question (the podium follows). After the reveal of the question before a checkpoint, Next goes to a new `standings` phase: full-screen standings on the TV, the standings with your own row highlighted on phones. Next again goes to the following question.
- Stored as a `standingsAfter` flag on the question before the checkpoint, so question numbering doesn't change.
- "+N" and ▲/▼ count from the last standings that were shown, so moves made while the board was hidden still appear.
- No live toggle for the host. It is a quiz setting only.

### Pictures

- One optional picture per question, never on options. Added by upload or by `http(s)` URL.
- **Uploads:**
  - Logged-in users only. Images only (GIF included). SVG is refused because it can carry scripts, and the type is checked by file content, not by name.
  - Up to 80 MB per upload, with no per-user cap. Accepted risk: on a public instance, any user can fill the disk.
  - Before uploading, the browser makes a copy with a 1920px longest side, so the server stores the original plus that copy. GIFs and URL images have one version.
  - Served from `/images/<content-hash>.<ext>`.
- **TV:**
  - Uses the original only.
  - Every picture question opens with a fullscreen picture step. Answers aren't open, phones say "Look at the screen", and no timer runs.
  - Next opens the normal question screen with the picture, where answers open and the timer starts.
  - Fullscreen and small switch with a smooth resize transition.
  - The TV preloads the next question's picture during the current reveal.
- **Host:** a "Fullscreen picture" button during the question and the reveal, on the remote and the PC host bar. It only changes the TV view, never answers or the timer. The remote also shows the timer and a thumbnail of the picture.
- **Phone:** shows the 1920px copy above the answers. Tapping it goes fullscreen and loads the original.
- **Cleanup:** on every quiz save or delete, the user's images that no quiz, saved result or pool submission of theirs points to are removed. A file stays on disk while any pool question points to it.

### Graph reveal

- Set per question: "Reveal: avatars / bars", default avatars.
- Bars: one bar split by answer, each part in its option's colour with its number and percent of the answers (`| 25% | 50% | 25% |`). No points graphics at this reveal: no seals, nothing dimmed.
- Fully anonymous: for that question the server sends no pickers to anyone, the remote included. Each phone still sees its own pick and "+N".

### Storage

- A migration adds the quiz settings. The results snapshot stores them too.
