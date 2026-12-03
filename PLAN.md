# Quiz — plan

## Concepts

- **Quiz**: owned by one quizmaster and private to them. It has a title and an ordered list of questions.
- **Question**: text plus 2–16 options. Each option has text and points (integer, −1000…1000). Any number of options can score points.
- **Room**: one live run of a quiz, held in server memory only. When it starts, it takes a copy of the quiz, so editing the quiz during a game changes nothing. Each quizmaster can have one live room at a time. Starting a second one asks "End your running room?".
- **Player**: nickname plus avatar, valid for one room only. It is deleted when the room ends.

## Game flow

Phases: `lobby → question → reveal → (question → reveal)… → podium → ended`

| Host action | From | To |
|---|---|---|
| Start (≥1 player) | lobby | question 1. The room locks, so nobody new can join. |
| Close | question | reveal: scoring options are highlighted with their points, picks per option are shown, and the scoreboard slides in from the side |
| Next | reveal | next question (answers open right away), or the podium after the last question |
| End room | any | ended. Everyone is disconnected and nothing is kept. |

- The quizmaster moves every step by hand. No timers, no speed bonus.
- A player's last pick before Close is their answer. Not answering scores 0.
- **Scoreboard**: total points, "+N" for this question, ▲/▼ rank change, and rows that slide into their new position. Ties share a rank and are ordered by nickname. On the phone, the same list is shown with the player's own row highlighted.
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
quizzes   id, owner_id, title, questions (JSON), updated_at
          questions = [{ text, options: [{ text, points }] }]
```

- Live rooms are never written to the database.
- Deleting the account deletes the user's sessions and quizzes.

## Validation (on Save, server-side with zod)

- Title: 1–100 characters. 1–100 questions per quiz, at most 100 quizzes per account.
- Question text: 1–300 characters. 2–16 options, each with text of 1–100 characters and integer points from −1000 to 1000.
- No rule that some option must score more than 0.

## Auth

- Discord OAuth only (authorization code flow with plain `fetch`, no auth library). It stores the Discord ID and display name.
- The session token goes in an httpOnly, Secure, SameSite=Lax cookie.

## Screens

1. **Landing**: "Log in with Discord" and "Join a game" (code input)
2. **My quizzes**: list, new, edit, delete, Start
3. **Quiz editor**: title. Per question: text, options (add/remove up to 16, text + points), ↑/↓, duplicate, delete. One Save button.
4. **Account**: log out, delete account, link to the privacy page
5. **Privacy**: what is stored (Discord ID, name, quizzes) and how to delete it
6. **Display (TV)**: lobby → question → reveal + scoreboard → podium. Controls appear only in PC mode.
7. **Host remote (phone)**: the same controls, plus a mini view of the current phase
8. **Player**: join (nickname + avatar) → waiting → answer → reveal + scoreboard → podium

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

Other question types, timers and speed bonuses, images in questions, teams, late joiners, kicking players, sharing or publishing quizzes, import/export, saved game history, paid plans, Docker, translations.

## Feedback to pick up (2026-12-03)

From playtesting. Not started. Check each against DESIGN.md before building: the answered lights never show *which* option was picked, no Buzz! sounds, and reduced motion is respected.

- **Unanswered players:** make it clearer who hasn't answered yet, and ask the host to confirm before closing a question that not everyone has answered.
- **Podium:** animate the podium reveal.
- **Reactions after answering:** once you've answered, react while you wait, for example boo or applause sounds, or sending emojis.
- **Sounds:** game sounds in general.
