"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { href: "/home", label: "Home", icon: HomeIcon },
  { href: "/work", label: "Work", icon: WorkIcon },
  { href: "/speak", label: "Speak", icon: MicIcon },
  { href: "/money", label: "Money", icon: MoneyIcon },
  { href: "/more", label: "More", icon: MoreIcon },
];

export function BottomNav() {
  const pathname = usePathname();
  const hidden = pathname === "/" || pathname.startsWith("/onboarding") || pathname.startsWith("/share") || pathname.startsWith("/receipts");
  if (hidden) return null;

  return (
    <nav
      aria-label="Primary"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-ink/10 bg-ivory/95 backdrop-blur supports-[backdrop-filter]:bg-ivory/80 pb-[env(safe-area-inset-bottom)]"
    >
      <ul className="mx-auto flex max-w-xl items-stretch justify-between px-2">
        {ITEMS.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(href + "/");
          if (href === "/speak") {
            return (
              <li key={href} className="-translate-y-3 flex-1">
                <Link
                  href={href}
                  aria-label="Speak"
                  aria-current={active ? "page" : undefined}
                  className="group mx-auto flex w-full flex-col items-center gap-1"
                >
                  <span
                    className={`flex h-14 w-14 items-center justify-center rounded-full border-4 border-ivory shadow-lg transition-transform group-hover:scale-105 ${
                      active ? "bg-gold text-ink" : "bg-emerald text-ivory"
                    }`}
                  >
                    <Icon className="h-6 w-6" />
                  </span>
                  <span className={`text-[11px] font-medium ${active ? "text-emerald" : "text-ink-soft"}`}>{label}</span>
                </Link>
              </li>
            );
          }
          return (
            <li key={href} className="flex-1">
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className="flex flex-col items-center gap-1 px-2 py-3 text-ink-soft transition-colors hover:text-emerald"
              >
                <Icon className={`h-5 w-5 ${active ? "text-emerald" : "text-ink-soft"}`} />
                <span className={`text-[11px] font-medium ${active ? "text-emerald" : "text-ink-soft"}`}>{label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function HomeIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className={className}>
      <path d="M3 11.5 12 4l9 7.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M5.5 10v9a1 1 0 0 0 1 1H9a1 1 0 0 0 1-1v-4a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v4a1 1 0 0 0 1 1h2.5a1 1 0 0 0 1-1v-9" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function WorkIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className={className}>
      <rect x="3.5" y="7" width="17" height="12" rx="1.6" />
      <path d="M8.5 7V5.8a1.8 1.8 0 0 1 1.8-1.8h3.4a1.8 1.8 0 0 1 1.8 1.8V7" strokeLinecap="round" />
      <path d="M3.5 12.5h17" />
    </svg>
  );
}

function MicIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.9} className={className}>
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M6 11a6 6 0 0 0 12 0" strokeLinecap="round" />
      <path d="M12 17v3.5M9 20.5h6" strokeLinecap="round" />
    </svg>
  );
}

function MoneyIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className={className}>
      <rect x="3" y="6" width="18" height="12" rx="2" />
      <circle cx="12" cy="12" r="2.6" />
      <path d="M6.5 6.5v0M17.5 17.5v0" strokeLinecap="round" />
    </svg>
  );
}

function MoreIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
      <circle cx="5" cy="12" r="1.8" />
      <circle cx="12" cy="12" r="1.8" />
      <circle cx="19" cy="12" r="1.8" />
    </svg>
  );
}
