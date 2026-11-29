"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { VoiceMic, speak } from "@/components/VoiceMic";
import { Badge, Button, Card } from "@/components/ui";
import { api, newIdempotencyKey } from "@/lib/client";
import { formatPaise } from "@/lib/money";
import { extractFirstNumber } from "@/lib/numberWords";
import type { VoiceIntent } from "@/lib/parser";

interface AgreementSummary {
  id: string;
  item: string;
  quantity: number;
  unit_rate_paise: number;
  contractor?: { name: string };
}

interface EnrichedIntent {
  intent: VoiceIntent;
  matchedAgreementId: string | null;
  answer?: string;
}

interface Proposal extends EnrichedIntent {
  localId: string;
  status: "pending" | "done" | "dismissed";
  selectedAgreementId: string | null;
}

const ANSWER_TYPES = new Set(["balance_query", "earnings_query", "expense_query", "pending_work_query", "contractor_query"]);

export default function SpeakPage() {
  const router = useRouter();
  const [language, setLanguage] = useState("hi-en");
  const [agreements, setAgreements] = useState<AgreementSummary[]>([]);
  const [proposals, setProposals] = useState<Proposal[]>([]);
  const [lastTranscript, setLastTranscript] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  // Set while a `clarification_needed` card is awaiting its answer — the
  // NEXT transcript is treated as that field's value, not re-parsed from
  // scratch, which is what lets an incomplete order be completed over two
  // turns ("Rafiq ne 40 kurte diye" → "what's the rate?" → "18 rupaye").
  const [pendingClarification, setPendingClarification] = useState<{ field: "unitRatePaise"; partial: { contractorName: string; item: string; quantity: number } } | null>(null);
  const [importText, setImportText] = useState("");

  useEffect(() => {
    api<{ worker: { language: string } | null }>("/api/session").then((r) => {
      if (r.worker) setLanguage(r.worker.language);
    });
    refreshAgreements();
  }, []);

  function refreshAgreements() {
    api<{ agreements: AgreementSummary[] }>("/api/agreements").then((r) => setAgreements(r.agreements));
  }

  function addProposals(results: EnrichedIntent[]) {
    const newProposals: Proposal[] = results.map((r) => ({
      ...r,
      localId: crypto.randomUUID(),
      status: "pending",
      selectedAgreementId: r.matchedAgreementId,
    }));
    setProposals((prev) => [...newProposals, ...prev]);
    for (const p of newProposals) {
      if (ANSWER_TYPES.has(p.intent.type) && p.answer) speak(p.answer, language);
      if (p.intent.type === "clarification_needed") speak(p.intent.question, language);
    }
    return newProposals;
  }

  async function handleTranscript(text: string) {
    setLastTranscript(text);

    if (pendingClarification) {
      const n = extractFirstNumber(text);
      if (!n) {
        speak("I didn't catch a number — please say just the rate, like 18 rupees.", language);
        return;
      }
      const { partial } = pendingClarification;
      setPendingClarification(null);
      setProposals((prev) =>
        prev.filter(
          (p) =>
            !(
              p.intent.type === "clarification_needed" &&
              p.intent.partial.contractorName === partial.contractorName &&
              p.intent.partial.item === partial.item
            )
        )
      );
      addProposals([
        {
          intent: {
            type: "create_agreement",
            contractorName: partial.contractorName,
            item: partial.item,
            quantity: partial.quantity,
            unitRatePaise: Math.round(n.value * 100),
            totalPaise: Math.round(n.value * 100 * partial.quantity),
            raw: text,
          },
          matchedAgreementId: null,
        },
      ]);
      return;
    }

    const { results } = await api<{ results: EnrichedIntent[] }>("/api/voice/parse", {
      method: "POST",
      body: JSON.stringify({ transcript: text }),
    });
    const added = addProposals(results);
    const needsClarification = added.find((p) => p.intent.type === "clarification_needed");
    if (needsClarification?.intent.type === "clarification_needed") {
      setPendingClarification({ field: needsClarification.intent.field, partial: needsClarification.intent.partial });
    }
  }

  async function confirm(p: Proposal, action: () => Promise<string>) {
    setBusyId(p.localId);
    try {
      const confirmation = await action();
      setProposals((prev) => prev.map((x) => (x.localId === p.localId ? { ...x, status: "done" } : x)));
      speak(confirmation, language);
      refreshAgreements();
    } catch (e) {
      speak("Sorry, that didn't save. Please try again.", language);
      console.error(e);
    } finally {
      setBusyId(null);
    }
  }

  function dismiss(localId: string) {
    setProposals((prev) => prev.map((x) => (x.localId === localId ? { ...x, status: "dismissed" } : x)));
  }

  return (
    <div>
      <div className="px-5 pt-8">
        <h1 className="font-display text-2xl font-semibold text-ink">Speak</h1>
        <p className="mt-1 text-sm text-ink-soft">Describe work, a delivery, a payment, an expense, or ask a question — in your own words.</p>
      </div>

      <div className="mt-6 rounded-3xl bg-sage/60 px-5 py-8">
        <VoiceMic language={language} onFinalTranscript={handleTranscript} />
      </div>

      <details className="mx-5 mt-4 rounded-2xl border border-ink/10 px-4 py-3">
        <summary className="cursor-pointer text-sm font-medium text-ink">Paste a WhatsApp message</summary>
        <p className="mt-1 text-xs text-ink-soft">Turn a contractor&apos;s message into the same confirmable proposal.</p>
        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
          <textarea
            aria-label="WhatsApp message"
            value={importText}
            onChange={(e) => setImportText(e.target.value)}
            rows={3}
            placeholder="[29/11, 5:12 PM] Rafiq: 40 kurte diye, 18 rupaye ek ka"
            className="w-full rounded-xl border border-ink/15 bg-ivory px-3 py-2 text-sm text-ink"
          />
          <Button
            disabled={!importText.trim()}
            onClick={async () => {
              // Strip the WhatsApp export prefix so the parser sees only the
              // spoken message, then reuse the exact same proposal flow.
              const text = importText.replace(/^\[[^\]]+\]\s*[^:]+:\s*/, "").trim();
              setImportText("");
              await handleTranscript(text);
            }}
          >
            Import
          </Button>
        </div>
      </details>

      <div className="space-y-3 px-5 py-6">
        {lastTranscript && <p className="text-xs text-ink-soft">Heard: &ldquo;{lastTranscript}&rdquo;</p>}
        {pendingClarification && (
          <p className="rounded-xl bg-gold-soft px-3 py-2 text-xs font-medium text-ink">Waiting for your answer above…</p>
        )}

        {proposals.filter((p) => p.status !== "dismissed").length === 0 && (
          <p className="py-8 text-center text-sm text-ink-soft">Nothing proposed yet — try the mandatory demo line: &ldquo;Rafiq bhai ne 40 kurte diye, 18 rupaye ek ka.&rdquo;</p>
        )}

        {proposals
          .filter((p) => p.status !== "dismissed")
          .map((p) => (
            <ProposalCard
              key={p.localId}
              proposal={p}
              agreements={agreements}
              busy={busyId === p.localId}
              onSelectAgreement={(agId) => setProposals((prev) => prev.map((x) => (x.localId === p.localId ? { ...x, selectedAgreementId: agId } : x)))}
              onConfirm={(action) => confirm(p, action)}
              onDismiss={() => dismiss(p.localId)}
              onNavigate={(href) => router.push(href)}
            />
          ))}
      </div>
    </div>
  );
}

