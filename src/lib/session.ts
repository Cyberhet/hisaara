import { cookies } from "next/headers";
import { WORKER_COOKIE } from "@/middleware";
import { getWorker } from "@/lib/repo/workers";

/** The middleware guarantees this cookie is set before any route handler runs. */
export async function getWorkerId(): Promise<string> {
  const store = await cookies();
  const id = store.get(WORKER_COOKIE)?.value;
  if (!id) throw new Error("Missing session cookie — middleware did not run for this request");
  return id;
}

export async function requireWorker() {
  const id = await getWorkerId();
  const worker = getWorker(id);
  if (!worker) return null;
  return worker;
}
