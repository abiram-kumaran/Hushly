/**
 * Sarvam TTS adapter — the ONLY file with Sarvam text-to-speech details.
 * Docs (checked 2026-11-29): https://docs.sarvam.ai/api-reference/text-to-speech/convert
 *   POST https://api.sarvam.ai/text-to-speech
 *   Body: { text, language_code, speaker?, model? }
 *   Auth: header `api-subscription-key: <SARVAM_API_KEY>`
 *   Response: { audios: string[] } — base64-encoded WAV, must decode before use
 *   Model used: bulbul:v3, speaker: shubh (default, all-language)
 */
import type { LangCode } from "../schemas";

const SARVAM_TTS_URL = "https://api.sarvam.ai/text-to-speech";

export function isTTSLive(): boolean {
  return !!process.env.SARVAM_API_KEY;
}

export async function sarvamSynthesize(
  text: string,
  language: LangCode
): Promise<ArrayBuffer | null> {
  const key = process.env.SARVAM_API_KEY;
  if (!key) return null;

  let resp: Response;
  try {
    resp = await fetch(SARVAM_TTS_URL, {
      method: "POST",
      headers: {
        "api-subscription-key": key,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        text: text.slice(0, 2500),
        language_code: language,
        model: "bulbul:v3",
        speaker: "shubh",
        pace: 1.0,
      }),
    });
  } catch {
    return null; // network failure → client uses speechSynthesis
  }

  if (!resp.ok) return null;

  const data = (await resp.json()) as { audios?: string[] };
  if (!data.audios?.[0]) return null;

  // decode base64 → ArrayBuffer
  const b64 = data.audios[0];
  const binary = atob(b64);
  const buf = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) buf[i] = binary.charCodeAt(i);
  return buf.buffer;
}
