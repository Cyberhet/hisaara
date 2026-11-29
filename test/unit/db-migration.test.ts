import { describe, it, expect } from "vitest";
import Database from "better-sqlite3";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

describe("DB persistence", () => {
  it("adds due_at in place without losing existing agreements", async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "hisaara-migration-"));
    const previousDataDir = process.env.HISAARA_DATA_DIR;
    process.env.HISAARA_DATA_DIR = dir;
    (globalThis as { __hisaaraDb?: unknown }).__hisaaraDb = undefined;

    const dbPath = path.join(dir, "hisaara.test.db");
    const legacy = new Database(dbPath);
    legacy.exec(`
      CREATE TABLE workers (id TEXT PRIMARY KEY, name TEXT NOT NULL, phone TEXT, language TEXT NOT NULL DEFAULT 'hi-en', upi_vpa TEXT, created_at TEXT NOT NULL);
      CREATE TABLE contractors (id TEXT PRIMARY KEY, worker_id TEXT NOT NULL, name TEXT NOT NULL, phone TEXT, created_at TEXT NOT NULL);
      CREATE TABLE agreements (id TEXT PRIMARY KEY, worker_id TEXT NOT NULL, contractor_id TEXT NOT NULL, item TEXT NOT NULL, quantity INTEGER NOT NULL, unit_rate_paise INTEGER NOT NULL, total_value_paise INTEGER NOT NULL, delivered_quantity INTEGER NOT NULL DEFAULT 0, status TEXT NOT NULL DEFAULT 'pending_acknowledgment', share_token TEXT NOT NULL UNIQUE, created_at TEXT NOT NULL, acknowledged_at TEXT);
      INSERT INTO workers (id, name, created_at) VALUES ('w1', 'Worker', '2026-01-01T00:00:00Z');
      INSERT INTO contractors (id, worker_id, name, created_at) VALUES ('c1', 'w1', 'Rafiq', '2026-01-01T00:00:00Z');
      INSERT INTO agreements (id, worker_id, contractor_id, item, quantity, unit_rate_paise, total_value_paise, share_token, created_at) VALUES ('a1', 'w1', 'c1', 'kurte', 40, 1800, 72000, 'legacy-token', '2026-01-01T00:00:00Z');
    `);
    legacy.close();

    try {
      const { getDb } = await import("@/lib/db");
      const db = getDb();
      const columns = db.pragma("table_info(agreements)") as { name: string }[];
      expect(columns.some((c) => c.name === "due_at")).toBe(true);
      const agreement = db.prepare("SELECT item, total_value_paise, due_at FROM agreements WHERE id = 'a1'").get() as {
        item: string;
        total_value_paise: number;
        due_at: string | null;
      };
      expect(agreement).toMatchObject({ item: "kurte", total_value_paise: 72000, due_at: null });
      db.close();
      (globalThis as { __hisaaraDb?: unknown }).__hisaaraDb = undefined;
    } finally {
      if (previousDataDir === undefined) delete process.env.HISAARA_DATA_DIR;
      else process.env.HISAARA_DATA_DIR = previousDataDir;
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});
