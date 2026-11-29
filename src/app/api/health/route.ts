import { NextResponse } from "next/server";

export async function GET() {
  const sarvamKey = !!process.env.SARVAM_API_KEY;
  const anthropicKey = !!process.env.ANTHROPIC_API_KEY;

  return NextResponse.json({
    stt: {
      status: sarvamKey ? "live" : "key_not_set",
      provider: "sarvam",
    },
    llm: {
      status: anthropicKey ? "live" : "key_not_set",
      provider: "anthropic",
    },
    tts: {
      status: sarvamKey ? "live" : "key_not_set",
      provider: "sarvam",
    },
  });
}
