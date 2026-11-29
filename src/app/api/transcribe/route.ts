import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit } from "@/lib/rateLimit";
import { sarvamTranscribe, STTError, isSTTLive } from "@/lib/providers/stt";
import { apiError } from "@/lib/schemas";
import type { LangCode } from "@/lib/schemas";

export async function POST(req: NextRequest) {
  const { allowed } = checkRateLimit("transcribe");
  if (!allowed) return NextResponse.json(apiError("RATE_LIMITED", "Too many requests"), { status: 429 });

  if (!isSTTLive()) {
    return NextResponse.json(apiError("STT_KEY_NOT_SET", "Sarvam API key is not configured — use browser Web Speech API instead"), { status: 401 });
  }

  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return NextResponse.json(apiError("INVALID_INPUT", "Expected multipart/form-data"), { status: 400 });
  }

  const audioFile = formData.get("audio") as File | null;
  if (!audioFile) return NextResponse.json(apiError("INVALID_INPUT", "No audio field"), { status: 400 });

  const MAX_BYTES = 10 * 1024 * 1024;
  if (audioFile.size > MAX_BYTES) return NextResponse.json(apiError("AUDIO_TOO_LARGE", "Audio exceeds 10 MB"), { status: 413 });

  const langHint = (formData.get("language") ?? undefined) as LangCode | undefined;
  const buffer = await audioFile.arrayBuffer();

  try {
    const result = await sarvamTranscribe(buffer, langHint);
    return NextResponse.json(result);
  } catch (e) {
    if (e instanceof STTError) {
      const status = e.code === "STT_KEY_NOT_SET" ? 401 : e.code === "STT_AUDIO_TOO_LARGE" ? 413 : 502;
      return NextResponse.json(apiError(e.code, e.message), { status });
    }
    return NextResponse.json(apiError("STT_PROVIDER_FAILED", "Transcription failed"), { status: 502 });
  }
}
