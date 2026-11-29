"use client";

import { useState, useRef, useCallback, useEffect } from "react";

interface Props {
  onTranscript: (transcript: string, language: string) => void;
  sttKeyMissing: boolean;
  onNotice: (msg: string) => void;
}

type MicState = "idle" | "recording" | "processing" | "denied";

const SILENCE_THRESHOLD = 0.015;
const SILENCE_DURATION_MS = 2500;
const MAX_DURATION_MS = 30_000;

export function MicButton({ onTranscript, sttKeyMissing, onNotice }: Props) {
  const [micState, setMicState] = useState<MicState>("idle");
  const [elapsed, setElapsed] = useState(0);
  const mediaRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const silenceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const maxTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const elapsedRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const silenceRetryRef = useRef(0);
  const webSpeechRef = useRef<SpeechRecognition | null>(null);

  const stopAll = useCallback(() => {
    if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
    if (maxTimerRef.current) clearTimeout(maxTimerRef.current);
    if (elapsedRef.current) clearInterval(elapsedRef.current);
    if (streamRef.current) streamRef.current.getTracks().forEach((t) => t.stop());
    setElapsed(0);
  }, []);

  // ── Web Speech fallback ──────────────────────────────────────────────────
  const startWebSpeech = useCallback(() => {
    const Ctor =
      (window as typeof window & { SpeechRecognition?: typeof SpeechRecognition }).SpeechRecognition ||
      (window as typeof window & { webkitSpeechRecognition?: typeof SpeechRecognition }).webkitSpeechRecognition;
    if (!Ctor) {
      onNotice("Voice not supported in this browser — please type below.");
      setMicState("idle");
      return;
    }
    const sr = new Ctor();
    sr.continuous = false;
    sr.interimResults = false;
    sr.maxAlternatives = 1;
    // We use a broad language list since the speech is mixed
    sr.lang = "hi-IN";
    webSpeechRef.current = sr;
    setMicState("recording");
    sr.onresult = (e: SpeechRecognitionEvent) => {
      const transcript = e.results[0]?.[0]?.transcript ?? "";
      setMicState("idle");
      if (!transcript.trim()) {
        onNotice("I didn't hear anything.");
      } else {
        onTranscript(transcript, "en-IN");
      }
    };
    sr.onerror = (e: SpeechRecognitionErrorEvent) => {
      setMicState("idle");
      if (e.error === "not-allowed") {
        setMicState("denied");
      } else if (e.error === "no-speech") {
        silenceRetryRef.current += 1;
        if (silenceRetryRef.current >= 2) {
          onNotice("I didn't hear anything. Try typing below.");
        } else {
          onNotice("I didn't hear anything.");
        }
      }
    };
    sr.onend = () => { if (micState === "recording") setMicState("idle"); };
    sr.start();
  }, [micState, onNotice, onTranscript]);

  // ── MediaRecorder + live upload ─────────────────────────────────────────
  const startRecording = useCallback(async () => {
    if (sttKeyMissing) {
      startWebSpeech();
      return;
    }
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      setMicState("denied");
      return;
    }
    streamRef.current = stream;
    chunksRef.current = [];

    const ctx = new AudioContext();
    const src = ctx.createMediaStreamSource(stream);
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 512;
    src.connect(analyser);
    analyserRef.current = analyser;

    const recorder = new MediaRecorder(stream, { mimeType: "audio/webm" });
    mediaRef.current = recorder;
    recorder.ondataavailable = (e) => { if (e.data.size > 0) chunksRef.current.push(e.data); };
    recorder.onstop = async () => {
      setMicState("processing");
      const blob = new Blob(chunksRef.current, { type: "audio/webm" });
      const form = new FormData();
      form.append("audio", blob, "audio.webm");
      try {
        const res = await fetch("/api/transcribe", { method: "POST", body: form });
        if (res.status === 401) {
          // Key not set during this request — fall back
          startWebSpeech();
          return;
        }
        const data = await res.json();
        if (!res.ok) {
          onNotice(data.error?.message ?? "Transcription failed.");
        } else {
          onTranscript(data.transcript, data.language);
        }
      } catch {
        onNotice("Network problem during transcription.");
      }
      setMicState("idle");
    };

    recorder.start();
    setMicState("recording");
    setElapsed(0);
    elapsedRef.current = setInterval(() => setElapsed((s) => s + 1), 1000);

    // Silence detection
    const buf = new Float32Array(analyser.fftSize);
    const checkSilence = () => {
      analyser.getFloatTimeDomainData(buf);
      const rms = Math.sqrt(buf.reduce((s, v) => s + v * v, 0) / buf.length);
      if (rms < SILENCE_THRESHOLD) {
        if (!silenceTimerRef.current) {
          silenceTimerRef.current = setTimeout(() => {
            if (recorder.state === "recording") recorder.stop();
            stopAll();
          }, SILENCE_DURATION_MS);
        }
      } else {
        if (silenceTimerRef.current) {
          clearTimeout(silenceTimerRef.current);
          silenceTimerRef.current = null;
        }
      }
      if (recorder.state === "recording") requestAnimationFrame(checkSilence);
    };
    requestAnimationFrame(checkSilence);

    // Hard cap
    maxTimerRef.current = setTimeout(() => {
      if (recorder.state === "recording") recorder.stop();
      stopAll();
    }, MAX_DURATION_MS);
  }, [sttKeyMissing, startWebSpeech, onTranscript, onNotice, stopAll]);

  const stopRecording = useCallback(() => {
    if (mediaRef.current?.state === "recording") {
      mediaRef.current.stop();
      stopAll();
    } else if (webSpeechRef.current) {
      webSpeechRef.current.stop();
      setMicState("idle");
    }
  }, [stopAll]);

  const handleTap = useCallback(() => {
    if (micState === "idle") startRecording();
    else if (micState === "recording") stopRecording();
  }, [micState, startRecording, stopRecording]);

  if (micState === "denied") {
    return <MicPermissionFallback />;
  }

  const isRecording = micState === "recording";
  const isProcessing = micState === "processing";

  return (
    <div className="flex flex-col items-center gap-4 py-2">
      {/* Mic button with pulsing rings */}
      <div className="relative flex items-center justify-center">
        {/* Pulsing rings (only when recording) */}
        {isRecording && (
          <>
            <span
              className="animate-mic-pulse absolute h-24 w-24 rounded-full bg-maroon"
              aria-hidden
            />
            <span
              className="animate-mic-pulse-2 absolute h-24 w-24 rounded-full bg-maroon"
              aria-hidden
            />
          </>
        )}

        <button
          aria-label={micState === "idle" ? "Tap to speak" : "Tap to stop recording"}
          onClick={handleTap}
          disabled={isProcessing}
          className={`relative z-10 h-24 w-24 rounded-full shadow-mic transition-all focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-maroon/40 ${
            isProcessing
              ? "cursor-wait bg-maroon/60 text-white"
              : "bg-maroon text-white active:scale-95 hover:bg-maroon/90"
          }`}
        >
          {/* Processing spinner ring */}
          {isProcessing && (
            <span
              className="absolute inset-1 rounded-full border-2 border-white/30 border-t-white animate-spin"
              aria-hidden
            />
          )}
          <span className="relative text-3xl" aria-hidden>
            {isProcessing ? "⏳" : "🎙"}
          </span>
        </button>
      </div>

      {/* Label below button */}
      <span
        className="text-sm font-medium text-accent tracking-wide"
        aria-live="polite"
      >
        {micState === "idle" && "Tap to speak"}
        {isRecording && (
          <span className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-error animate-pulse" aria-hidden />
            Listening… {elapsed}s
          </span>
        )}
        {isProcessing && "Transcribing…"}
      </span>
    </div>
  );
}

export function MicPermissionFallback() {
  return (
    <div className="rounded-card border border-blush bg-blush/20 p-5 shadow-card">
      <div className="flex items-start gap-3">
        <span className="text-2xl" aria-hidden>🎙</span>
        <div>
          <p className="font-semibold text-maroon">Microphone access denied</p>
          <p className="mt-1 text-sm text-maroon/80">
            Enable it in your browser settings to use voice input. You can still use sample chips or type below.
          </p>
        </div>
      </div>
    </div>
  );
}

export function RecordingIndicator({ elapsed }: { elapsed: number }) {
  return (
    <div className="flex items-center gap-2">
      <span className="h-2 w-2 rounded-full bg-error animate-pulse" aria-hidden />
      <span className="text-sm font-medium text-text">Recording… {elapsed}s</span>
    </div>
  );
}