function ProposalCard({
  proposal,
  agreements,
  busy,
  onSelectAgreement,
  onConfirm,
  onDismiss,
  onNavigate,
}: {
  proposal: Proposal;
  agreements: AgreementSummary[];
  busy: boolean;
  onSelectAgreement: (id: string) => void;
  onConfirm: (action: () => Promise<string>) => void;
  onDismiss: () => void;
  onNavigate: (href: string) => void;
}) {
  const { intent, status, selectedAgreementId } = proposal;
  const done = status === "done";

  if (intent.type === "create_agreement") {
    return (
      <Card className="animate-rise-in">
        <Badge tone="gold">New agreement</Badge>
        <p className="mt-2 text-sm text-ink">
          <strong>{intent.contractorName}</strong> · {intent.quantity} {intent.item} @ {formatPaise(intent.unitRatePaise)} ={" "}
          <strong>{formatPaise(intent.totalPaise)}</strong>
        </p>
        <Actions done={done} busy={busy} onDismiss={onDismiss} onConfirm={() =>
          onConfirm(async () => {
            const r = await api<{ agreement: { id: string } }>("/api/agreements", {
              method: "POST",
              body: JSON.stringify({
                contractorName: intent.contractorName,
                item: intent.item,
                quantity: intent.quantity,
                unitRatePaise: intent.unitRatePaise,
                idempotencyKey: newIdempotencyKey(),
              }),
            });
            return `Agreement created for ${formatPaise(intent.totalPaise)}. Share the link with ${intent.contractorName} to get it acknowledged. View it at /work/${r.agreement.id}.`;
          })
        } confirmLabel="Create agreement" />
        {done && (
          <p className="mt-2 text-sm text-emerald">
            Saved — <Link href="/work" className="underline">open Work</Link> to share the link.
          </p>
        )}
      </Card>
    );
  }

  if (intent.type === "clarification_needed") {
    return (
      <Card className="animate-rise-in border-gold/40 bg-gold-soft/20">
        <Badge tone="gold">Question</Badge>
        <p className="mt-2 text-sm font-medium text-ink">{intent.question}</p>
        <p className="mt-1 text-xs text-ink-soft">Just say the number — it&apos;ll complete the order for {intent.partial.contractorName}.</p>
      </Card>
    );
  }

  if (intent.type === "delivery") {
    return (
      <Card className="animate-rise-in">
        <Badge>Delivery</Badge>
        <p className="mt-2 text-sm text-ink">{intent.quantity} {intent.item ?? "pieces"} delivered{intent.contractorName ? ` for ${intent.contractorName}` : ""}</p>
        <AgreementPicker agreements={agreements} selected={selectedAgreementId} onSelect={onSelectAgreement} />
        <Actions
          done={done}
          busy={busy}
          disabled={!selectedAgreementId}
          onDismiss={onDismiss}
          onConfirm={() =>
            onConfirm(async () => {
              await api(`/api/agreements/${selectedAgreementId}/deliveries`, {
                method: "POST",
                body: JSON.stringify({ quantity: intent.quantity, idempotencyKey: newIdempotencyKey() }),
              });
              return `Recorded delivery of ${intent.quantity}.`;
            })
          }
          confirmLabel="Record delivery"
        />
      </Card>
    );
  }

  if (intent.type === "payment_amount") {
    return (
      <Card className="animate-rise-in">
        <Badge>Payment mentioned</Badge>
        <p className="mt-2 text-sm text-ink">{formatPaise(intent.amountPaise)}{intent.contractorName ? ` from ${intent.contractorName}` : ""}</p>
        <AgreementPicker agreements={agreements} selected={selectedAgreementId} onSelect={onSelectAgreement} />
        <div className="mt-3 flex flex-wrap gap-2">
          <Button
            variant="secondary"
            disabled={!selectedAgreementId || busy || done}
            onClick={() =>
              onConfirm(async () => {
                const r = await api<{ possibleDuplicateOf: string | null }>(`/api/agreements/${selectedAgreementId}/payments`, {
                  method: "POST",
                  body: JSON.stringify({ amountPaise: intent.amountPaise, idempotencyKey: newIdempotencyKey() }),
                });
                const base = `Recorded a payment of ${formatPaise(intent.amountPaise)}.`;
                return r.possibleDuplicateOf ? `${base} Note: a similar payment was just recorded — please check it isn't a duplicate.` : base;
              })
            }
          >
            Record as payment received
          </Button>
          <Button
            variant="ghost"
            disabled={!selectedAgreementId || busy || done}
            onClick={() =>
              onConfirm(async () => {
                await api(`/api/agreements/${selectedAgreementId}/payment-claims`, {
                  method: "POST",
                  body: JSON.stringify({ claimedAmountPaise: intent.amountPaise }),
                });
                return `Logged ${formatPaise(intent.amountPaise)} as a claim to reconcile.`;
              })
            }
          >
            Log as a conflicting claim
          </Button>
          {!done && (
            <button onClick={onDismiss} className="text-sm text-ink-soft underline">
              Not now
            </button>
          )}
        </div>
        {done && <p className="mt-2 text-sm text-emerald">Saved.</p>}
      </Card>
    );
  }

  if (intent.type === "rate_mention") {
    return (
      <Card className="animate-rise-in">
        <Badge tone="warning">Rate mentioned</Badge>
        <p className="mt-2 text-sm text-ink">{formatPaise(intent.ratePaise)} per unit{intent.contractorName ? ` (${intent.contractorName})` : ""} — doesn&apos;t match the original? Log it to compare.</p>
        <AgreementPicker agreements={agreements} selected={selectedAgreementId} onSelect={onSelectAgreement} />
        <Actions
          done={done}
          busy={busy}
          disabled={!selectedAgreementId}
          onDismiss={onDismiss}
          onConfirm={() =>
            onConfirm(async () => {
              await api(`/api/agreements/${selectedAgreementId}/rate-claims`, {
                method: "POST",
                body: JSON.stringify({ claimedRatePaise: intent.ratePaise }),
              });
              return `Logged a rate of ${formatPaise(intent.ratePaise)} to compare against the agreement.`;
            })
          }
          confirmLabel="Log rate claim"
        />
      </Card>
    );
  }

  if (intent.type === "correction_mention") {
    const matched = agreements.find((a) => a.id === selectedAgreementId);
    return (
      <Card className="animate-rise-in">
        <Badge tone="warning">Self-correction</Badge>
        <p className="mt-2 text-sm text-ink">
          Change rate{matched ? ` for ${matched.contractor?.name ?? matched.item}` : ""} from{" "}
          {matched ? formatPaise(matched.unit_rate_paise) : "the current value"} to <strong>{formatPaise(intent.newRatePaise)}</strong>?
        </p>
        <p className="mt-1 text-xs text-ink-soft">The original value is kept in the agreement&apos;s history.</p>
        <Actions
          done={done}
          busy={busy}
          disabled={!selectedAgreementId}
          onDismiss={onDismiss}
          onConfirm={() =>
            onConfirm(async () => {
              await api(`/api/agreements/${selectedAgreementId}/self-correct`, {
                method: "POST",
                body: JSON.stringify({ field: "unit_rate_paise", newValue: String(intent.newRatePaise) }),
              });
              return `Rate corrected to ${formatPaise(intent.newRatePaise)}.`;
            })
          }
          confirmLabel="Apply correction"
        />
      </Card>
    );
  }

  if (intent.type === "expense") {
    return (
      <Card className="animate-rise-in">
        <Badge tone="sage">Expense · {intent.category}</Badge>
        <p className="mt-2 text-sm text-ink">{formatPaise(intent.amountPaise)}</p>
        <Actions
          done={done}
          busy={busy}
          onDismiss={onDismiss}
          onConfirm={() =>
            onConfirm(async () => {
              await api("/api/expenses", {
                method: "POST",
                body: JSON.stringify({ category: intent.category, amountPaise: intent.amountPaise, description: intent.description }),
              });
              return `Logged ${formatPaise(intent.amountPaise)} as a ${intent.category} expense.`;
            })
          }
          confirmLabel="Save expense"
        />
      </Card>
    );
  }

  if (intent.type === "work_hours") {
    return (
      <Card className="animate-rise-in">
        <Badge tone="sage">Work hours</Badge>
        <p className="mt-2 text-sm text-ink">{intent.hours} hours</p>
        <Actions
          done={done}
          busy={busy}
          onDismiss={onDismiss}
          onConfirm={() =>
            onConfirm(async () => {
              await api("/api/work-sessions", { method: "POST", body: JSON.stringify({ hours: intent.hours }) });
              return `Logged ${intent.hours} working hours.`;
            })
          }
          confirmLabel="Save hours"
        />
      </Card>
    );
  }

  if (intent.type === "savings_goal") {
    return (
      <Card className="animate-rise-in">
        <Badge tone="sage">Savings goal</Badge>
        <p className="mt-2 text-sm text-ink">
          {intent.name} · target {formatPaise(intent.targetPaise)}
        </p>
        <Actions
          done={done}
          busy={busy}
          onDismiss={onDismiss}
          onConfirm={() =>
            onConfirm(async () => {
              await api("/api/savings/goals", { method: "POST", body: JSON.stringify({ name: intent.name, targetPaise: intent.targetPaise }) });
              return `Created a savings goal: ${intent.name}.`;
            })
          }
          confirmLabel="Create goal"
        />
      </Card>
    );
  }

  if (intent.type === "reminder") {
    const dueLabel = intent.dueInDays === 0 ? "today" : "tomorrow";
    return (
      <Card className="animate-rise-in">
        <Badge tone="sage">Reminder</Badge>
        <p className="mt-2 text-sm text-ink">{intent.message} — due {dueLabel}</p>
        <Actions
          done={done}
          busy={busy}
          onDismiss={onDismiss}
          onConfirm={() =>
            onConfirm(async () => {
              const due = new Date();
              due.setDate(due.getDate() + intent.dueInDays);
              await api("/api/reminders", { method: "POST", body: JSON.stringify({ message: intent.message, dueAt: due.toISOString() }) });
              return `Reminder set for ${dueLabel}.`;
            })
          }
          confirmLabel="Save reminder"
        />
      </Card>
    );
  }

  if (intent.type === "payment_request") {
    const target = agreements.find((a) => a.id === selectedAgreementId);
    return (
      <Card className="animate-rise-in">
        <Badge tone="gold">Payment request</Badge>
        <p className="mt-2 text-sm text-ink">{target ? `Request payment from ${target.contractor?.name ?? "contractor"}?` : "Which agreement should this request be for?"}</p>
        <AgreementPicker agreements={agreements} selected={selectedAgreementId} onSelect={onSelectAgreement} />
        <div className="mt-3 flex gap-2">
          <Button disabled={!selectedAgreementId} onClick={() => onNavigate(`/money/${selectedAgreementId}`)}>
            Open payment request
          </Button>
          <button onClick={onDismiss} className="text-sm text-ink-soft underline">
            Not now
          </button>
        </div>
      </Card>
    );
  }

  if (ANSWER_TYPES.has(intent.type)) {
    return (
      <Card className="animate-rise-in">
        <Badge>Answer</Badge>
        <p className="mt-2 text-sm font-medium text-ink">{proposal.answer}</p>
      </Card>
    );
  }

  return (
    <Card className="animate-rise-in">
      <Badge tone="warning">Didn&apos;t understand</Badge>
      <p className="mt-2 text-sm text-ink-soft">&ldquo;{intent.raw}&rdquo; — try rephrasing, or type it using the box above.</p>
      <button onClick={onDismiss} className="mt-2 text-sm text-ink-soft underline">
        Dismiss
      </button>
    </Card>
  );
}

