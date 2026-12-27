import { trackCall } from "./provider-health.mjs";
import { allowsBrowserRequest, readBytes, readJson } from "./http.mjs";
import { createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import type { Locale } from "@/components/ui/language-switcher";

const languages = { en: "en-IN", mr: "mr-IN", hi: "hi-IN" };
const locale = z.enum(["en", "mr", "hi"]);
const headers = { "Cache-Control": "private, no-store" };
const maxWav = 44 + 20 * 16000 * 2;
const speech = z.strictObject({
  text: z.string().min(1).max(650), locale,
  expires: z.number().int().positive(), signature: z.string().regex(/^[a-f0-9]{64}$/),
});
export type Speech = z.infer<typeof speech>;

function sign(key: string, text: string, language: Locale, expires: number) {
  return createHmac("sha256", key).update(JSON.stringify(["sayso-read", text, language, expires])).digest();
}

// Only issue playback for displayed answers. Never accept arbitrary text for synthesis.
export function issueSpeech(text: string, language: Locale): Speech | undefined {
  const key = process.env.SARVAM_API_KEY?.trim();
  if (!key || !text || text.length > 650) return;
  const expires = Date.now() + 15 * 60_000;
  return { text, locale: language, expires, signature: sign(key, text, language, expires).toString("hex") };
}

function fail(code: string, status: number) {
  return Response.json({ code }, { status, headers });
}

// Accept only the mono 16 kHz PCM format emitted by the recorder. The size
// and header checks bound the duration independently of the browser timer.
function validWav(b: Buffer) {
  return b.length >= 44 + 8000 && b.length % 2 === 0 &&
    b.toString("latin1", 0, 4) === "RIFF" && b.readUInt32LE(4) === b.length - 8 &&
    b.toString("latin1", 8, 16) === "WAVEfmt " && b.readUInt32LE(16) === 16 &&
    b.readUInt16LE(20) === 1 && b.readUInt16LE(22) === 1 && b.readUInt32LE(24) === 16000 &&
    b.readUInt32LE(28) === 32000 && b.readUInt16LE(32) === 2 && b.readUInt16LE(34) === 16 &&
    b.toString("latin1", 36, 40) === "data" && b.readUInt32LE(40) === b.length - 44;
}

export function voiceHandler(kind: "stt" | "tts") {
  // Local burst limit. Set a provider spending limit for deployments with multiple instances.
  let start = 0;
  let calls = 0;
  return async (request: Request) => {
    if (!allowsBrowserRequest(request)) return fail("invalid", 403);
    const key = process.env.SARVAM_API_KEY?.trim();
    if (!key) return fail("disabled", 503);
    const type = request.headers.get("content-type")?.split(";")[0];
    const transcribe = kind === "stt";
    if (type !== (transcribe ? "audio/wav" : "application/json")) return fail("invalid", 415);
    const bytes = await readBytes(request, transcribe ? maxWav : 4096).catch(() => null);
    if (!bytes || request.signal.aborted) return fail("invalid", 400);
    let body: FormData | string;
    const auth: Record<string, string> = { "api-subscription-key": key };
    if (transcribe) {
      const language = locale.safeParse(request.headers.get("x-sayso-locale"));
      if (!language.success || !validWav(bytes)) return fail("invalid", 400);
      body = new FormData();
      body.set("file", new Blob([new Uint8Array(bytes)], { type: "audio/wav" }), "question.wav");
      body.set("model", "saaras:v4");
      body.set("mode", "transcribe");
      body.set("language_code", languages[language.data]);
    } else {
      let input: unknown;
      try { input = JSON.parse(bytes.toString()); } catch { return fail("invalid", 400); }
      const parsed = speech.safeParse(input);
      if (!parsed.success) return fail("invalid", 400);
      const { text, locale: language, expires, signature } = parsed.data;
      if (!timingSafeEqual(sign(key, text, language, expires), Buffer.from(signature, "hex"))) return fail("invalid", 403);
      if (expires <= Date.now()) return fail("expired", 410);
      auth["Content-Type"] = "application/json";
      body = JSON.stringify({ text, language_code: languages[language], model: "bulbul:v3",
        speaker: "shubh", output_audio_codec: "mp3" });
    }

    if (Date.now() - start >= 60_000) {
      start = Date.now();
      calls = 0;
    }
    if (calls >= 6) return fail("limit", 429);
    calls++;
    const deadline = AbortSignal.timeout(15000);
    const finish = trackCall(kind, request.signal, deadline);
    try {
      const path = transcribe ? "speech-to-text" : "text-to-speech";
      const res = await fetch("https://api.sarvam.ai/" + path, {
        method: "POST", headers: auth, body, cache: "no-store", redirect: "error",
        signal: AbortSignal.any([request.signal, deadline]),
      });
      if (res.status === 429) return fail("limit", 429);
      if (!res.ok) return fail("failed", 502);
      const data = await readJson(res, transcribe ? 64 * 1024 : 4_100_000);
      if (transcribe) {
        const transcript = z.string().trim().min(1).max(500).safeParse(data.transcript);
        finish(transcript.success || (typeof data.transcript === "string" && !data.transcript.trim()));
        if (!transcript.success) return fail("unclear", 422);
        return Response.json({ transcript: transcript.data }, { headers });
      }
      const audio = z.string().min(4).max(4_000_000).base64().safeParse(data.audios?.[0]);
      if (!audio.success) return fail("failed", 502);
      finish(true);
      return new Response(Buffer.from(audio.data, "base64"), { headers: { ...headers, "Content-Type": "audio/mpeg" } });
    } catch (error) {
      finish(false, error instanceof Error && error.name === "TimeoutError");
      return fail("failed", 502);
    } finally {
      finish(false);
    }
  };
}
