# Free answer — plan

Designed 2026-12-15 in a grilling session. Implemented 2026-12-16.

A question type where players type their own answer, everyone votes on the answers, and the quizmaster picks the winners.

## Decisions

- **Per-question type.** The question card gets a "Choices / Free answer" toggle. A free question has no `options`. It has:
  - `prizes: number[]`: points for 1st, 2nd, 3rd… The length is the top N. Default `[3, 2, 1]`.
  - `penalty: number`: points taken off a penalised answer. Default 2. 0 means no penalty button.
  - `votes: 1 | "prizes"`: one vote per player, or one per prize.
- **Shuffle and "reveal as bars" are hidden** for free questions. Picture and timer still apply.
- **Votes never score.** Only the quizmaster's places and penalties change scores.
- **The quizmaster decides.** Votes only inform the pick.
- **Duplicate answers stay separate.** No merging of "paris" and "Paris".
- **Scores can go negative.**
- **History stores no answers.** Past games keep the quiz snapshot, so `PastGame` shows a free question with its prizes and penalty only. Choice picks aren't stored either.

## Flow

`question` → close → **`vote`** (new phase) → confirm → `reveal` → standings as usual.

### question

- Players type up to 80 characters, trimmed. The answer can be edited until close (the last one counts, as with picks). A blank answer is no answer.
- The timer and "close when everyone has answered" work as they do today.
- Closing with zero answers skips `vote` and goes straight to `reveal`, which shows "No answers".

### vote

- Answers are shuffled once at close and shown anonymously, in the same order on the TV, phones and remote. No timer.
- **Voting:** everyone can vote, including players who didn't answer. Rules:
  - Never on your own answer, which the phone marks "yours".
  - At most one vote per answer, and all votes count the same.
  - The cap is `min(N, other answers)`, where N is 1 or the number of prizes.
  - Votes can change until the quizmaster confirms.
- **Counts:** only the quizmaster sees the vote counts. That's the remote in phone control, and the TV in PC control (accepted).
- **Picking:** each answer has one stamp button. Each tap steps it through the places no other answer holds, then X (the penalty, if there is one), then back to nothing. Places are never shared. The stamps show only 1st, 2nd, 3rd… (gold, silver, bronze, grey after that) or X, without points. "Confirm" moves to `reveal`, and confirming with fewer winners than prizes (even zero) is fine. Unused prizes aren't awarded.
- **Penalty:** a penalised answer is stamped X only on the quizmaster's screen (the TV in PC control, the remote in phone control). Nobody else sees it before the reveal, and it can still be voted for. A penalty and a place exclude each other. The quizmaster can undo a penalty until confirm.

### reveal

- Every answer is shown with its author and vote count.
- Winners come first, with place and points.
- Penalised answers show their text, author and −penalty.
- Gains flow into standings and `you.gain` as usual.

## Touch points

- `src/shared/protocol.ts`:
  - The `vote` phase.
  - The free question shape, and its validation in the server's zod schema.
  - `View` fields for the answers, votes, places and penalties.
  - Client messages: `answer`, `vote`, and host judge (the stamp button) / confirm.
- `src/server/game/room.ts`:
  - The answer, vote, place and penalty steps, with tests in `room.test.ts`.
  - `close` goes to `vote`, or to `reveal` when nothing was answered.
  - Scoring moves to confirm for free questions.
- Every `Phase` switch in display, player and remote needs a `vote` case.
- Editor: the type toggle, a prize list, penalty and votes settings.
- `PastGame` renders a question without options.

## Out of scope

Merging duplicates, ranked votes, points for voters, a vote-phase timer, a "use the vote order" shortcut, and storing answers in history.
