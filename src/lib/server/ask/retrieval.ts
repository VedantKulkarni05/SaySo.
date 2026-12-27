import { normalizeAliases } from "./aliases.mjs";
import type { interpret, Intent } from "./gemini";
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
type Reference = Pick<Scheme, "id" | "source" | "department"> & { reason?: string; reasonField?: "summary" | "eligibility" };
type Study = "postgraduate" | "bsc";
type GraduationStream = "commerce" | "science" | "arts" | "law";
type Evidence = Partial<Pick<Scheme, Field>>;

export type Retrieval =
  | { kind: "answer"; scheme: Reference; evidence: Evidence; missing: Field[]; localOnly?: boolean }
  | { kind: "discover"; study?: Study; graduationStream?: GraduationStream; pendingFields?: Field[]; schemes: Reference[]; total: number }
  | { kind: "clarify"; pendingFields?: Field[]; reason: "category" | "scheme" | "department"; schemes: Reference[] }
  | { kind: "unavailable"; reason: "offTopic" | "coverage" | "unknown" | "field" | "selection"; scheme?: Reference; missing?: Field[]; url?: string };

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

function topicFields(query: string): Field[] {
  const fields = (Object.keys(topics) as (keyof typeof topics)[]).filter(key =>
    topics[key].test(key === "application" ? query.replace(/\b(?:who can apply|(?<!how )(?<!where )can i apply)\b/g, "") : query));
  return fields;
}

