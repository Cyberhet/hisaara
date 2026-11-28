"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { VoiceMic, speak } from "@/components/VoiceMic";
import { Badge, Button, Card } from "@/components/ui";
import { api, newIdempotencyKey } from "@/lib/client";
import { formatPaise } from "@/lib/money";
import type { VoiceIntent } from "@/lib/parser";

interface AgreementSummary {
  id: string;
  item: string;
  quantity: number;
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

export default function SpeakPage() {
  const [language, setLanguage] = useState("hi-en");
  const [agreements, setAgreements] = useState<AgreementSummary[]>([]);
  const [proposals, setProposals] = useState<Proposal[]>([]);
  const [lastTranscript, setLastTranscript] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    api<{ worker: { language: string } | null }>("/api/session").then((r) => {
      if (r.worker) setLanguage(r.worker.language);
    });
    refreshAgreements();
  }, []);

  function refreshAgreements() {
    api<{ agreements: AgreementSummary[] }>("/api/agreements").then((r) => setAgreements(r.agreements));
  }

  async function handleTranscript(text: string) {
    setLastTranscript(text);
    const { results } = await api<{ results: EnrichedIntent[] }>("/api/voice/parse", {
      method: "POST",
      body: JSON.stringify({ transcript: text }),
    });
    const newProposals: Proposal[] = results.map((r) => ({
      ...r,
      localId: crypto.randomUUID(),
      status: "pending",
      selectedAgreementId: r.matchedAgreementId,
    }));
    setProposals((prev) => [...newProposals, ...prev]);
    for (const p of newProposals) {
      if (p.intent.type === "balance_query" && p.answer) speak(p.answer, language);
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
        <p className="mt-1 text-sm text-ink-soft">Describe work, a delivery, a payment, or an expense — in your own words.</p>
      </div>

      <div className="mt-6 rounded-3xl bg-sage/60 px-5 py-8">
        <VoiceMic language={language} onFinalTranscript={handleTranscript} />
      </div>

      <div className="space-y-3 px-5 py-6">
        {lastTranscript && <p className="text-xs text-ink-soft">Heard: &ldquo;{lastTranscript}&rdquo;</p>}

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
}: {
  proposal: Proposal;
  agreements: AgreementSummary[];
  busy: boolean;
  onSelectAgreement: (id: string) => void;
  onConfirm: (action: () => Promise<string>) => void;
  onDismiss: () => void;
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

  if (intent.type === "delivery") {
    return (
      <Card className="animate-rise-in">
        <Badge>Delivery</Badge>
        <p className="mt-2 text-sm text-ink">{intent.quantity} {intent.item ?? "pieces"} delivered</p>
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
        <p className="mt-2 text-sm text-ink">{formatPaise(intent.amountPaise)}</p>
        <AgreementPicker agreements={agreements} selected={selectedAgreementId} onSelect={onSelectAgreement} />
        <div className="mt-3 flex flex-wrap gap-2">
          <Button
            variant="secondary"
            disabled={!selectedAgreementId || busy || done}
            onClick={() =>
              onConfirm(async () => {
                await api(`/api/agreements/${selectedAgreementId}/payments`, {
                  method: "POST",
                  body: JSON.stringify({ amountPaise: intent.amountPaise, idempotencyKey: newIdempotencyKey() }),
                });
                return `Recorded a payment of ${formatPaise(intent.amountPaise)}.`;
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
        <p className="mt-2 text-sm text-ink">{formatPaise(intent.ratePaise)} per unit — doesn&apos;t match the original? Log it to compare.</p>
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

  if (intent.type === "balance_query") {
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
