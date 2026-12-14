-- Quick-quiz games (questions fetched from Open Trivia DB, no saved quiz). Their quiz_id is null, as is a deleted quiz's.
alter table results add column quick integer not null default 0;
