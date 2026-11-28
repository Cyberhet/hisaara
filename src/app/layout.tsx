import type { Metadata, Viewport } from "next";
import "./globals.css";
import { BottomNav } from "@/components/BottomNav";

export const metadata: Metadata = {
  title: "HISAARA — Every Promise, Remembered",
  description: "Voice-first work and financial management for India's informal workers.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#175E48",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="h-full">
      <body className="min-h-full bg-ivory text-ink antialiased">
        <main className="mx-auto min-h-screen w-full max-w-xl pb-28">{children}</main>
        <BottomNav />
      </body>
    </html>
  );
}
