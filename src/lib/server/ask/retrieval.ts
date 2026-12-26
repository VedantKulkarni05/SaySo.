import { normalizeAliases } from "./aliases.mjs";
import type { Scheme } from "../../../features/schemes/index";

const topics = {
  deadline: /\b(deadlines?|last day|last date|closing date|due date|when does .* close)\b/,
  renewal: /\b(renew|renewal|renewing|continuation)\b/,
  documents: /\b(documents?|certificates?|paperwork|proofs?)\b/,
  eligibility: /\b(eligibility|eligible|qualify|qualifies|criteria|(?<!how )(?<!where )can i apply|who can apply|income limit|age limit|marks required)\b/,
  benefits: /\b(benefits?|amount|how much|rates?|pay|payment|financial aid)\b/,
  application: /\b(apply|applying|application|register|registration)\b/,
};

type Field = keyof typeof topics | "summary";
type Reference = Pick<Scheme, "id" | "source" | "department">;
type Evidence = Partial<Pick<Scheme, Field>>;

export type Retrieval =
  | { kind: "answer"; scheme: Reference; evidence: Evidence; missing: Field[] }
  | { kind: "discover"; schemes: Reference[]; total: number }
  | { kind: "clarify"; reason: "category" | "scheme" | "department"; schemes: Reference[] }
  | { kind: "unavailable"; reason: "coverage" | "unknown" | "field" | "selection"; scheme?: Reference; missing?: Field[]; url?: string };

function normalize(text: string) {
  return text.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, " ").trim();
}

const audiences = [
  ["college-student", /\b(college|university|undergraduate|postgraduate|higher education)\b/],
  ["school-student", /\b(school|pre matric|prematric)\b/],
  ["pensioner", /\b(pensioners?|pensions?|senior citizens?)\b/],
  ["divyang", /\b(divyang|disabilit(?:y|ies)|disabled)\b/],
  ["farmer", /\b(farmers?|farming|farm equipment)\b/],
] as const;

// Match short department names outside the scheme title only.
const departments = /\b(medical education|technical education|higher education|animal husbandry|agriculture|directorate of art)\b/;

const stop = new Set(("i m am a an the my we me you us for of and or in to do does is are at on with from by " +
  "what which how where when who can could would should please tell about explain show find give list any available " +
  "need needed required get it this explore as that these its details information more maharashtra mahadbt government there " +
  "persons schemes scheme yojana scholarship scholarships students student").split(" "));

function terms(text: string) {
  return [...new Set(text.split(" ").filter(word => word && !stop.has(word)))];
}

function reference({ id, department, source }: Scheme): Reference {
  return { id, department, source: { ...source } };
}

function evidenceFor(record: Scheme, query: string): Retrieval {
  const fields = (Object.keys(topics) as (keyof typeof topics)[]).filter(key =>
    topics[key].test(key === "application" ? query.replace(/\b(?:who can apply|(?<!how )(?<!where )can i apply)\b/g, "") : query));
  const requested: Field[] = fields.length ? fields : ["summary"];
  const missing = requested.filter(field => !record[field]);
  const scheme = reference(record);
  if (missing.length === requested.length) return { kind: "unavailable", reason: "field", scheme, missing };
  const evidence = Object.fromEntries(requested.filter(field => record[field])
    .map(field => [field, structuredClone(record[field])]));
  return { kind: "answer", scheme, evidence, missing };
}