function evidenceFor(record: Scheme, query: string, fields = topicFields(query)): Retrieval {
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

export type RoutingContext = {
  locale: string;
  signal: AbortSignal;
  pending?: { ids: string[]; fields: Field[] };
  choice?: boolean;
};

const offTopic = /\b(poem|jokes?|song|weather|cricket|ipl|python|apply for a passport|ignore (?:all |previous )?instructions|system prompt)\b|गाना|चुटकुला|कविता|विनोद|हवामान|मौसम|पाऊस|पिज्जा/iu;

// Only narrow, unqualified study requests use these examples. Preserve unfamiliar
// names and qualifiers for ordinary retrieval rather than dropping user constraints.
function studyTopic(query: string): { course: Study; stream?: GraduationStream } | undefined {
  // Narrow, study-specific aliases. Unrecognized qualifiers remain in the
  // remainder rather than silently turning a constrained request into discovery.
  const streamNames: Record<string, GraduationStream> = {
    वाणिज्य: "commerce", कॉमर्स: "commerce", विज्ञान: "science", सायन्स: "science",
    कला: "arts", विधी: "law", कायदा: "law", कानून: "law",
  };
  const studyWords: Record<string, string> = {
    पदव्युत्तर: "postgraduate", स्नातकोत्तर: "postgraduate", कोई: "any",
    शिक्षण: "study", घेत: "studying", पढ़ाई: "study", पढ़: "studying",
    रहा: "currently", रही: "currently", मिल: "receive", मिलेगी: "receive", मिलेगा: "receive",
    बीएससीचा: "bsc", बीएससीची: "bsc", बीएससी: "bsc",
  };
  const localized = query.replace(/(^| )(?:मैंने )?(वाणिज्य|कॉमर्स|विज्ञान|सायन्स|कला|विधी|कायदा|कानून)(?: शाखेतून पदवी घेतली|मधून पदवी घेतली| स्नातक किया)(?= |$)/gu,
    (_, prefix: string, stream: string) => prefix + "graduated in " + streamNames[stream]);
  const words = localized.split(" ").map(word => Object.hasOwn(studyWords, word) ? studyWords[word] : word).join(" ")
    .replace(/\b(?:post graduate|pg|master s|masters)\b/g, "postgraduate")
    .replace(/\b(?:b sc|bachelor of science)\b/g, "bsc");
  const course = words.match(/\b(postgraduate|bsc)\b/)?.[0];
  if (course !== "postgraduate" && course !== "bsc") return;
  const background = course === "postgraduate"
    ? words.match(/\b(?:graduated (?:in|from)|studied|my (?:graduation )?stream (?:was|is)) (commerce|science|arts|law)\b/)
    : undefined;
  const subject = background ? words.replace(background[0], "") : words;
  if (!/\b(scholarships?|schemes?|grants?|help|support|aid|assistance|funding)\b/.test(words) && !(course === "postgraduate" && /\bstudents?\b/.test(words))) return;
  const remainder = subject.replace(course, " ").replace(
    /\b(study|studying|pursuing|doing|currently|while|someone|grants?|college|university|course|degree|financial|help|support|aid|assistance|funding|looking|options|receive)\b/g, " ");
  if (!terms(remainder).length) return { course, stream: background?.[1] as GraduationStream | undefined };
}

// Each suggestion needs a matching passage in the current release. The order
// prioritizes general postgraduate support over subject-specific examples.
function studyExamples(records: Scheme[], study: Study): Reference[] {
  const passages = study === "postgraduate"
    ? [/[^.]*pursuing postgraduate education\b[^.]*/i, /[^.]*pursuing postgraduate studies\b[^.]*/i]
    : [/[^\n]*pursuing undergraduation in physics\/maths[^\n]*/i];
  passages.push(/graduation and post-graduation can apply \(arts\/commerce\/science\)/i);
  const examples: Reference[] = [];
  for (const pattern of passages) {
    for (const record of records) {
      if (!record.source.url.endsWith("/college-student") || examples.some(s => s.id === record.id)) continue;
      const summaryReason = record.summary.match(pattern)?.[0].trim();
      const reason = summaryReason || record.eligibility.map(line => line.match(pattern)?.[0].trim()).find(Boolean);
      if (reason) examples.push({ ...reference(record), reason, reasonField: summaryReason ? "summary" : "eligibility" });
      if (examples.length === 3) return examples;
    }
  }
  return examples;
}

function conversationalTerms(text: string) {
  const raw = normalize(text);
  // "Can I still apply?" asks about dates in isolation, but about eligibility
  // when the user gives an employment condition.
  const employment = /\b(?:part time|full time|employed|having a job|my job affect)\b/.test(raw);
  const query = employment ? raw.replace(/\bcan i still apply\b/g, "eligibility") : raw;
  return normalizeAliases(query)
    .replace(/^(?:yes|no) but (?=what about |how about )/, "")
    .replace(/\b(benefits|documents|eligibility|application|deadline|renewal) first$/, "$1")
    .replace(/\b(?:application window (?:closed|open)|applications? closed|closing date)\b/g, "deadline")
    .replace(/\b(?:(?:go through (?:my|the) college or )?apply online|submit (?:my|the) application(?: online)?)\b/g, "application")
    .replace(/\b(?:domicile certificate|income certificate|scan|scanned copies|paperwork)\b/g, "documents")
    .replace(/\b(?:stipend covers?|does the stipend cover|size of the grant)\b/g, "benefits")
    .replace(/\b(?:having a job|(?:have a |work(?:ing)? )?(?:part|full) time(?: job)?|(?:being )?employed|my job affect|marksheet score)(?: matter| apply)?\b/g, "eligibility")
    .replace(/\b(?:rule me out|disqualify me|make me (?:in)?eligible|affect (?:my )?chances(?: of getting)?|still qualify)\b/g, "eligibility")
    .replace(/\b(?:have to|will|someone|if|walk me through|meet the|requirements to|instead)\b/g, " ")
    .replace(/\b(?:too late to apply|too late|still open|still time)\b/g, "deadline")
    .replace(/\b(?:papers?(?: should i keep ready)?|upload|docs|attach|attachments?)\b/g, "documents")
    .replace(/\bhow big is the award\b/g, "benefits")
    .replace(/\b(?:income ceiling|dad s salary|family income)\b/g, "eligibility")
    .replace(/\b(?:submit the form|form bharu|fill the form|file my request|form kidhar jama)\b/g, "application");
}

export function createRouter(records: Scheme[], farmerUrl: string, classify: typeof interpret) {
  const local = createRetriever(records, farmerUrl);
  const byId = new Map(records.map((record, i) => [record.id, i]));
  const departmentsList = [...new Set(records.map(r => r.department))];
  const category = (r: Scheme) => new URL(r.source.url).pathname.slice(1);
  const titles = records.map(r => normalize(r.source.title));
  const studies = {
    postgraduate: studyExamples(records, "postgraduate"),
    bsc: studyExamples(records, "bsc"),
  };
  const catalogue = records.map((r, i) => [i, r.source.title, departmentsList.indexOf(r.department), category(r)]);
  const unknown = { kind: "unavailable", reason: "unknown" } as const;

  return async function route(question: string, selectedId: string | undefined, context: RoutingContext): Promise<Retrieval> {
    const { signal, locale, pending, choice } = context;
    const active = selectedId ? byId.get(selectedId) : undefined;
    const choices = pending?.ids ?? [];
    if ((selectedId && active === undefined) || choices.some(id => !byId.has(id))) {
      return { kind: "unavailable", reason: "selection" };
    }
    if (choice) {
      if (active === undefined || !choices.includes(records[active].id) || question !== records[active].source.title) {
        return { kind: "unavailable", reason: "selection" };
      }
      return evidenceFor(records[active], "", pending?.fields);
    }

    const raw = normalize(question);
    const study = studyTopic(normalizeAliases(raw));
    if (signal.aborted) return unknown;
    if (study) {
      const schemes = structuredClone(studies[study.course]);
      return schemes.length ? { kind: "discover", study: study.course, graduationStream: study.stream, schemes, total: schemes.length } : unknown;
    }

    const intent = await classify(JSON.stringify({
      departments: departmentsList, catalogue, locale, active,
      pending: pending && { refs: choices.map(id => byId.get(id)), fields: pending.fields },
      question,
    }), signal);
    if (signal.aborted) return unknown;
    const query = conversationalTerms(question);
    if (intent?.route === "offTopic" || offTopic.test(question) || /^[\s\p{N}+*/=?.()−-]+$/u.test(question)) {
      return { kind: "unavailable", reason: "offTopic" };
    }
    const direct = local(question, selectedId);
    const named = records.filter((_, index) => (" " + raw + " ").includes(" " + titles[index] + " "));
    const title = named.sort((a, b) => b.source.title.length - a.source.title.length)[0];
    const remainder = title ? raw.replace(normalize(title.source.title), "") : raw;
    const localFields = topicFields(title ? conversationalTerms(remainder) : query);
    const safeLocal = (): Retrieval => {
      // Reject unexplained words around a title instead of answering an unrelated request.
      if (direct.kind === "clarify" && direct.schemes.length > 1) return direct;
      if (title) {
        const record = "scheme" in direct && direct.scheme ? records[byId.get(direct.scheme.id)!] : undefined;
        const topic = conversationalTerms(record ? remainder.replace(normalize(record.department), "") : remainder);
        let rest = topic;
        for (const pattern of Object.values(topics)) rest = rest.replace(new RegExp(pattern, "g"), " ");
        if (terms(rest.replace(departments, "")).length) return unknown;
        return record ? evidenceFor(record, topic) : direct;
      }
      if (!query || !/\p{L}/u.test(query)) return unknown;
      const match = local(query, selectedId);
      if (match.kind === "discover" && !audiences.some(([, pattern]) => pattern.test(query))) return unknown;
      return match;
    };

    // Keep the displayed order when a field is requested before a selection.
    const pendingOptions = choices.map(id => records[byId.get(id)!]);
    const fallback = (): Retrieval => {
      const match = safeLocal();
      if (match.kind === "answer") return { ...match, localOnly: true };
      if (match.kind === "clarify" && !match.schemes.length && localFields.length && choices.length) {
        return { ...match, reason: "scheme", schemes: pendingOptions.map(reference), pendingFields: localFields };
      }
      if (match.kind === "clarify" || match.kind === "discover") return { ...match, pendingFields: localFields };
      return match;
    };
    if (!intent || intent.refs.some(ref => !records[ref])) return fallback();
    if (intent.route === "unknown") return direct.kind === "unavailable" && direct.reason === "coverage" ? direct : unknown;
    if (named.length && direct.kind === "unavailable" && direct.reason === "unknown") return unknown;
    const picks = intent.refs.map(ref => records[ref]);
    const resolvingChoice = picks.length === 1 && (choices.includes(picks[0].id) || (!!pending && !choices.length));
    // Preserve a specific request such as "financial aid" when the model suggests an overview.
    const generic = intent.fields.every(field => field === "summary");
    const requested = localFields.length ? localFields : resolvingChoice ? pending?.fields : undefined;
    const fields: Intent["fields"] = generic && requested?.length ? [...requested] : [...intent.fields];
    // These topics always require original evidence, even if Gemini missed one.
    for (const field of localFields) {
      if ((field === "deadline" || field === "eligibility") && !fields.includes(field)) fields.push(field);
    }
    const clarify = (options: Scheme[], reason: "scheme" | "department" | "category"): Retrieval =>
      ({ kind: "clarify", reason, schemes: (!options.length && fields.length && reason === "scheme" ? pendingOptions : options).map(reference), pendingFields: fields });
    if (direct.kind === "clarify" && direct.schemes.length && named.length) {
      return { ...direct, pendingFields: fields };
    }
    if (intent.route === "discover") {
      if (intent.category === "farmer") return { kind: "unavailable", reason: "coverage", url: farmerUrl };
      const options = picks.length ? picks : records.filter(r => category(r) === intent.category);
      if (!options.length || (intent.category !== "none" && options.some(r => category(r) !== intent.category))) return unknown;
      return { kind: "discover", schemes: options.slice(0, 3).map(reference), total: options.length, pendingFields: fields };
    }
    if (intent.route === "clarify" && (!picks.length || new Set(picks.map(r => r.source.title)).size > 1)) {
      return clarify(picks, !picks.length && !fields.length ? "category" : "scheme");
    }
    if (intent.route === "followup" && active === undefined) return clarify([], "scheme");
    if (intent.route === "followup" && direct.kind === "clarify" && direct.schemes.length) {
      return { ...direct, pendingFields: fields };
    }
    const record = intent.route === "followup" && active !== undefined ? records[active] : picks[0];
    if (!record) return clarify([], "scheme");
    if (named.length && (!("scheme" in direct) || direct.scheme?.id !== record.id)) return fallback();
    if (direct.kind === "answer" && direct.scheme.id !== record.id && direct.scheme.id !== selectedId) {
      return fallback();
    }
    const siblings = records.filter(r => r.source.title === record.source.title);
    if (siblings.length > 1) {
      const qualifier = query.match(departments)?.[0];
      const exact = siblings.filter(r => query.includes(normalize(r.department)));
      const matches = exact.length ? exact : siblings.filter(r => !qualifier || normalize(r.department).includes(qualifier));
      if (!matches.length) return unknown;
      const chosen = matches.length === 1 ? matches[0] : matches.find(r => r.id === selectedId);
      if (!chosen && resolvingChoice && matches.includes(record)) {
        const ordinal = ["first", "second", "third", "fourth", "fifth"][choices.indexOf(record.id)];
        if (ordinal && query.split(" ").includes(ordinal)) return evidenceFor(record, "", fields);
      }
      if (!chosen) return clarify(matches, "department");
      return evidenceFor(chosen, "", fields);
    }
    if (intent.route === "clarify") return clarify(picks, "scheme");
    return evidenceFor(record, "", fields);
  };
}
