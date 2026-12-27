import { createHash } from "node:crypto";
import type { explain } from "./gemini";
import type { Locale } from "@/components/ui/language-switcher";
import type { Retrieval } from "./retrieval";

type Match = Extract<Retrieval, { kind: "answer" }>;
type Explanation = Extract<Awaited<ReturnType<typeof explain>>, { text: string }>;
type Options = {
  version: () => string;
  enabled?: () => boolean;
  now?: () => number;
  ttlMs?: number;
  maxEntries?: number;
};

// This cache is deliberately scoped to the public explanation stage. The
// current question always goes through screening and retrieval before lookup.
export function createExplanationCache(generate: typeof explain, {
  version, enabled = () => true, now = Date.now, ttlMs = 30 * 60_000, maxEntries = 256,
}: Options): typeof explain {
  const entries = new Map<string, { value: Explanation; expires: number }>();

  return async (match: Match, signal: AbortSignal, locale: Locale = "en") => {
    if (signal.aborted || match.localOnly || match.missing.length || match.evidence.eligibility) return null;
    if (!enabled()) return null;

    // Evidence content as well as the release version guards against stale
    // entries. Sort keys so identical requested fields share a cache entry.
    const fields = Object.entries(match.evidence).sort(([a], [b]) => a.localeCompare(b));
    const key = createHash("sha256").update(JSON.stringify([
      version(), locale, match.scheme.id, match.scheme.source, match.scheme.department, fields,
    ])).digest("hex");
    const time = now();
    for (const [id, item] of entries) {
      if (item.expires <= time) entries.delete(id);
    }
    const cached = entries.get(key);
    if (cached) {
      entries.delete(key);
      entries.set(key, cached);
      return { ...cached.value };
    }

    const result = await generate(match, signal, locale);
    // The underlying provider adapter validates quote, field, language and
    // text. Cache only successful explanations, with a defensive quote check.
    if (result && "text" in result && !signal.aborted && enabled() &&
        fields.some(([field, value]) => field === result.field && [value].flat().some(line => line.includes(result.quote)))) {
      const value = { field: result.field, text: result.text, quote: result.quote };
      entries.set(key, { value, expires: now() + ttlMs });
      while (entries.size > maxEntries) {
        const oldest = entries.keys().next().value;
        if (oldest === undefined) break;
        entries.delete(oldest);
      }
    }
    return result;
  };
}
