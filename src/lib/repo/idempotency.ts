import { createHash } from "node:crypto";
import { getDb } from "@/lib/db";

/** Keys are scoped to the caller and the operation: reusing a key across two
 * workers must never replay one worker's response to the other, and reusing
 * it across endpoints must never turn a payment into a cached agreement. */
function storageKey(scope: string, key: string): string {
  return createHash("sha256").update(`${scope}\u0000${key}`).digest("hex");
}

export interface IdempotentResult<T> {
  response: T;
  created: boolean;
}

/** Check, mutate and remember in one SQLite transaction. A concurrent retry
 * with the same key sees the committed response instead of performing the
 * mutation a second time. If the mutation throws, nothing is remembered. */
export function withIdempotency<T>(scope: string, key: string | null | undefined, fn: () => T): IdempotentResult<T> {
  if (!key) return { response: fn(), created: true };
  const db = getDb();
  const keyHash = storageKey(scope, key);
  return db.transaction(() => {
    const existing = db.prepare("SELECT response_json FROM idempotency_keys WHERE key = ?").get(keyHash) as
      | { response_json: string }
      | undefined;
    if (existing) return { response: JSON.parse(existing.response_json) as T, created: false };
    const response = fn();
    db.prepare("INSERT INTO idempotency_keys (key, response_json) VALUES (?, ?)").run(keyHash, JSON.stringify(response));
    return { response, created: true };
  })();
}
