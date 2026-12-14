# Quick quiz — plan

Designed 2026-12-13 in a grilling session. Built 2026-12-14 on `feat/quick-quiz`.

A quizmaster starts a live game from trivia questions fetched on the spot, without writing or saving a quiz.

## Decisions

- **Live game directly.** No saved quiz, no editor step. The room holds the fetched questions and has no `quizId`.
- **Source: [Open Trivia DB](https://opentdb.com).** Free, no API key. Max 50 questions per call, one call per IP every 5 s.
- **Logged-in quizmasters only.** The existing one-live-room-per-owner rule and its "replace the running room" confirm still apply.
- **No Play again.** A quick-quiz room ends at the podium. To play again, the host starts a new quick quiz.
- **Results are saved and shown.** They're stored in `results` with `quiz_id` null and `quick` = 1 (migration 007; a deleted quiz's games also have `quiz_id` null, so null alone can't tell them apart), and a new "Quick quizzes" history section on the Quizzes page lists them. They're deleted with the account, as results already are.
- **True/false and multiple choice are mixed**, with no type setting. True/false becomes a 2-option question.
- **No repeat avoidance.** Every game is a fresh random draw, with no OpenTDB session token.

## Popup

Opened from a "Quick quiz" button on the Quizzes page:

- **Category:** Any, or one of OpenTDB's 24 categories.
- **Difficulty:** Any / Easy / Medium / Hard.
- **Number of questions:** 1–50, default 10.
- **Points for a correct answer** (only with difficulty Any, whose questions mix difficulties): one slider, step 50, with an easy, medium and hard handle that stay at least a step apart. Default 500 / 750 / 1000. A single difficulty scores every correct answer 1000.
- **Game settings:** the editor's `QuizSettings` panel (timer, close when time runs out, close when everyone has answered, hide leaderboard, reactions), starting from `DEFAULT_SETTINGS`.
- **Control:** phone or PC, as in the existing Start picker.
- The last-used values (category, difficulty, count, points, settings) are remembered in this browser's `localStorage`. Another device starts from the defaults.
- Attribution line: "Questions from Open Trivia DB, CC BY-SA 4.0", linked.

## Server

- A new start endpoint takes the popup values. The server calls OpenTDB (never the browser) with `encode=base64` and decodes the result.
- Mapping: multiple-choice answers are shuffled (True/False stays in that order), the correct one gets its difficulty's points and wrong ones get 0. The title is "Quick quiz · <category>" ("Quick quiz" for Any).
- The mapped quiz goes through the same zod validation as a saved quiz before the room opens.
- OpenTDB errors are shown in the popup:
  - code 1 → "Not enough questions for that category and difficulty, try fewer."
  - code 5 → "Trivia service is busy, try again in a few seconds."
  - network failure or other codes → "Couldn't reach the trivia service."
- The room gets no `quizId` (`Live.quizId` becomes optional). Play again is refused and hidden for these rooms.
- `saveResult` writes `quick` = 1 when the room has no `quizId`.
- A new endpoint lists the owner's results with `quick` = 1, for the history section (reuse `PastGame`). Each entry carries the attribution.

## Out of scope

Checkpoints, editing fetched questions, a question type filter, avoiding repeats, saving a quick quiz as a normal quiz, play-again with fresh questions, and server-side remembered settings.
