import Database from "better-sqlite3";
import { mkdirSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { config } from "./env.ts";

// Applies every migrations/NNN-name.sql numbered above PRAGMA user_version, in order, each in its own transaction
// together with its user_version bump. A failing migration rolls back and throws, so startup aborts.
const migrate = (connection: Database.Database, dir = "migrations") => {
  const current = connection.pragma("user_version", { simple: true }) as number;
  readdirSync(dir)
    .filter((file) => /^\d+-.+\.sql$/.test(file))
    .map((file) => ({ file, version: Number.parseInt(file, 10) }))
    .filter(({ version }) => version > current)
    .toSorted((a, b) => a.version - b.version)
    .forEach(({ file, version }) =>
      connection.transaction(() => {
        connection.exec(readFileSync(join(dir, file), "utf8"));
        connection.pragma(`user_version = ${version}`);
      })(),
    );
};

let connection: Database.Database | undefined;

// One connection per process, opened on first use. better-sqlite3 is synchronous, so sharing it is safe.
export const db = (): Database.Database => {
  if (connection) return connection;
  mkdirSync(config.dataDir, { recursive: true });
  connection = new Database(join(config.dataDir, "db.sqlite"));
  connection.pragma("journal_mode = WAL");
  connection.pragma("foreign_keys = ON");
  migrate(connection);
  return connection;
};
