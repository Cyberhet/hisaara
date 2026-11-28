import { describeEvent } from "@/lib/eventText";

export interface TimelineEvent {
  id: string;
  type: string;
  actor: string;
  payload_json: string;
  created_at: string;
}

const DISPUTE_TYPES = new Set(["rate_drift_detected", "payment_drift_detected"]);

export function Timeline({ events }: { events: TimelineEvent[] }) {
  if (events.length === 0) {
    return <p className="text-sm text-ink-soft">No history yet.</p>;
  }
  return (
    <ol className="space-y-0">
      {events.map((event, i) => {
        const payload = JSON.parse(event.payload_json) as Record<string, unknown>;
        const isDispute = DISPUTE_TYPES.has(event.type);
        return (
          <li key={event.id} className="relative flex gap-3 pb-5 pl-1 last:pb-0">
            {i < events.length - 1 && <span className="absolute left-[7px] top-4 h-full w-px bg-ink/10" />}
            <span className={`relative z-10 mt-1.5 h-3.5 w-3.5 flex-none rounded-full border-2 border-white ${isDispute ? "bg-danger" : "bg-emerald"}`} />
            <div>
              <p className="text-sm text-ink">{describeEvent(event.type, event.actor, payload)}</p>
              <time className="text-xs text-ink-soft">{new Date(event.created_at).toLocaleString("en-IN")}</time>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
