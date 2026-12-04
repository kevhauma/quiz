-- Final standings of each finished game, with the quiz as it was played, so later edits never touch history.
-- quiz = { title, questions: [{ text, options: [{ text, points }] }] }; standings = [{ rank, nickname, avatar, score }]
create table results (
  id integer primary key,
  quiz_id integer references quizzes(id) on delete set null,
  owner_id integer not null references users(id) on delete cascade,
  quiz text not null,
  standings text not null,
  played_at integer not null
);
create index results_quiz on results(quiz_id);
