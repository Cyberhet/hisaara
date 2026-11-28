import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";

const DATA_DIR = process.env.HISAARA_DATA_DIR || path.join(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, process.env.NODE_ENV === "test" ? "hisaara.test.db" : "hisaara.db");

declare global {
  // eslint-disable-next-line no-var
  var __hisaaraDb: Database.Database | undefined;
}

function createConnection(): Database.Database {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const db = new Database(DB_PATH);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  const schema = fs.readFileSync(path.join(process.cwd(), "src/lib/schema.sql"), "utf-8");
  db.exec(schema);
  return db;
}

export function getDb(): Database.Database {
  if (!global.__hisaaraDb) {
    global.__hisaaraDb = createConnection();
  }
  return global.__hisaaraDb;
}
