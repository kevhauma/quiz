-- Uploaded question pictures, by owner. The file (<sha256>.<ext>) lives in DATA_DIR/images; two owners can share one.
create table images (
  owner_id integer not null references users(id) on delete cascade,
  file text not null,
  created_at integer not null,
  primary key (owner_id, file)
);
create index images_file on images(file);
