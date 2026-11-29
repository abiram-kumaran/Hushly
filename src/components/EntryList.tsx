"use client";

import { useEffect, useState } from "react";

interface Entry {
  id: string;
  title: string;
  personName: string | null;
  amountPaise: number | null;
  direction: string | null;
  dueDate: string | null;
  status: string;
  type: string;
  transcript: string;
  language: string;
  createdAt: string;
}

function fmt(paise: number): string {
  return `₹${(paise / 100).toLocaleString("en-IN")}`;
}

function dateLabel(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", timeZone: "Asia/Kolkata" });
}

export function DueTodayList({ savedTick, onSaved }: { savedTick: number; onSaved: () => void }) {
  const [entries, setEntries] = useState<Entry[]>([]);
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

  useEffect(() => {
    fetch(`/api/entries?status=PENDING&from=${today}&to=${today}`)
      .then((r) => r.json())
      .then((d) => setEntries(d.entries ?? []))
      .catch(() => {});
  }, [savedTick, today]);

  if (entries.length === 0) {
    return null;
  }

  return (
    <div className="rounded-card border border-border bg-card shadow-card overflow-hidden">
      {/* Section header with maroon left-border accent */}
      <div className="flex items-center gap-3 px-4 py-3 border-b border-border">
        <span className="h-5 w-1 rounded-full bg-maroon" aria-hidden />
        <p className="font-serif text-sm font-semibold text-text">Due today</p>
      </div>

      <ul className="divide-y divide-border px-4">
        {entries.map((e) => (
          <li key={e.id} className="flex items-center justify-between gap-3 py-3">
            <div className="min-w-0 flex-1">
              <p className="font-serif font-semibold text-text truncate">{e.title}</p>
              {e.amountPaise && (
                <p
                  className={`text-sm font-medium mt-0.5 ${
                    e.direction === "I_OWE" ? "text-error" : "text-success"
                  }`}
                >
                  {fmt(e.amountPaise)}
                </p>
              )}
            </div>
            <button
              onClick={async () => {
                await fetch(`/api/entries/${e.id}`, {
                  method: "PATCH",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ status: "DONE" }),
                });
                onSaved();
              }}
              className="shrink-0 rounded-lg bg-success px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition-all hover:bg-success/90 active:scale-95 min-h-[36px]"
            >
              Mark paid
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function StatusPill({ status }: { status: string }) {
  const styles: Record<string, string> = {
    PENDING: "bg-amber-100 text-amber-700",
    DONE:    "bg-success/10 text-success",
    SNOOZED: "bg-accent/10 text-accent",
  };
  return (
    <span
      className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
        styles[status] ?? "bg-border/20 text-text-light"
      }`}
    >
      {status}
    </span>
  );
}

function directionAccent(direction: string | null, type: string): string {
  if (direction === "OWED_TO_ME") return "bg-success";
  if (direction === "I_OWE") return "bg-error";
  return "bg-maroon";
}

export function RecentEntries({ savedTick }: { savedTick: number }) {
  const [entries, setEntries] = useState<Entry[]>([]);

  useEffect(() => {
    fetch("/api/entries")
      .then((r) => r.json())
      .then((d) => setEntries((d.entries ?? []).slice(0, 8)))
      .catch(() => {});
  }, [savedTick]);

  if (entries.length === 0) return null;

  return (
    <div className="rounded-card border border-border bg-card shadow-card overflow-hidden">
      {/* Section header */}
      <div className="px-4 py-3 border-b border-border">
        <p className="font-serif text-sm font-semibold text-text">Recent</p>
      </div>

      <ul className="divide-y divide-border">
        {entries.map((e) => (
          <li key={e.id} className="flex items-stretch">
            {/* Left accent bar */}
            <span
              className={`w-1 shrink-0 ${directionAccent(e.direction, e.type)}`}
              aria-hidden
            />
            <div className="flex flex-1 items-start justify-between gap-2 px-4 py-3">
              <div className="min-w-0 flex-1">
                <p className="font-serif font-semibold text-text truncate leading-snug">
                  {e.title}
                </p>
                {e.transcript && (
                  <p className="mt-0.5 text-xs italic text-text-light truncate">
                    &ldquo;{e.transcript}&rdquo;
                  </p>
                )}
              </div>
              <div className="shrink-0 text-right">
                {e.amountPaise ? (
                  <p
                    className={`font-serif text-sm font-bold leading-snug ${
                      e.direction === "I_OWE" ? "text-error" : "text-success"
                    }`}
                  >
                    {fmt(e.amountPaise)}
                  </p>
                ) : null}
                <div className="mt-0.5">
                  <StatusPill status={e.status} />
                </div>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
