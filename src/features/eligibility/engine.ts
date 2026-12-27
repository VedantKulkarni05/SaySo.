import type { z } from "zod";
import type { eligibilityDraft, proposedCheck } from "./schema.mjs";
import type { Locale } from "@/components/ui/language-switcher";
import { eligibilityMessages } from "./messages.mjs";
import records from "../../../data/generated/eligibility.json" with { type: "json" };

type Check = z.infer<typeof proposedCheck>;
type Pilot = Pick<z.infer<typeof eligibilityDraft>, "schemeId" | "source" | "criteria"> & { captureFields: string[] };
type Passage = Pick<Pilot["criteria"][number], "section" | "evidence">;
type Field = Check["field"];
type QuestionId = Field | "renewal";
export type Answer = "yes" | "no" | "unsure";
type Values = Partial<Record<QuestionId, Answer>>;
export type Answers = { readonly schemeId: string; readonly values: Readonly<Values> };

export function createAnswers(schemeId: string): Answers {
  return { schemeId, values: {} };
}

function answersFor(schemeId: string, state?: Answers): Readonly<Values> {
  return state?.schemeId === schemeId ? state.values ?? {} : {};
}

export type Question = Passage & { id: QuestionId; prompt: string };
type CheckResult = Passage & {
  id: Field;
  reason: string;
  outcome: "met" | "not-met" | "unanswered" | "unsure";
};
type Notice = Passage & { message: string };

// check-eligibility.mjs validates these records before bundling. Keep Node and Zod out of the browser.
const pilots = new Map((records as Pilot[]).map(record => [record.schemeId, record]));

function wording(check: Check, copy: ReturnType<typeof eligibilityMessages>): { prompt: string; requirement: string } {
  switch (check.field) {
    case "currentClass": {
      const classes = copy.classes(check.value);
      return { prompt: copy.classPrompt(classes), requirement: copy.classRule(classes) };
    }
    case "class10Percent":
    case "firstAttemptSscPercent":
    case "class11Percent": {
      const context = copy.scoreContexts[check.field];
      const threshold = copy.compare(check.value + "%", check.operator);
      return { prompt: copy.scorePrompt(threshold, context),
        requirement: copy.scoreRule(threshold, context, check.field === "class11Percent") };
    }
    case "annualParentsIncomeInr": {
      const threshold = copy.compare("₹" + check.value.toLocaleString("en-IN"), check.operator);
      return { prompt: copy.incomePrompt(threshold), requirement: copy.incomeRule(threshold) };
    }
    case "physicsOrMathsUndergraduate":
    case "stateVidyaniketanClass10":
      return copy[check.field];
    case "maharashtraResident":
      return { prompt: copy.residentPrompt, requirement: copy.residentRule(check.value) };
    case "hasPartOrFullTimeJob":
      return { prompt: copy.jobPrompt, requirement: copy.jobRule(check.value) };
    case "studiesInMaharashtra":
      return { prompt: copy.studyPrompt, requirement: copy.studyRule(check.value) };
  }
}

// Numeric and class questions already express the comparison. Boolean questions
// ask about the underlying fact, so a 'no' can satisfy a negative requirement.
function outcome(check: Check, answer?: Answer): CheckResult["outcome"] {
  if (answer === "unsure") return "unsure";
  if (answer !== "yes" && answer !== "no") return "unanswered";
  const expected = check.value === false ? "no" : "yes";
  return answer === expected ? "met" : "not-met";
}

