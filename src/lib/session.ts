import { cookies } from "next/headers";
import { WORKER_COOKIE } from "@/proxy";
import { getWorker } from "@/lib/repo/workers";

/** The middleware guarantees this cookie is set before any route handler runs. */
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function getWorkerId(): Promise<string> {
  const store = await cookies();
  const id = store.get(WORKER_COOKIE)?.value;
  if (!id) throw new Error("Missing session cookie — middleware did not run for this request");
  // The proxy only ever issues random UUIDs. Reject hand-crafted identifiers
  // so a caller cannot probe predictable worker ids for another session.
  if (!UUID.test(id)) throw new Error("Invalid session cookie");
  return id;
}

export async function requireWorker() {
  const id = await getWorkerId();
  const worker = getWorker(id);
  if (!worker) return null;
  return worker;
}
