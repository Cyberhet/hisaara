import { getDb } from "@/lib/db";

export function getIdempotentResponse(key: string | null | undefined): unknown | null {
  if (!key) return null;
  const row = getDb().prepare("SELECT response_json FROM idempotency_keys WHERE key = ?").get(key) as { response_json: string } | undefined;
  return row ? JSON.parse(row.response_json) : null;
}

export function saveIdempotentResponse(key: string | null | undefined, response: unknown): void {
  if (!key) return;
  getDb().prepare("INSERT OR IGNORE INTO idempotency_keys (key, response_json) VALUES (?, ?)").run(key, JSON.stringify(response));
}