function AgreementPicker({ agreements, selected, onSelect }: { agreements: AgreementSummary[]; selected: string | null; onSelect: (id: string) => void }) {
  if (agreements.length === 0) return <p className="mt-2 text-xs text-ink-soft">No agreements yet to attach this to.</p>;
  return (
    <select
      value={selected ?? ""}
      onChange={(e) => onSelect(e.target.value)}
      className="mt-2 w-full rounded-xl border border-ink/15 bg-white px-3 py-2 text-sm text-ink"
    >
      <option value="" disabled>
        Select agreement…
      </option>
      {agreements.map((a) => (
        <option key={a.id} value={a.id}>
          {a.contractor?.name ?? "Contractor"} · {a.quantity} {a.item}
        </option>
      ))}
    </select>
  );
}

function Actions({
  done,
  busy,
  disabled,
  onConfirm,
  onDismiss,
  confirmLabel,
}: {
  done: boolean;
  busy: boolean;
  disabled?: boolean;
  onConfirm: () => void;
  onDismiss: () => void;
  confirmLabel: string;
}) {
  if (done) return <p className="mt-2 text-sm text-emerald">Saved.</p>;
  return (
    <div className="mt-3 flex gap-2">
      <Button disabled={busy || disabled} onClick={onConfirm}>
        {confirmLabel}
      </Button>
      <button onClick={onDismiss} className="text-sm text-ink-soft underline">
        Not now
      </button>
    </div>
  );
}
