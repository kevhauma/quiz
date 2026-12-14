-- The public question pool (documentation/public-pool/plan.md). question = { text, options: [{ text, answer? }], image? },
-- a quiz question's content without play settings, answer = 'right' | 'partial' (none is wrong); tags = a JSON array of lowercase strings.
-- Deleting the account nulls submitter_id; the account deletion deletes its pending and rejected rows itself.
create table pool_questions (
  id integer primary key,
  submitter_id integer references users(id) on delete set null,
  question text not null,
  tags text not null default '[]',
  status text not null check (status in ('pending', 'approved', 'rejected')),
  reason text,
  created_at integer not null
);
create index pool_questions_status on pool_questions(status, created_at);
create index pool_questions_submitter on pool_questions(submitter_id);
