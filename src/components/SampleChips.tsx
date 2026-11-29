"use client";

import { useState } from "react";

interface Sample {
  id: number;
  label: string;
  text: string;
  lang: string;
  langDot: string;
  langCode: string;
}

const SAMPLES: Sample[] = [
  { id: 1, label: "Tamil-English", text: "Ramesh anna 450 baaki, Saturday tharuvaru", lang: "ta-IN", langDot: "🟤", langCode: "ta" },
  { id: 2, label: "Hindi-English", text: "Sunita ji ka 1200 rupaye baaki hai, parso dene ko bola hai", lang: "hi-IN", langDot: "🔵", langCode: "hi" },
  { id: 3, label: "English", text: "I owe the milk supplier 3500 rupees, I will pay on Monday", lang: "en-IN", langDot: "⚪", langCode: "en" },
  { id: 4, label: "Correction", text: "Lakshmi akka 600... no no, 650 rupees, naalaiku kodukkanum", lang: "ta-IN", langDot: "🟤", langCode: "ta" },
  { id: 5, label: "Memory", text: "Remind me the book Priya recommended is Atomic Habits", lang: "en-IN", langDot: "⚪", langCode: "en" },
];

interface Props {
  onTranscript: (text: string, language: string) => void;
}

export function SampleChips({ onTranscript }: Props) {
  const [activeId, setActiveId] = useState<number | null>(null);

  const speak = (sample: Sample) => {
    setActiveId(sample.id);
    if (typeof speechSynthesis !== "undefined") {
      const utterance = new SpeechSynthesisUtterance(sample.text);
      utterance.lang = sample.lang;
      const voices = speechSynthesis.getVoices();
      const voice = voices.find(
        (v) => v.lang === sample.lang || v.lang.startsWith(sample.lang.split("-")[0])
      );
      if (voice) {
        utterance.voice = voice;
        speechSynthesis.speak(utterance);
      }
    }
    onTranscript(sample.text, sample.lang);
  };

  const active = SAMPLES.find((s) => s.id === activeId);

  return (
    <div className="rounded-card border border-border bg-card p-4 shadow-card">
      {/* Section header */}
      <p className="mb-3 font-serif text-sm italic text-text-light">
        Try a sample
      </p>

      {/* Chips */}
      <div className="flex flex-wrap gap-2">
        {SAMPLES.map((s) => (
          <button
            key={s.id}
            onClick={() => speak(s)}
            aria-label={`${s.label}: ${s.text}`}
            className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-medium transition-all active:scale-95 min-h-[36px] ${
              activeId === s.id
                ? "border-maroon bg-maroon text-white shadow-sm"
                : "border-text-light/40 bg-blush/20 text-maroon hover:border-maroon hover:bg-maroon hover:text-white"
            }`}
          >
            <span aria-hidden>{s.langDot}</span>
            {s.label}
          </button>
        ))}
      </div>

      {/* Transcript preview on tap */}
      {active && (
        <p className="mt-3 rounded-lg border border-border bg-blush/20 px-3 py-2 text-xs italic text-text-light leading-relaxed">
          &ldquo;{active.text}&rdquo;
        </p>
      )}
    </div>
  );
}
