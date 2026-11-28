"use client";

import { useEffect, useRef, useState } from "react";

type SpeechRecognitionLike = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start: () => void;
  stop: () => void;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
};
interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }>;
}

const LANG_MAP: Record<string, string> = { "hi-en": "hi-IN", hi: "hi-IN", gu: "gu-IN", en: "en-IN" };

function getSpeechRecognitionCtor(): (new () => SpeechRecognitionLike) | undefined {
  if (typeof window === "undefined") return undefined;
  return (
    (window as unknown as { SpeechRecognition?: new () => SpeechRecognitionLike; webkitSpeechRecognition?: new () => SpeechRecognitionLike })
      .SpeechRecognition ?? (window as unknown as { webkitSpeechRecognition?: new () => SpeechRecognitionLike }).webkitSpeechRecognition
  );
}

export function speak(text: string, language = "hi-en") {
  if (typeof window === "undefined" || !window.speechSynthesis) return;
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = LANG_MAP[language] ?? "en-IN";
  window.speechSynthesis.speak(utterance);
}

export function VoiceMic({
  language = "hi-en",
  onFinalTranscript,
}: {
  language?: string;
  onFinalTranscript: (text: string) => void;
}) {
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState("");
  // Starts true on both server and client so hydration never mismatches —
  // browser feature detection can only safely run after mount, in the
  // effect below, which corrects this if speech recognition is absent.
  const [supported, setSupported] = useState(true);
  const [typed, setTyped] = useState("");
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  useEffect(() => {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setSupported(false);
      return;
    }
    const recognition = new Ctor();
    recognition.lang = LANG_MAP[language] ?? "en-IN";
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.onresult = (event) => {
      let finalText = "";
      let interimText = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        if (result.isFinal) finalText += result[0].transcript;
        else interimText += result[0].transcript;
      }
      setInterim(interimText);
      if (finalText.trim()) {
        onFinalTranscript(finalText.trim());
        setInterim("");
      }
    };
    recognition.onerror = () => setListening(false);
    recognition.onend = () => setListening(false);
    recognitionRef.current = recognition;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [language]);

  function toggleListening() {
    if (!recognitionRef.current) return;
    if (listening) {
      recognitionRef.current.stop();
      setListening(false);
    } else {
      setInterim("");
      recognitionRef.current.start();
      setListening(true);
    }
  }

  return (
    <div className="flex flex-col items-center gap-5">
      {supported ? (
        <>
          <button
            type="button"
            onClick={toggleListening}
            aria-pressed={listening}
            aria-label={listening ? "Stop listening" : "Start speaking"}
            className={`relative flex h-28 w-28 items-center justify-center rounded-full text-ivory shadow-lg transition-colors ${
              listening ? "bg-gold animate-mic-pulse" : "bg-emerald hover:bg-emerald-dark"
            }`}
          >
            {listening ? <MicWaves /> : <MicIcon />}
          </button>
          <p className="min-h-[1.5rem] max-w-xs text-center text-sm text-ink-soft">
            {listening ? interim || "Listening…" : "Tap the mic and speak naturally"}
          </p>
        </>
      ) : (
        <p className="max-w-xs text-center text-sm text-ink-soft">
          Voice input isn&apos;t supported in this browser. Type what happened instead.
        </p>
      )}

      <form
        className="flex w-full max-w-sm gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (typed.trim()) {
            onFinalTranscript(typed.trim());
            setTyped("");
          }
        }}
      >
        <input
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          placeholder="Or type here…"
          className="flex-1 rounded-xl border border-ink/15 bg-white px-3.5 py-2.5 text-sm text-ink focus:border-emerald focus:outline-none focus:ring-2 focus:ring-emerald/20"
        />
        <button type="submit" className="rounded-xl bg-sage px-4 py-2.5 text-sm font-semibold text-emerald-dark">
          Send
        </button>
      </form>
    </div>
  );
}

function MicIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} className="h-10 w-10">
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M6 11a6 6 0 0 0 12 0" strokeLinecap="round" />
      <path d="M12 17v3.5M9 20.5h6" strokeLinecap="round" />
    </svg>
  );
}

function MicWaves() {
  return (
    <div className="flex h-10 items-end gap-1">
      {[0, 1, 2, 3, 4].map((i) => (
        <span
          key={i}
          className="w-1.5 rounded-full bg-ivory"
          style={{ animation: "mic-wave 0.9s ease-in-out infinite", animationDelay: `${i * 0.12}s` }}
        />
      ))}
    </div>
  );
}