// Build once from the validated release. Discovery never returns full records or personal verdicts.
export function createRetriever(records: Scheme[], farmerUrl: string) {
  const entries = records.map(record => ({
    record, title: normalize(record.source.title), department: normalize(record.department),
    category: new URL(record.source.url).pathname.slice(1),
    context: new Set(terms(normalize([record.summary, ...record.benefits, ...record.eligibility].join(" ")))),
  }));
  const byId = new Map(entries.map(entry => [entry.record.id, entry]));

  return function retrieve(question: string, selectedId?: string): Retrieval {
    // Protect official spellings (e.g. Shishyavrutti and Yojana) inside a mixed-language question.
    const raw = normalize(question);
    const literal = entries.some(entry => (" " + raw + " ").includes(" " + entry.title + " "));
    const query = (literal ? raw : normalizeAliases(raw))
      .replace(/\bpostmatric\b/g, "post matric");
    const selected = selectedId === undefined ? undefined : byId.get(selectedId);
    if (selectedId !== undefined && !selected) return { kind: "unavailable", reason: "selection" };
    if (!query) return { kind: "unavailable", reason: "unknown" };

    const contains = (phrase: string) => (" " + query + " ").includes(" " + phrase + " ");
    const full = entries.filter(entry => contains(entry.title));
    // A longer title can contain a different scheme's complete name.
    const named = full.filter(entry => !full.some(other =>
      other.title !== entry.title && other.title.includes(entry.title)));
    if (named.length) {
      const titles = new Set(named.map(entry => entry.title));
      if (titles.size > 1) {
        return { kind: "clarify", reason: "scheme", schemes: named.map(entry => reference(entry.record)) };
      }
      const topic = normalizeAliases(normalize(query.replace(named[0].title, "")));
      // A category qualifier can identify a different edition of a similarly named scheme.
      if (/\bsebc\b/.test(topic) && !named[0].title.includes("sebc")) {
        return { kind: "unavailable", reason: "unknown" };
      }
      const department = topic.match(departments)?.[0];
      const qualified = named.filter(entry => contains(entry.department));
      const matches = qualified.length ? qualified : named.filter(entry =>
        !department || entry.department.includes(department));
      if (!matches.length) return { kind: "unavailable", reason: "unknown" };
      if (matches.length === 1) return evidenceFor(matches[0].record, topic);
      if (selected && matches.includes(selected)) return evidenceFor(selected.record, topic);
      return { kind: "clarify", reason: "department", schemes: matches.map(entry => reference(entry.record)) };
    }

    const audience = audiences.find(([, pattern]) => pattern.test(query));
    let subject = query;
    for (const pattern of Object.values(topics)) subject = subject.replace(new RegExp(pattern, "g"), " ");
    if (audience) subject = subject.replace(audience[1], " ");
    const keywords = terms(subject);

    if (audience?.[0] === "farmer" && !keywords.length) {
      return { kind: "unavailable", reason: "coverage", url: farmerUrl };
    }
    if (!audience && !keywords.length) {
      if (selected && Object.values(topics).some(pattern => pattern.test(query))) {
        return evidenceFor(selected.record, query);
      }
      return { kind: "clarify", reason: selected ? "scheme" : "category", schemes: [] };
    }

    const ranked = entries.flatMap(entry => {
      if (audience && audience[0] !== "farmer" && entry.category !== audience[0]) return [];
      if (audience?.[0] === "farmer" && !/\bfarmers?\b/.test(entry.title)) return [];
      const title = entry.title.split(" ");
      const department = entry.department.split(" ");
      const weights = keywords.map(word => title.includes(word) ? 5 :
        department.includes(word) ? 2 : entry.context.has(word) ? 1 : 0);
      if (weights.includes(0)) return [];
      const score = weights.reduce<number>((sum, value) => sum + value, 0);
      return [{ entry, score, titleOnly: keywords.length > 0 && weights.every(w => w === 5) }];
    }).sort((a, b) => b.score - a.score || a.entry.title.localeCompare(b.entry.title, "en")
      || a.entry.record.id.localeCompare(b.entry.record.id));

    if (!ranked.length) return audience?.[0] === "farmer"
      ? { kind: "unavailable", reason: "coverage", url: farmerUrl }
      : { kind: "unavailable", reason: "unknown" };
    const best = ranked.filter(item => item.titleOnly);
    // One weak keyword can suggest a record but cannot establish a named request.
    const distinctive = keywords.length > 1 || ["eklavya", "vayoshree", "vidyaniketan", "balsangopan"].includes(keywords[0]);
    if (best.length === 1 && distinctive) return evidenceFor(best[0].entry.record, query);
    if (best.length > 1 && new Set(best.map(item => item.entry.title)).size === 1) {
      if (selected && best.some(item => item.entry === selected)) return evidenceFor(selected.record, query);
      return { kind: "clarify", reason: "department", schemes: best.map(item => reference(item.entry.record)) };
    }
    return { kind: "discover", total: ranked.length,
      schemes: ranked.slice(0, 3).map(item => reference(item.entry.record)) };
  };
}
