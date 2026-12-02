create table users (
  id integer primary key,
  discord_id text not null unique,
  display_name text not null,
  created_at integer not null
);

-- Keyed by the SHA-256 of the session token; the raw token only lives in the cookie.
create table sessions (
  token_hash text primary key,
  user_id integer not null references users(id) on delete cascade,
  expires_at integer not null
);
create index sessions_user on sessions(user_id);

-- questions = [{ text, options: [{ text, points }] }]
create table quizzes (
  id integer primary key,
  owner_id integer not null references users(id) on delete cascade,
  title text not null,
  questions text not null,
  updated_at integer not null
);
create index quizzes_owner on quizzes(owner_id);