export function getEligibilityGuide(schemeId: string, state?: Answers, locale: Locale = "en") {
  const pilot = pilots.get(schemeId);
  if (!pilot) return { status: "unsupported", schemeId } as const;
  const copy = eligibilityMessages(locale);
  const notices: Record<string, string> = copy.notices;
  const translatedNotice = (message: string) => notices[message] ?? message;

  const answers = answersFor(schemeId, state);
  const questions: Question[] = [];
  const checks: CheckResult[] = [];
  const manual: Notice[] = [];
  const blocked: Notice[] = [];
  const notes: Notice[] = [];
  let renewalPending = false;
  const renewalRule = pilot.criteria.find(c => "when" in c && c.when === "renewal");
  if (renewalRule) {
    questions.push({ id: "renewal", prompt: copy.renewalQuestion,
      evidence: renewalRule.evidence, section: renewalRule.section });
    renewalPending = answers.renewal !== "yes" && answers.renewal !== "no";
  }

  for (const item of pilot.criteria) {
    if ("when" in item && item.when === "renewal" && answers.renewal !== "yes") continue;
    const { evidence, section } = item;
    if ("manual" in item && item.manual) {
      const message = evidence === "Student should belong to SC"
        ? "This scholarship is for Scheduled Caste (SC) students. Check this requirement privately."
        : item.manual;
      manual.push({ message: translatedNotice(message), evidence, section });
    }
    if ("blocked" in item) blocked.push({ message: translatedNotice(item.blocked), evidence, section });
    if ("note" in item) notes.push({ message: translatedNotice(evidence), evidence, section });
    if (!("checks" in item)) continue;
    for (const check of item.checks) {
      const id = check.field;
      const { prompt, requirement } = wording(check, copy);
      questions.push({ id, prompt, evidence, section });
      const result = outcome(check, answers[id]);
      checks.push({ id, reason: requirement + " " + copy.explanations[result], evidence, section, outcome: result });
    }
  }

  // Lead with a known mismatch, then missing answers. Never hide a blocked
  // rule or let it produce a positive summary after the visitor finishes.
  const incomplete = renewalPending || checks.some(c => c.outcome === "unsure" || c.outcome === "unanswered");
  let status: keyof typeof copy.summaries = "checked-criteria-met";
  if (checks.some(c => c.outcome === "not-met")) status = "criteria-not-met";
  else if (incomplete) status = "needs-verification";
  else if (blocked.length) status = "official-verification-required";

  return {
    status, locale, summary: copy.summaries[status], schemeId, source: { ...pilot.source }, questions, checks, manual, blocked,
    notes, renewalPending,
    needsConfirmation: incomplete || manual.length > 0 || blocked.length > 0,
  };
}

// Rebuild from visible fields so an edited branch cannot restore stale answers.
export function updateAnswer(schemeId: string, state: Answers, id: QuestionId, value?: Answer): Answers {
  const guide = getEligibilityGuide(schemeId, state);
  if (guide.status === "unsupported") return createAnswers(schemeId);
  const answers = answersFor(schemeId, state);
  const next: Values = {};
  for (const question of guide.questions) {
    const answer = question.id === id ? value : answers[question.id];
    if (answer === "yes" || answer === "no" || answer === "unsure") next[question.id] = answer;
  }
  if (next.renewal !== "yes") delete next.class11Percent;
  return { schemeId, values: next };
}

/** Only reviewed IDs get a guided check. Keep search terms and answers out of the link. */
export function hasCaptureEvidence(schemeId: string, source: Pilot["source"], field: string) {
  const pilot = pilots.get(schemeId);
  return !!pilot && pilot.source.title === source.title && pilot.source.url === source.url &&
    pilot.source.retrievedOn === source.retrievedOn && pilot.captureFields.includes(field);
}

export function hasEligibilityGuide(schemeId: string) {
  return pilots.has(schemeId);
}

export function eligibilityHref(schemeId: string, locale: Locale = "en") {
  return "/eligibility?scheme=" + encodeURIComponent(schemeId) + (locale === "en" ? "" : "&lang=" + locale);
}

export function listEligibilityPilots() {
  return Array.from(pilots.values(), ({ schemeId, source }) => ({ schemeId, title: source.title }));
}

export type SupportedGuide = Exclude<ReturnType<typeof getEligibilityGuide>, { status: "unsupported" }>;

// A skipped question is still unanswered for evaluation, but no longer pending
// for the conversation. Only the engine decides which questions are visible.
export type GuideSession = {
  answers: Answers;
  skipped: readonly QuestionId[];
  editing?: QuestionId;
};

export function startGuide(id: string): GuideSession | undefined {
  if (hasEligibilityGuide(id)) return { answers: createAnswers(id), skipped: [] };
}

export function guideStep(session: GuideSession, locale: Locale = "en") {
  const { answers, skipped, editing } = session;
  const guide = getEligibilityGuide(answers.schemeId, answers, locale);
  if (guide.status === "unsupported") return;
  const question = guide.questions.find(q => q.id === editing)
    ?? guide.questions.find(q => !answers.values[q.id] && !skipped.includes(q.id));
  return { guide, question };
}

export function advanceGuide(session: GuideSession, reply: Answer | "skip"): GuideSession {
  const question = guideStep(session)?.question;
  if (!question) return session;
  const answers = updateAnswer(session.answers.schemeId, session.answers, question.id, reply === "skip" ? undefined : reply);
  const next = getEligibilityGuide(answers.schemeId, answers);
  if (next.status === "unsupported") return session;
  const skipped = next.questions.filter(({ id }) =>
    id === question.id ? reply === "skip" : session.skipped.includes(id)
  ).map(q => q.id);
  return { answers, skipped };
}
