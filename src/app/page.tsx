import { redirect } from "next/navigation";
import { requireWorker } from "@/lib/session";

export default async function RootPage() {
  const worker = await requireWorker();
  redirect(worker ? "/home" : "/onboarding");
}
