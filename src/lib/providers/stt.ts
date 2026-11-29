/**
 * Sarvam STT adapter — the ONLY file with Sarvam speech-to-text details.
 * Docs (checked 2026-11-29): https://docs.sarvam.ai/api-reference/speech-to-text/transcribe
 *   POST https://api.sarvam.ai/speech-to-text
 *   multipart/form-data: file (WAV/MP3/WebM/...), model=saaras:v4 (default),
 *   language_code (BCP-47, optional), mode (default transcribe)
 *   Auth: header `api-subscription-key: <SARVAM_API_KEY>`
 *   Response: { transcripts: string, language_code: string, ... }
 */
import type { LangCode } from "../schemas";

const SARVAM_STT_URL = "https://api.sarvam.ai/speech-to-text";

export function isSTTLive(): boolean {
  return !!process.env.SARVAM_API_KEY;
}

export class STTError extends Error {
  constructor(
    public code:
      | "STT_KEY_NOT_SET"
      | "STT_AUDIO_TOO_LARGE"
      | "STT_PROVIDER_FAILED",
    message: string
  ) {
    super(message);
  }
}

export async function sarvamTranscribe(
  audio: ArrayBuffer,
  langHint?: LangCode
): Promise<{ transcript: string; language: LangCode; provider: "sarvam" }> {
  const key = process.env.SARVAM_API_KEY;
  if (!key) {
    throw new STTError("STT_KEY_NOT_SET", "Sarvam API key is not set");
  }
  if (audio.byteLength > 10 * 1024 * 1024) {
    throw new STTError("STT_AUDIO_TOO_LARGE", "Audio exceeds the 10 MB limit");
  }

  const form = new FormData();
  // WebM/Opus from MediaRecorder is accepted by the API; pass as file.webm
  const blob = new Blob([audio], { type: "audio/webm" });
  form.append("file", blob, "audio.webm");
  form.append("model", "saaras:v4");
  form.append("mode", "transcribe");
  if (langHint && langHint !== "en-IN") form.append("language_code", langHint);

  let resp: Response;
  try {
    resp = await fetch(SARVAM_STT_URL, {
      method: "POST",
      headers: { "api-subscription-key": key },
      body: form,
    });
  } catch (e) {
    throw new STTError(
      "STT_PROVIDER_FAILED",
      `Sarvam STT request failed: ${e instanceof Error ? e.message : "network error"}`
    );
  }

  if (!resp.ok) {
    throw new STTError(
      "STT_PROVIDER_FAILED",
      `Sarvam STT returned ${resp.status}`
    );
  }

  const data = (await resp.json()) as {
    transcripts?: string[] | string;
    language_code?: string;
  };
  const transcript = Array.isArray(data.transcripts)
    ? data.transcripts.join(" ")
    : data.transcripts ?? "";

  const langMap: Record<string, LangCode> = {
    "ta-IN": "ta-IN",
    "hi-IN": "hi-IN",
    "en-IN": "en-IN",
  };
  const language = langMap[data.language_code ?? ""] ?? "en-IN";

  return { transcript, language, provider: "sarvam" };
}
