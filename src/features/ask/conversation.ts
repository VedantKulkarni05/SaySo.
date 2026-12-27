import type { AskResult } from "@/lib/server/ask/handler";

export type Selection = { id: string; title: string; department: string };
type Choices = Extract<AskResult, { kind: "discover" | "clarify" }>;
type Candidate = Choices["schemes"][number];
export type Prompt =
  | { kind: "stream"; scheme: Candidate }
  | { kind: "offer"; scheme: Candidate; stream: Stream };

export type Conversation = {
  selection?: Selection;
  choices?: Choices;
  prompt?: Prompt;
};

export const streams = ["commerce", "science", "arts", "law"] as const;
type Stream = typeof streams[number];
const streamNames: Record<Stream, string[]> = {
  commerce: ["commerce", "b com", "bcom", "वाणिज्य", "कॉमर्स", "बी कॉम", "बीकॉम"],
  science: ["science", "b sc", "bsc", "विज्ञान", "सायन्स", "बी एससी", "बीएससी"],
  arts: ["arts", "ba", "b a", "कला", "बी ए", "बीए"],
  law: ["law", "llb", "ll b", "विधी", "कायदा", "कानून", "एलएलबी"],
};

function normalize(text: string) {
  return text.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, " ").trim();
}

function selection(scheme: Candidate): Selection {
  return { id: scheme.id, title: scheme.source.title, department: scheme.department };
}

function offer(choices: Choices, scheme: Candidate, stream: Stream): Conversation {
  return { choices, selection: selection(scheme), prompt: { kind: "offer", scheme, stream } };
}

// Keep only the active references across turns. Never infer an eligibility
// outcome from a degree or carry an invitation across a scheme change.
export function afterResult(previous: Conversation, result: AskResult, hasGuide: (id: string) => boolean): Conversation {
  if (result.kind === "discover" || result.kind === "clarify") {
    if (result.kind === "discover" && result.study === "postgraduate") {
      const scheme = result.schemes.find(s => s.source.title === "Eklavya Scholarship" && hasGuide(s.id));
      if (scheme) return result.graduationStream
        ? offer(result, scheme, result.graduationStream)
        : { choices: result, prompt: { kind: "stream", scheme } };
    }
    return { choices: result };
  }
  if (result.kind === "unavailable" && (result.reason === "offTopic" || result.reason === "unknown")) {
    return previous;
  }
  if (!result.scheme) return {};
  if (previous.prompt?.kind === "offer" && previous.prompt.scheme.id === result.scheme.id) return previous;
  return { selection: selection(result.scheme) };
}

type Reply =
  | { kind: "local"; state: Conversation; note?: "retry" | "declined" | "other" }
  | { kind: "guide"; id: string }
  | { kind: "request"; question: string; schemeId?: string; choice: boolean;
      pending?: { ids: string[]; fields: NonNullable<Choices["pendingFields"]> } };

const ordinals = [
  ["1", "1st", "first", "पहिली", "पहिला", "पहला"],
  ["2", "2nd", "second", "दुसरी", "दुसरा", "दूसरी", "दूसरा"],
  ["3", "3rd", "third", "तिसरी", "तिसरा", "तीसरी", "तीसरा"],
  ["4", "4th", "fourth"], ["5", "5th", "fifth"],
];

// Match the entire reply. "Yes, but what about Open Merit?" is a new
// question, never consent to opening the previous scheme's guide.
export function resolveReply(state: Conversation, question: string, choiceId?: string): Reply {
  const { choices, prompt } = state;
  const text = normalize(question);
  const retry: Reply = { kind: "local", state, note: "retry" };
  if (!choiceId && choices?.schemes.length) {
    const ordinal = text.replace(/[०-९]/gu, digit => String(digit.charCodeAt(0) - 0x0966))
      .replace(/^(?:the |option |number |पर्याय |विकल्प |योजना )/u, "").replace(/ please$/, "").replace(/ (?:one|scheme|पर्याय|विकल्प|योजना)$/u, "");
    const index = /^([1-9]|1[0-2])$/.test(ordinal)
      ? Number(ordinal) - 1 : ordinals.findIndex(words => words.includes(ordinal));
    if (index >= 0) {
      const candidate = choices.schemes[index];
      if (!candidate) return retry;
      choiceId = candidate.id;
      question = candidate.source.title;
    }
  }
  if (!choiceId && choices && !prompt && choices.schemes.length &&
    ["yes", "no", "that one", "this one", "हो", "नाही", "हाँ", "नहीं"].includes(text)) return retry;
  if (!choiceId && prompt && choices) {
    const degree = text.replace(/^(?:i graduated (?:in|from)|i studied|my stream was|i did|मी|मैंने) /u, "")
      .replace(/(?: शाखेतून पदवी घेतली(?: आहे)?|मधून पदवी घेतली(?: आहे)?| में स्नातक किया(?: है)?| किया(?: है)?)$/u, "");
    const stream = streams.find(name => streamNames[name].includes(degree));
    if (stream) return { kind: "local", state: offer(choices, prompt.scheme, stream) };
    const yes = ["yes", "yes please", "yes open guide", "हो मार्गदर्शक उघडा", "हाँ मार्गदर्शिका खोलें", "sure", "ok", "okay", "हो", "होय", "हाँ", "हां", "ho", "haan", "han", "ji haan"].includes(text);
    const no = ["no", "no thanks", "not now", "नाही", "नको", "नहीं", "nahi", "nako", "nahin"].includes(text);
    const unsure = ["other", "not sure", "other not sure", "skip", "इतर", "इतर माहीत नाही", "अन्य", "अन्य पता नहीं", "माहीत नाही", "माहित नाही", "पता नहीं", "pata nahi", "mahit nahi"].includes(text);
    if (prompt.kind === "offer" && yes) return { kind: "guide", id: prompt.scheme.id };
    if (prompt.kind === "offer" && no) return { kind: "local", state: { choices }, note: "declined" };
    if (unsure || ["engineering", "btech", "b tech", "b e", "अभियांत्रिकी", "इंजीनियरिंग"].includes(degree)) return { kind: "local", state: { choices }, note: "other" };
    if (yes || no || ["maybe", "which one", "that one", "कदाचित", "शायद"].includes(text)) return retry;
  }
  // A field question about the offered scheme must not be resolved against
  // a sibling on the earlier discovery list.
  const pending = choices && (choiceId || !state.selection)
    ? { ids: choices.schemes.map(s => s.id), fields: choices.pendingFields ?? [] } : undefined;
  return { kind: "request", question, schemeId: choiceId ?? state.selection?.id, choice: !!choiceId, pending };
}
