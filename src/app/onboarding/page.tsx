"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/client";

const LANGUAGES: { value: string; label: string }[] = [
  { value: "hi-en", label: "हिन्दी + English (Hinglish)" },
  { value: "hi", label: "हिन्दी" },
  { value: "gu", label: "ગુજરાતી" },
  { value: "en", label: "English" },
];

export default function OnboardingPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [language, setLanguage] = useState("hi-en");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) {
      setError("Please tell us your name.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      await api("/api/session", {
        method: "POST",
        body: JSON.stringify({ name: name.trim(), phone: phone.trim() || null, language }),
      });
      router.push("/home");
    } catch {
      setError("Something went wrong — please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-6 py-16">
      <div className="w-full max-w-sm animate-rise-in">
        <div className="mb-10 text-center">
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald text-ivory shadow-sm">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className="h-8 w-8">
              <rect x="9" y="3" width="6" height="11" rx="3" />
              <path d="M6 11a6 6 0 0 0 12 0" strokeLinecap="round" />
              <path d="M12 17v3.5M9 20.5h6" strokeLinecap="round" />
            </svg>
          </div>
          <h1 className="font-display text-3xl font-semibold text-ink">Hisaara</h1>
          <p className="mt-2 text-sm italic text-ink-soft font-display">Every Promise, Remembered.</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label htmlFor="name" className="mb-1.5 block text-sm font-medium text-ink">
              Your name
            </label>
            <input
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Sunita Devi"
              className="w-full rounded-xl border border-ink/15 bg-white px-4 py-3 text-base text-ink placeholder:text-ink-soft/60 focus:border-emerald focus:outline-none focus:ring-2 focus:ring-emerald/20"
              autoComplete="name"
            />
          </div>

          <div>
            <label htmlFor="phone" className="mb-1.5 block text-sm font-medium text-ink">
              Phone number <span className="text-ink-soft">(optional)</span>
            </label>
            <input
              id="phone"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91"
              inputMode="tel"
              className="w-full rounded-xl border border-ink/15 bg-white px-4 py-3 text-base text-ink placeholder:text-ink-soft/60 focus:border-emerald focus:outline-none focus:ring-2 focus:ring-emerald/20"
              autoComplete="tel"
            />
          </div>

          <div>
            <span className="mb-2 block text-sm font-medium text-ink">Preferred language</span>
            <div className="grid grid-cols-2 gap-2">
              {LANGUAGES.map((l) => (
                <button
                  key={l.value}
                  type="button"
                  onClick={() => setLanguage(l.value)}
                  aria-pressed={language === l.value}
                  className={`rounded-xl border px-3 py-2.5 text-left text-sm transition-colors ${
                    language === l.value ? "border-emerald bg-sage text-ink" : "border-ink/15 bg-white text-ink-soft hover:border-emerald/40"
                  }`}
                >
                  {l.label}
                </button>
              ))}
            </div>
          </div>

          {error && (
            <p role="alert" className="rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-emerald px-4 py-3.5 text-base font-semibold text-ivory shadow-sm transition-colors hover:bg-emerald-dark disabled:opacity-60"
          >
            {loading ? "Setting up…" : "Get started"}
          </button>
          <p className="text-center text-xs text-ink-soft">No password needed. This device is your account.</p>
        </form>
      </div>
    </div>
  );
}
