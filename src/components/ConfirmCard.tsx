"use client";

import { useState, useEffect, useCallback } from "react";

interface Pending {
  parseResult: {
    type: string;
    direction: string | null;
    person_name: string | null;
    person_aliases: string[];
    amount_inr: number | null;
    due_text: string | null;
    title: string;
    confidence: number;
    needs_clarification: boolean;
    clarification_question: string | null;
  };
  transcript: string;
  resolvedDueDate: string | null;
  dueLabel: string;
  source: string;
}

interface Props {
  pending: Pending;
  onSaved: () => void;
  onReSpeak: (transcript: string) => void;
  onNotice: (msg: string) => void;
}

function formatINR(rupees: number | null): string | null {
  if (rupees === null || rupees === undefined) return null;
  const whole = Math.floor(rupees);
  return `₹${whole.toLocaleString("en-IN")}`;
}

function formatDueDate(iso: string | null): string | null {
  if (!iso) return null;
  const d = new Date(`${iso}T00:00:00+05:30`);
  return d.toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "Asia/Kolkata",
  });
}

function readAloud(text: string, language: string) {
  if (typeof speechSynthesis === "undefined") return;
  const u = new SpeechSynthesisUtterance(text);
  u.lang = language;
  speechSynthesis.speak(u);
}

const YES_WORDS = ["yes", "seri", "haan", "sari", "theek hai", "correct", "ok", "okay"];

