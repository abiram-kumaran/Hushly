"use client";

import { useState, useCallback } from "react";

interface AskResult {
  answer: string;
  entries: Array<{
    id: string;
    transcript: string;
    language: string;
    createdAt: string;
    amountPaise: number | null;
    status: string;
    personName: string | null;
    dueDate: string | null;
  }>;
  totalAmountPaise: number;
  provider: string;
}

function fmt(paise: number) {
  return `₹${(paise / 100).toLocaleString("en-IN")}`;
}

export function AskPanel({ onBack }: { onBack: () => void }) {
  const [question, setQuestion] = useState("");
  const [result, setResult] = useState<AskResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const ask = useCallback(async () => {
    if (!question.trim()) return;
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const res = await fetch("/api/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error?.message ?? "Could not answer that.");
      } else {
        setResult(data);
        // Read the answer aloud
        if (typeof speechSynthesis !== "undefined") {
          const u = new SpeechSynthesisUtterance(data.answer);
          u.lang = "en-IN";
          speechSynthesis.speak(u);
        }
      }
    } catch {
      setError("Network problem — try again.");
    }
    setLoading(false);
  }, [question]);

  return (
    <div className="space-y-4 pt-2">
      {/* Header with back arrow */}
      <div className="flex items-center gap-3">
        <button
          onClick={onBack}
          className="flex items-center justify-center h-9 w-9 rounded-full border border-text-light/40 text-text-light transition-all hover:border-accent hover:text-accent"
          aria-label="Go back"
        >
          ←
        </button>
        <h2 className="font-serif text-2xl font-bold text-maroon">Ask Hushly</h2>
      </div>

      {/* Search input card */}
      <div className="rounded-card border border-border bg-card p-4 shadow-card">
        <label htmlFor="ask-input" className="font-serif text-sm italic text-text-light">
          Ask anything about your entries
        </label>
        <div className="mt-3 flex gap-2">
          <input
            id="ask-input"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ramesh anna ku evlo baaki?"
            className="flex-1 border-b-2 border-text-light/40 bg-transparent px-0 py-2 font-serif text-base text-text placeholder:text-text-light/50 focus:border-accent focus:outline-none transition-colors"
            onKeyDown={(e) => e.key === "Enter" && ask()}
          />
          <button
            onClick={ask}
            disabled={loading}
            className="shrink-0 rounded-xl bg-maroon px-5 py-2 text-sm font-semibold text-white shadow-card transition-all hover:bg-maroon/90 disabled:opacity-50 min-h-[44px]"
          >
            {loading ? "…" : "Ask"}
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
          {error}{" "}
          <button className="ml-2 underline font-medium" onClick={ask}>
            Retry
          </button>
        </div>
      )}

      {result && (
        <div className="space-y-3">
          {/* Answer box */}
          <div className="rounded-card bg-maroon p-5 shadow-card-hover">
            <p
              className="font-serif text-2xl font-semibold leading-snug text-white"
              aria-live="polite"
            >
              {result.answer}
            </p>
            {result.totalAmountPaise > 0 && (
              <p className="mt-3 text-xs text-white/60">
                Total: {fmt(result.totalAmountPaise)} · {result.entries.length} entries · {result.provider}
              </p>
            )}
          </div>

          {/* Evidence cards */}
          {result.entries.map((e) => (
            <div
              key={e.id}
              className="rounded-card border-l-4 border-l-maroon bg-card shadow-card overflow-hidden"
            >
              <div className="px-4 py-4">
                <p className="text-sm italic text-text-light leading-relaxed">
                  &ldquo;{e.transcript}&rdquo;
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-text-light">
                  {e.amountPaise && (
                    <span className="font-serif font-bold text-maroon text-sm">
                      {fmt(e.amountPaise)}
                    </span>
                  )}
                  <span className="rounded-full bg-maroon/10 px-2 py-0.5 text-maroon">
                    {e.language}
                  </span>
                  <span>
                    {new Date(e.createdAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                  </span>
                  <span className="rounded-full bg-border/50 px-2 py-0.5">
                    {e.status}
                  </span>
                  {e.dueDate && (
                    <span>
                      due {new Date(e.dueDate).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata" })}
                    </span>
                  )}
                  {e.personName && (
                    <span className="font-medium text-text">{e.personName}</span>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
