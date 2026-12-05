-- Quiz-wide settings as JSON; '{}' means every default (see DEFAULT_SETTINGS in src/server/game/room.ts).
-- settings = { timer: seconds | null, closeOnTimeout, closeOnAllAnswered }
alter table quizzes add column settings text not null default '{}';