export function ConfirmCard({ pending, onSaved, onReSpeak, onNotice }: Props) {
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [correction, setCorrection] = useState("");
  const [correctionRounds, setCorrectionRounds] = useState(0);
  const [edits, setEdits] = useState({
    person_name: pending.parseResult.person_name ?? "",
    amount_inr: pending.parseResult.amount_inr?.toString() ?? "",
    due_text: pending.parseResult.due_text ?? "",
  });

  const p = pending.parseResult;
  const dueDisplay = formatDueDate(pending.resolvedDueDate);
  const amountDisplay = formatINR(p.amount_inr);

  // Read-back aloud on mount
  useEffect(() => {
    const parts: string[] = [];
    if (p.person_name) parts.push(p.person_name);
    if (p.direction === "OWED_TO_ME") parts.push("owes you");
    else if (p.direction === "I_OWE") parts.push("you owe");
    if (amountDisplay) parts.push(amountDisplay);
    if (dueDisplay) parts.push(`due ${dueDisplay}`);
    const sentence = parts.length > 0 ? `${parts.join(", ")}. Correct?` : `${p.title}. Correct?`;
    readAloud(sentence, "en-IN");
  }, [p, amountDisplay, dueDisplay]);

  const save = useCallback(async () => {
    setSaving(true);
    const finalParse = {
      ...p,
      person_name: edits.person_name || p.person_name,
      amount_inr: edits.amount_inr ? parseFloat(edits.amount_inr) : p.amount_inr,
      due_text: edits.due_text || p.due_text,
    };
    try {
      const res = await fetch("/api/entries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          parseResult: finalParse,
          transcript: pending.transcript,
          language: "en-IN",
          source: pending.source,
          resolvedDueDate: pending.resolvedDueDate,
        }),
      });
      const data = await res.json();
      if (res.status === 409) {
        onNotice(data.error?.message ?? "Person is ambiguous — please retry.");
        setSaving(false);
        return;
      }
      if (!res.ok) {
        onNotice(data.error?.message ?? "Save failed.");
        setSaving(false);
        return;
      }
      onSaved();
    } catch {
      onNotice("Network problem while saving.");
    }
    setSaving(false);
  }, [p, edits, pending, onSaved, onNotice]);

  const handleYes = useCallback(() => {
    const spoken = correction.trim().toLowerCase();
    if (spoken && !YES_WORDS.includes(spoken) && correctionRounds < 2) {
      // It's a correction — re-parse
      setCorrectionRounds((r) => r + 1);
      onReSpeak(spoken);
      return;
    }
    if (spoken && YES_WORDS.includes(spoken)) {
      save();
      return;
    }
    save();
  }, [correction, correctionRounds, onReSpeak, save]);

  const directionLabel =
    p.direction === "OWED_TO_ME" ? "Owes you" : p.direction === "I_OWE" ? "You owe" : "";
  const confident = p.confidence >= 0.6;

  return (
    <div className="space-y-4" role="dialog" aria-label="Confirm entry">
      <div className="overflow-hidden rounded-card shadow-card-hover">
        {/* Full-bleed maroon header */}
        <div className="bg-maroon px-5 py-4">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-xl font-semibold text-white">
              Confirm entry
            </h2>
            <span
              className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                confident
                  ? "bg-success/25 text-white"
                  : "bg-amber-400/90 text-text"
              }`}
              aria-label={`Confidence ${Math.round(p.confidence * 100)}%`}
            >
              {Math.round(p.confidence * 100)}% confident
            </span>
          </div>
        </div>

        <div className="bg-card px-5 py-5">
          {!editing ? (
            <div className="space-y-4">
              {p.needs_clarification && p.clarification_question && (
                <p className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
                  {p.clarification_question}
                </p>
              )}

              {/* Person name + direction */}
              <div className="flex items-baseline flex-wrap gap-2">
                <p className="font-serif text-3xl font-bold text-text leading-tight">
                  {p.person_name ?? "Entry"}
                </p>
                {directionLabel && (
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wide ${
                      p.direction === "I_OWE"
                        ? "bg-error/10 text-error"
                        : "bg-success/10 text-success"
                    }`}
                  >
                    {directionLabel}
                  </span>
                )}
              </div>

              {/* Amount */}
              {amountDisplay && (
                <p className="font-serif text-5xl font-bold text-maroon leading-none tracking-tight">
                  {amountDisplay}
                </p>
              )}

              {/* Due date */}
              {dueDisplay && (
                <p className="font-serif text-base italic text-accent">
                  Due {dueDisplay}
                </p>
              )}

              {/* Original transcript */}
              <blockquote className="border-l-4 border-l-maroon/50 rounded-r-lg bg-blush/10 px-4 py-3 text-sm italic text-text-light leading-relaxed">
                &ldquo;{pending.transcript}&rdquo;
              </blockquote>
            </div>
          ) : (
            <div className="space-y-3">
              <div>
                <label htmlFor="edit-person" className="text-sm font-medium text-text-light">Person</label>
                <input
                  id="edit-person"
                  value={edits.person_name}
                  onChange={(e) => setEdits({ ...edits, person_name: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-border bg-white px-3 py-2 text-base text-text focus:outline-none focus:ring-2 focus:ring-maroon/20"
                />
              </div>
              <div>
                <label htmlFor="edit-amount" className="text-sm font-medium text-text-light">Amount (₹)</label>
                <input
                  id="edit-amount"
                  value={edits.amount_inr}
                  onChange={(e) => setEdits({ ...edits, amount_inr: e.target.value })}
                  inputMode="numeric"
                  className="mt-1 w-full rounded-lg border border-border bg-white px-3 py-2 text-base text-text focus:outline-none focus:ring-2 focus:ring-maroon/20"
                />
              </div>
              <div>
                <label htmlFor="edit-due" className="text-sm font-medium text-text-light">Due</label>
                <input
                  id="edit-due"
                  value={edits.due_text}
                  onChange={(e) => setEdits({ ...edits, due_text: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-border bg-white px-3 py-2 text-base text-text focus:outline-none focus:ring-2 focus:ring-maroon/20"
                />
              </div>
            </div>
          )}

          {/* Action buttons */}
          <div className="mt-5 space-y-2">
            <button
              onClick={handleYes}
              disabled={saving || p.needs_clarification}
              className="w-full rounded-xl bg-success px-4 py-4 text-lg font-semibold text-white shadow-card transition-all active:scale-[0.98] disabled:opacity-50 min-h-[44px] hover:bg-success/90"
            >
              {saving ? "Saving…" : "Yes, save it"}
            </button>
            <button
              onClick={() => setEditing((e) => !e)}
              className="w-full rounded-xl border-2 border-maroon px-4 py-3 font-semibold text-maroon transition-all hover:bg-maroon hover:text-white min-h-[44px]"
            >
              {editing ? "Done" : "Edit"}
            </button>
          </div>

          {p.needs_clarification && (
            <p className="mt-2 text-xs text-accent">
              Answer the question above first — nothing is saved until then.
            </p>
          )}

          {/* Correction round tracker */}
          {correctionRounds >= 1 && (
            <div className="mt-3">
              <label htmlFor="spoken-response" className="text-sm font-medium text-text-light">
                Or type/say your answer
              </label>
              <input
                id="spoken-response"
                value={correction}
                onChange={(e) => setCorrection(e.target.value)}
                placeholder="yes / seri / haan — or a correction"
                className="mt-1 w-full rounded-lg border border-border bg-white px-3 py-2 text-base text-text focus:outline-none focus:ring-2 focus:ring-maroon/20"
                onKeyDown={(e) => e.key === "Enter" && handleYes()}
              />
              {correctionRounds >= 2 && (
                <p className="mt-1 text-xs text-error">
                  Two corrections tried — the card is now editable, or use Yes to save as shown.
                </p>
              )}
            </div>
          )}
          {!editing && (
            <button
              onClick={() => setCorrectionRounds((r) => Math.max(1, r))}
              className="mt-3 text-sm text-maroon underline hover:text-maroon/80"
            >
              Say a correction instead
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
