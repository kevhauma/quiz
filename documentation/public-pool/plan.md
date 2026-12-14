# Public pool — plan

Designed 2026-12-13 in a grilling session. Built 2026-12-14: `src/server/pool.ts`, `/pool`, the editor's "Add from pool" and `/admin/pool`.

Logged-in users submit questions to a shared pool. After the admin approves them, any quizmaster can copy them into their own quiz.

## Decisions

- **Pick into your own quiz.** The editor gets an "Add from pool" picker that copies questions into the quiz. A copy is independent: later edits or deletes in the pool never touch it. The pool is not a quick-quiz source.
- **Content only.** A pool question has text, 2–16 options and an optional picture (uploaded or an http(s) link). It has no per-question play settings (timer, reveal, shuffle, standings after), so a picked question uses its quiz's defaults.
- **Right, partly right, wrong; no points.** Each option is marked right, partly right or wrong (`answer: "right" | "partial"`, absent for wrong), and at least one must be right. A picked copy scores them 1000, 500 and 0, which the quizmaster can then change.
- **Tags, not categories.** 0–5 optional tags, lowercased. The form suggests tags already in the pool to avoid splits like "geo"/"geography".
- **Every submission is reviewed.** A submission is pending until the admin approves or rejects it.
- **Donated.** Once submitted, the submitter can't edit or withdraw it.
- **Credited in the pool.** Browsing shows "by <display name>", or "deleted user" once that account is gone.
- **Approved questions outlive their submitter.** When an account is deleted, its approved questions stay and their submitter becomes null. Its pending and rejected submissions are deleted with it.
- **Rate limiter only.** The submit endpoint gets a `createLimiter`. There is no cap on pending submissions.

## Pool page (`/pool`)

Linked from the Quizzes page. Logged-in users only.

- **Submit a question:** a standalone form with the question text, options marked right, partly right or wrong, a picture and tags. It reuses the editor's option and picture components. On success it says "Sent for review".
- **My submissions:** a read-only list of the user's submissions with their status: pending, approved or rejected. A rejected one shows the admin's reason and can be dismissed (deleted). To try again, the user fills the form again.

## Editor picker

- "Add from pool" opens a picker over approved questions: one search box over the question and option text, a tag filter, newest first. Each entry shows its submitter's credit.
- A picked question is appended to the quiz as a copy, and the quizmaster edits it like any other question.

## Admin

A review queue in the existing admin area (`requireAdmin`):

- **Pending:** edit (text, options and their marks, picture, tags), approve, or reject with a reason.
- **Any pool question:** delete, approved ones included. Copies already in quizzes stay.

## Server

- A new table, e.g. `pool_questions`: `submitter_id` (nullable, `on delete set null`), `question` (JSON in the same shape as a quiz question), `tags`, `status` (pending / approved / rejected), `reason`, `created_at`. When an account is deleted, its pending and rejected rows are deleted explicitly, because the foreign key only nulls `submitter_id`.
- Submission and admin edits are checked with the question part of `QuizInput` (export the question schema and reuse it), plus a tags schema.
- The submitter's display name is joined from `users` on read and never copied into the row, so deleting the account removes it.
- **Pictures** (today a picture lives only while an `images` row owns it, see `src/server/images.ts`):
  - `cleanupImages` must also count the owner's pool submissions as using their pictures, or a submitted picture is dropped on the submitter's next quiz save.
  - `sweepImages` must keep files any pool question points to, so an approved question keeps its picture after its submitter is deleted.
  - Picking a question with an uploaded picture adds an `images` row for the picker (as an upload does), so the copy keeps its picture after the pool question is deleted.
- Privacy page: say that approved pool questions are kept after account deletion, without the name.

## Out of scope

A pool source in quick quiz, categories, play settings on pool questions, editing or withdrawing a submission, resubmitting a rejected one, a cap on pending submissions, ratings or reports, duplicate detection, and notifying the submitter outside the "My submissions" list.
