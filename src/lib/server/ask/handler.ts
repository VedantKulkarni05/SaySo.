import type { Locale } from "@/components/ui/language-switcher";
import type { Speech } from "../voice";
import { z } from "zod";
import type { Retrieval, createRetriever } from "./retrieval";
import type { explain } from "./gemini";

const input = z.strictObject({
  question: z.string().trim().min(1).max(500),
  locale: z.enum(["en", "mr", "hi"]).default("en"),
  schemeId: z.string().regex(/^[a-z]+-[a-f0-9]{16}$/).optional(),
});

export type AskResult = { speech?: Speech } & (Exclude<Retrieval, { kind: "answer" }> |
  (Extract<Retrieval, { kind: "answer" }> & {
    explanation: Exclude<Awaited<ReturnType<typeof explain>>, { failure: string }>;
    diagnostic?: string;
    guide: boolean;
  }));

function json(value: AskResult | { error: string; code?: "sensitive" }, status = 200) {
  return Response.json(value, { status, headers: { "Cache-Control": "private, no-store" } });
}

async function readBody(request: Request) {
  const reader = request.body?.getReader();
  if (!reader) return null;
  const decoder = new TextDecoder();
  let size = 0;
  let text = "";
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > 4096) {
      await reader.cancel();
      return null;
    }
    text += decoder.decode(value, { stream: true });
  }
  return JSON.parse(text + decoder.decode());
}

export function createAskHandler(retrieve: ReturnType<typeof createRetriever>, generate: typeof explain,
  hasGuide: (id: string) => boolean, speak?: (result: AskResult, locale: Locale) => Speech | undefined) {
  return async function handle(request: Request) {
    if (request.headers.get("sec-fetch-site") === "cross-site") return json({ error: "Open SaySo to ask a question." }, 403);
    if (request.headers.get("content-type")?.split(";")[0].trim() !== "application/json") {
      return json({ error: "Expected JSON." }, 415);
    }
    const parsed = input.safeParse(await readBody(request).catch(() => null));
    if (!parsed.success) return json({ error: "Enter a question of up to 500 characters and select a valid scheme." }, 400);
    const { question, schemeId } = parsed.data;
    if (/(?:\p{N}[\s().+-]*){10}|\S+@\S+|\b[a-z]{5}\d{4}[a-z]\b|\b(?:otp|password|account number|aadhaar number)\b/iu.test(question.normalize("NFKC"))) {
      return json({ code: "sensitive", error: "Remove personal numbers, email addresses and passwords before asking." }, 400);
    }

    const match = retrieve(question, schemeId);
    if (match.kind !== "answer") return json({ ...match, speech: speak?.(match, parsed.data.locale) });
    // Missing fields and eligibility require the original record without model interpretation.
    const explanation = match.missing.length || match.evidence.eligibility
      ? null : await generate(match, request.signal, parsed.data.locale);
    const guide = hasGuide(match.scheme.id);
    const summary = explanation && "text" in explanation ? explanation : null;
    const diagnostic = explanation && "failure" in explanation ? explanation.failure : undefined;
    const result = { ...match, explanation: summary, diagnostic, guide };
    return json({ ...result, speech: speak?.(result, parsed.data.locale) });
  };
}
