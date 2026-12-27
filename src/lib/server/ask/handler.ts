import { allowsBrowserRequest, readJson } from "../http.mjs";
import type { Locale } from "@/components/ui/language-switcher";
import type { Speech } from "../voice";
import { z } from "zod";
import type { Retrieval, createRouter } from "./retrieval";
import type { explain } from "./gemini";

const id = z.string().regex(/^[a-z]+-[a-f0-9]{16}$/);
const input = z.strictObject({
  question: z.string().trim().min(1).max(500),
  locale: z.enum(["en", "mr", "hi"]).default("en"),
  schemeId: id.optional(),
  choice: z.boolean().optional(),
  pending: z.strictObject({
    ids: z.array(id).max(12),
    fields: z.array(z.enum(["summary", "benefits", "documents", "eligibility", "application", "renewal", "deadline"])).max(7),
  }).optional(),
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

export function createAskHandler(retrieve: ReturnType<typeof createRouter> | ((question: string, id?: string) => Retrieval), generate: typeof explain,
  hasGuide: (id: string) => boolean, speak?: (result: AskResult, locale: Locale) => Speech | undefined) {
  return async function handle(request: Request) {
    if (!allowsBrowserRequest(request)) return json({ error: "Open SaySo to ask a question." }, 403);
    if (request.headers.get("content-type")?.split(";")[0].trim() !== "application/json") {
      return json({ error: "Expected JSON." }, 415);
    }
    const parsed = input.safeParse(await readJson(request, 4096).catch(() => null));
    if (!parsed.success) return json({ error: "Enter a question of up to 500 characters and select a valid scheme." }, 400);
    if (request.signal.aborted) return json({ error: "Request cancelled." }, 400);
    const { question, schemeId } = parsed.data;
    if (/(?:\p{N}[\s().+-]*){10}|\S+@\S+|\b[a-z]{5}\d{4}[a-z]\b|\b(?:otp|password|account number|aadhaar number)\b/iu.test(question.normalize("NFKC").replace(/\p{Cf}/gu, ""))) {
      return json({ code: "sensitive", error: "Remove personal numbers, email addresses and passwords before asking." }, 400);
    }

    const signal = AbortSignal.any([request.signal, AbortSignal.timeout(17000)]);
    const match = await retrieve(question, schemeId, {
      signal, locale: parsed.data.locale, pending: parsed.data.pending, choice: parsed.data.choice,
    });
    if (match.kind !== "answer") return json({ ...match, speech: speak?.(match, parsed.data.locale) });
    // Only complete, non-eligibility answers can receive a generated explanation.
    const explanation = match.localOnly || match.missing.length || match.evidence.eligibility
      ? null : await generate(match, signal, parsed.data.locale);
    const guide = hasGuide(match.scheme.id);
    const summary = explanation && "text" in explanation ? explanation : null;
    const diagnostic = explanation && "failure" in explanation ? explanation.failure : undefined;
    const result = { ...match, explanation: summary, diagnostic, guide };
    return json({ ...result, speech: speak?.(result, parsed.data.locale) });
  };
}
