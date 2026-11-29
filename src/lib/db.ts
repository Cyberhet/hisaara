import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";
import { SCHEMA_SQL } from "@/lib/schema";

const DATA_DIR = process.env.HISAARA_DATA_DIR || path.join(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, process.env.NODE_ENV === "test" ? "hisaara.test.db" : "hisaara.db");

declare global {
  var __hisaaraDb: Database.Database | undefined;
}

function createConnection(): Database.Database {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const db = new Database(DB_PATH);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  db.exec(SCHEMA_SQL);
  // Existing databases predate deadlines — add the column in place so dev
  // data and the Docker volume survive upgrades without a destructive reset.
  const columns = db.pragma("table_info(agreements)") as { name: string }[];
  if (!columns.some((c) => c.name === "due_at")) db.exec("ALTER TABLE agreements ADD COLUMN due_at TEXT");
  return db;
}

export function getDb(): Database.Database {
  if (!global.__hisaaraDb) {
    global.__hisaaraDb = createConnection();
  }
  return global.__hisaaraDb;
}
