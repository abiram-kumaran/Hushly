"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import { MicButton, RecordingIndicator, MicPermissionFallback } from "@/components/MicButton";
import { SampleChips } from "@/components/SampleChips";
import { ConfirmCard } from "@/components/ConfirmCard";
import { StatusBadges } from "@/components/StatusBadges";
import { AskPanel } from "@/components/AskPanel";
import { SummaryCards } from "@/components/SummaryCards";
import { DueTodayList, RecentEntries } from "@/components/EntryList";

interface ParseResult {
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
}

interface Pending {
  parseResult: ParseResult;
  transcript: string;
  resolvedDueDate: string | null;
  dueLabel: string;
  source: "VOICE" | "SAMPLE" | "TYPED";
}

type Screen = "home" | "confirm" | "ask";

export default function Home() {
  const [screen, setScreen] = useState<Screen>("home");
  const [pending, setPending] = useState<Pending | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [saved, setSaved] = useState(0);
  const [health, setHealth] = useState<{ stt: { status: string; provider: string }; llm: { status: string; provider: string }; tts: { status: string; provider: string } } | null>(null);

  useEffect(() => {
    fetch("/api/health")
      .then((r) => r.json())
      .then(setHealth)
      .catch(() => setHealth(null));
  }, []);

  const runParse = useCallback(async (transcript: string, source: "VOICE" | "SAMPLE" | "TYPED", language: string) => {
    try {
      const res = await fetch("/api/entries/parse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ transcript, language }),
      });
      const data = await res.json();
      if (!res.ok) {
        setNotice(data.error?.message ?? "Could not parse that.");
        return;
      }
      setPending({
        parseResult: data.parseResult,
        transcript,
        resolvedDueDate: data.resolvedDueDate,
        dueLabel: data.dueLabel,
        source,
      });
      setScreen("confirm");
    } catch {
      setNotice("Network problem — please try again.");
    }
  }, []);

  const onSaved = useCallback(() => {
    setScreen("home");
    setPending(null);
    setSaved((s) => s + 1);
  }, []);

  return (
    <main className="min-h-screen bg-maroon-bg">
      <div className="mx-auto min-h-screen max-w-[480px] bg-maroon-bg px-4 pb-24 pt-6 shadow-[0_0_30px_rgba(74,22,34,0.06)] sm:my-0">
        {/* Status badges */}
        <StatusBadges health={health} />

        {notice && (
          <div className="mt-3 rounded-xl border border-blush bg-blush/20 px-4 py-3 text-sm text-maroon">
            {notice}
            <button
              className="ml-3 underline"
              onClick={() => setNotice(null)}
              aria-label="Dismiss notice"
            >
              OK
            </button>
          </div>
        )}

        {screen === "home" && (
          <HomeScreen
            health={health}
            onParse={runParse}
            onAsk={() => setScreen("ask")}
            savedTick={saved}
            onNotice={setNotice}
          />
        )}

        {screen === "confirm" && pending && (
          <ConfirmCard
            pending={pending}
            onSaved={onSaved}
            onReSpeak={(transcript) => {
              setScreen("home");
              runParse(transcript, pending.source, "en-IN");
            }}
            onNotice={setNotice}
          />
        )}
        {screen === "ask" && <AskPanel onBack={() => setScreen("home")} />}
      </div>
    </main>
  );
}

function HomeScreen({
  health,
  onParse,
  onAsk,
  savedTick,
  onNotice,
}: {
  health: { stt: { status: string; provider: string } } | null;
  onParse: (t: string, s: "VOICE" | "SAMPLE" | "TYPED", l: string) => void;
  onAsk: () => void;
  savedTick: number;
  onNotice: (msg: string) => void;
}) {
  const [typed, setTyped] = useState("");
  const sttKeyMissing = health?.stt.status === "key_not_set" || health === null;

  return (
    <div className="space-y-6">
      <SummaryCards savedTick={savedTick} />
      <DueTodayList savedTick={savedTick} onSaved={() => {}} />

      {/* Mic */}
      <MicButton
        onTranscript={(transcript, language) => onParse(transcript, "VOICE", language)}
        sttKeyMissing={sttKeyMissing}
        onNotice={onNotice}
      />

      {/* Ask */}
      <button
        onClick={onAsk}
        className="w-full rounded-2xl bg-maroon px-4 py-4 text-lg font-semibold text-white shadow-card transition-all active:scale-[0.98] min-h-[44px] hover:bg-maroon/90"
      >
        <span className="mr-2" aria-hidden>💬</span>
        Ask Hushly
      </button>

      {/* Sample chips */}
      <SampleChips onTranscript={(t, l) => onParse(t, "SAMPLE", l)} />

      {/* Typed input */}
      <div className="rounded-card border border-border bg-card p-4 shadow-card">
        <label htmlFor="typed-input" className="text-sm font-medium text-accent">
          Or type it
        </label>
        <div className="mt-2 flex gap-2">
          <input
            id="typed-input"
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            placeholder="Ramesh anna 450 baaki, Saturday tharuvaru"
            className="flex-1 rounded-lg border border-border bg-white px-3 py-2 text-base text-text placeholder:text-text-light/50 focus:outline-none focus:ring-2 focus:ring-maroon/20"
            onKeyDown={(e) => {
              if (e.key === "Enter" && typed.trim()) {
                onParse(typed.trim(), "TYPED", "en-IN");
                setTyped("");
              }
            }}
          />
          <button
            onClick={() => {
              if (typed.trim()) {
                onParse(typed.trim(), "TYPED", "en-IN");
                setTyped("");
              }
            }}
            className="rounded-lg bg-maroon px-4 text-white font-medium transition-all hover:bg-maroon/90 min-h-[44px]"
          >
            Add
          </button>
        </div>
      </div>

      <RecentEntries savedTick={savedTick} />
    </div>
  );
}
