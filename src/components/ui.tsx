import type { ReactNode } from "react";

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-2xl border border-ink/8 bg-white p-5 shadow-[0_1px_2px_rgba(32,43,37,0.04)] ${className}`}>{children}</div>;
}

export function PageHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <header className="mb-6 flex items-start justify-between gap-4 px-5 pt-8">
      <div>
        <h1 className="font-display text-2xl font-semibold text-ink">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-ink-soft">{subtitle}</p>}
      </div>
      {action}
    </header>
  );
}

export function StatTile({ label, value, tone = "default" }: { label: string; value: string; tone?: "default" | "emerald" | "danger" | "gold" }) {
  const toneClass = { default: "text-ink", emerald: "text-emerald", danger: "text-danger", gold: "text-gold" }[tone];
  return (
    <div className="flex-1 rounded-2xl border border-ink/8 bg-white px-4 py-3.5">
      <p className="text-xs font-medium text-ink-soft">{label}</p>
      <p className={`mt-1 font-display text-xl font-semibold ${toneClass}`}>{value}</p>
    </div>
  );
}

export function Badge({ children, tone = "sage" }: { children: ReactNode; tone?: "sage" | "gold" | "danger" | "warning" }) {
  const toneClass = {
    sage: "bg-sage text-emerald-dark",
    gold: "bg-gold-soft text-ink",
    danger: "bg-danger-soft text-danger",
    warning: "bg-warning-soft text-warning",
  }[tone];
  return <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ${toneClass}`}>{children}</span>;
}

export function Button({
  children,
  variant = "primary",
  className = "",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "secondary" | "ghost" | "danger" }) {
  const base = "inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors disabled:opacity-50 disabled:pointer-events-none";
  const variants = {
    primary: "bg-emerald text-ivory hover:bg-emerald-dark",
    secondary: "bg-sage text-emerald-dark hover:bg-sage-deep",
    ghost: "bg-transparent text-ink-soft hover:bg-ink/5",
    danger: "bg-danger text-ivory hover:bg-danger/90",
  };
  return (
    <button className={`${base} ${variants[variant]} ${className}`} {...props}>
      {children}
    </button>
  );
}

export function EmptyState({ title, body, action }: { title: string; body?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-ink/15 px-6 py-10 text-center">
      <p className="font-display text-lg font-medium text-ink">{title}</p>
      {body && <p className="max-w-xs text-sm text-ink-soft">{body}</p>}
      {action}
    </div>
  );
}

export function Spinner({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg className={`animate-spin ${className}`} viewBox="0 0 24 24" fill="none">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="3" opacity="0.2" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}
