"use client";

import { useState } from "react";

interface Health {
  stt: { status: string; provider: string };
  llm: { status: string; provider: string };
  tts: { status: string; provider: string };
}

function StatusDot({
  label,
  status,
}: {
  label: string;
  status: string;
}) {
  const [expanded, setExpanded] = useState(false);
  const live = status === "live";

  return (
    <span className="relative inline-block">
      <button
        onClick={() => setExpanded((v) => !v)}
        aria-label={`${label}: ${live ? "Live" : "Key not set"}`}
        className="flex items-center gap-1 text-xs text-text-light hover:text-accent transition-colors"
      >
        <span
          className={`h-1.5 w-1.5 rounded-full ${
            live ? "bg-success" : "bg-amber-500"
          }`}
        />
        <span className="hidden sm:inline">{label}</span>
      </button>
      {expanded && (
        <div className="absolute left-0 top-5 z-10 whitespace-nowrap rounded-lg border border-border bg-card px-3 py-2 text-xs text-text shadow-card-hover">
          <span
            className={`font-semibold ${live ? "text-success" : "text-amber-600"}`}
          >
            {live ? "● Live" : "● Key not set"}
          </span>
          <span className="ml-1 text-text-light">{label}</span>
        </div>
      )}
    </span>
  );
}

export function StatusBadges({ health }: { health: Health | null }) {
  return (
    <div className="mb-5 mt-1">
      {/* Header row: wordmark + status dots */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-serif text-3xl font-bold text-maroon leading-tight tracking-tight">
            Hushly
          </h1>
          <p className="mt-0.5 text-sm text-text-light">Murugan General Stores</p>
        </div>

        {/* Inline status dots */}
        <div className="flex items-center gap-3 pt-1">
          {health ? (
            <>
              <StatusDot label="Sarvam" status={health.stt.status} />
              <span className="text-border text-xs">·</span>
              <StatusDot label="Claude" status={health.llm.status} />
              <span className="text-border text-xs">·</span>
              <StatusDot label="TTS" status={health.tts.status} />
            </>
          ) : (
            <span className="h-1.5 w-1.5 rounded-full bg-border animate-pulse" />
          )}
        </div>
      </div>
    </div>
  );
}
