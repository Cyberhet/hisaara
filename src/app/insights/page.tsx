"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/client";
import { formatPaise, rupeesToPaise } from "@/lib/money";
import { Button, Card, PageHeader, StatTile } from "@/components/ui";

interface TrueEarnings {
  grossPaise: number;
  workExpensesPaise: number;
  netPaise: number;
  effectiveHourlyPaise: number;
  totalHours: number;
}

export default function InsightsPage() {
  const [earnings, setEarnings] = useState<TrueEarnings | null>(null);
  const [mode, setMode] = useState<"estimate" | "target">("estimate");

  useEffect(() => {
    api<TrueEarnings>("/api/insights/true-earnings").then(setEarnings);
  }, []);

  return (
    <div>
      <PageHeader title="Insights" subtitle="True Earnings and the Fair Rate Calculator" />
      <div className="space-y-5 px-5">
        <div>
          <h2 className="mb-2 font-display text-lg font-semibold text-ink">True Earnings</h2>
          {earnings && (
            <div className="grid grid-cols-2 gap-3">
              <StatTile label="Gross earned" value={formatPaise(earnings.grossPaise)} />
              <StatTile label="Work expenses" value={formatPaise(earnings.workExpensesPaise)} />
              <StatTile label="Net earnings" value={formatPaise(earnings.netPaise)} tone="emerald" />
              <StatTile label="Effective hourly" value={`${formatPaise(earnings.effectiveHourlyPaise)}/hr`} tone="gold" />
            </div>
          )}
        </div>

        <div>
          <h2 className="mb-2 font-display text-lg font-semibold text-ink">Fair Rate Calculator</h2>
          <div className="mb-3 flex gap-2">
            <button onClick={() => setMode("estimate")} className={`rounded-full px-3 py-1.5 text-xs font-medium ${mode === "estimate" ? "bg-emerald text-ivory" : "bg-sage text-emerald-dark"}`}>
              Estimate this job
            </button>
            <button onClick={() => setMode("target")} className={`rounded-full px-3 py-1.5 text-xs font-medium ${mode === "target" ? "bg-emerald text-ivory" : "bg-sage text-emerald-dark"}`}>
              Rate for target pay
            </button>
          </div>
          {mode === "estimate" ? <EstimateForm /> : <TargetForm />}
        </div>
      </div>
    </div>
  );
}

function EstimateForm() {
  const [quantity, setQuantity] = useState("");
  const [rate, setRate] = useState("");
  const [expenses, setExpenses] = useState("0");
  const [hours, setHours] = useState("");
  const [result, setResult] = useState<{ grossPaise: number; netPaise: number; hourlyPaise: number } | null>(null);

  async function calculate() {
    const r = await api<{ grossPaise: number; netPaise: number; hourlyPaise: number }>("/api/insights/fair-rate", {
      method: "POST",
      body: JSON.stringify({
        mode: "estimate",
        quantity: Number(quantity),
        unitRatePaise: rupeesToPaise(Number(rate)),
        expectedExpensesPaise: rupeesToPaise(Number(expenses || 0)),
        expectedHours: Number(hours),
      }),
    });
    setResult(r);
  }

  return (
    <Card className="space-y-3">
      <Grid>
        <Num label="Quantity" value={quantity} onChange={setQuantity} />
        <Num label="Rate per unit (₹)" value={rate} onChange={setRate} />
        <Num label="Expected expenses (₹)" value={expenses} onChange={setExpenses} />
        <Num label="Expected hours" value={hours} onChange={setHours} />
      </Grid>
      <Button disabled={!quantity || !rate || !hours} onClick={calculate}>
        Calculate
      </Button>
      {result && (
        <div className="grid grid-cols-3 gap-2 pt-2 text-sm">
          <Result label="Gross" value={formatPaise(result.grossPaise)} />
          <Result label="Net" value={formatPaise(result.netPaise)} />
          <Result label="Per hour" value={formatPaise(result.hourlyPaise)} />
        </div>
      )}
    </Card>
  );
}

function TargetForm() {
  const [targetHourly, setTargetHourly] = useState("");
  const [hours, setHours] = useState("");
  const [quantity, setQuantity] = useState("");
  const [expenses, setExpenses] = useState("0");
  const [rate, setRate] = useState<number | null>(null);

  async function calculate() {
    const r = await api<{ requiredUnitRatePaise: number }>("/api/insights/fair-rate", {
      method: "POST",
      body: JSON.stringify({
        mode: "target",
        targetHourlyPaise: rupeesToPaise(Number(targetHourly)),
        expectedHours: Number(hours),
        quantity: Number(quantity),
        expectedExpensesPaise: rupeesToPaise(Number(expenses || 0)),
      }),
    });
    setRate(r.requiredUnitRatePaise);
  }

  return (
    <Card className="space-y-3">
      <Grid>
        <Num label="Target ₹/hour" value={targetHourly} onChange={setTargetHourly} />
        <Num label="Expected hours" value={hours} onChange={setHours} />
        <Num label="Quantity" value={quantity} onChange={setQuantity} />
        <Num label="Expected expenses (₹)" value={expenses} onChange={setExpenses} />
      </Grid>
      <Button disabled={!targetHourly || !hours || !quantity} onClick={calculate}>
        Calculate required rate
      </Button>
      {rate !== null && (
        <p className="pt-1 text-sm text-ink">
          You need at least <strong className="text-emerald">{formatPaise(rate)}</strong> per unit.
        </p>
      )}
    </Card>
  );
}

function Grid({ children }: { children: React.ReactNode }) {
  return <div className="grid grid-cols-2 gap-3">{children}</div>;
}
function Num({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs text-ink-soft">{label}</span>
      <input type="number" value={value} onChange={(e) => onChange(e.target.value)} className="w-full rounded-xl border border-ink/15 bg-white px-3 py-2 text-sm" />
    </label>
  );
}
function Result({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-sage/60 px-2 py-2 text-center">
      <p className="text-[11px] text-ink-soft">{label}</p>
      <p className="font-medium text-ink">{value}</p>
    </div>
  );
}
