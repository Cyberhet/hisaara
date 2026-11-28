import { randomUUID, randomBytes } from "node:crypto";

export function newId(): string {
  return randomUUID();
}

/** URL-safe token for share/receipt links — unguessable, not tied to sequential IDs. */
export function newToken(): string {
  return randomBytes(24).toString("base64url");
}
