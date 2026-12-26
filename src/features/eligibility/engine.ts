import type { z } from "zod";
import type { eligibilityDraft, proposedCheck } from "./schema.mjs";
import records from "../../../data/generated/eligibility.json" with { type: "json" };

type Check = z.infer<typeof proposedCheck>;
type Pilot = Pick<z.infer<typeof eligibilityDraft>, "schemeId" | "source" | "criteria">;
type Field = Check["field"];
export type QuestionId = Field | "renewal";
export type Answer = "yes" | "no" | "unsure";
type Values = Partial<Record<QuestionId, Answer>>;
export type Answers = { readonly schemeId: string; readonly values: Readonly<Values> };

export function createAnswers(schemeId: string): Answers {
  return { schemeId, values: {} };
}

function answersFor(schemeId: string, state?: Answers): Readonly<Values> {
  return state?.schemeId === schemeId ? state.values ?? {} : {};
}

export type Question = { id: QuestionId; prompt: string };
export type CheckResult = {
  id: Field;
  reason: string;
  evidence: string;
  outcome: "met" | "not-met" | "unanswered" | "unsure";
};
type Notice = { message: string; evidence: string };

export const answerOptions = [
  { value: "yes", label: "Yes" },
  { value: "no", label: "No" },
  { value: "unsure", label: "Not sure" },
] as const;

// check-eligibility.mjs validates these records before bundling. Keep Node and Zod out of the browser.
const pilots = new Map((records as Pilot[]).map(record => [record.schemeId, record]));
const comparators = {
  lt: "less than", lte: "at most", eq: "exactly", gte: "at least", gt: "more than",
};

function wording(check: Check): { prompt: string; requirement: string } {
  switch (check.field) {
    case "currentClass": {
      const classes = "Class " + check.value.join(" or ");
      return {
        prompt: `Are you studying in ${classes}?`,
        requirement: `You must be studying in ${classes}.`,
      };
    }
    case "class10Percent":
    case "firstAttemptSscPercent":
    case "class11Percent": {
      const context = {
        class10Percent: "in Class 10",
        firstAttemptSscPercent: "on your first SSC attempt",
        class11Percent: "at the end of Class 11",
      }[check.field];
      const threshold = `${comparators[check.operator]} ${check.value}% ${context}`;
      return {
        prompt: `Did you score ${threshold}?`,
        requirement: `${check.field === "class11Percent" ? "Renewal" : "This scholarship"} requires ${threshold}.`,
      };
    }
    case "annualParentsIncomeInr": {
      const threshold = `${comparators[check.operator]} ₹${check.value.toLocaleString("en-IN")}`;
      return {
        prompt: `Is your parents’ combined annual income ${threshold}?`,
        requirement: `Your parents’ combined annual income must be ${threshold}.`,
      };
    }
    case "maharashtraResident":
      return {
        prompt: "Are you a Maharashtra resident?",
        requirement: check.value ? "You must be a Maharashtra resident." : "Maharashtra residents are excluded.",
      };
    case "hasPartOrFullTimeJob":
      return {
        prompt: "Do you have a part-time or full-time job?",
        requirement: check.value
          ? "You must have a part-time or full-time job."
          : "You must not have a part-time or full-time job.",
      };
    case "studiesInMaharashtra":
      return {
        prompt: "Are you studying in Maharashtra?",
        requirement: check.value ? "You must study in Maharashtra." : "You must study outside Maharashtra.",
      };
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

const explanations = {
  met: "Your answer meets this requirement.",
  "not-met": "Your answer does not meet this requirement.",
  unanswered: "This question has not been answered.",
  unsure: "You chose Not sure. Confirm this requirement on MahaDBT.",
};

const summaries = {
  "criteria-not-met": "At least one checked requirement is not met.",
  "needs-verification": "More information needed. Review the skipped or uncertain answers.",
  "official-verification-required": "Official verification required. Check the unresolved rules on MahaDBT before applying.",
  "checked-criteria-met": "You may be eligible. Confirm the remaining requirements on MahaDBT.",
};

export function getEligibilityGuide(schemeId: string, state?: Answers) {
  const pilot = pilots.get(schemeId);
  if (!pilot) return { status: "unsupported", schemeId } as const;

  const answers = answersFor(schemeId, state);
  const questions: Question[] = [];
  const checks: CheckResult[] = [];
  const manual: Notice[] = [];
  const blocked: Notice[] = [];
  const notes: Notice[] = [];
  let renewalPending = false;
  const hasRenewal = pilot.criteria.some(c => "when" in c && c.when === "renewal");
  if (hasRenewal) {
    questions.push({ id: "renewal", prompt: "Are you renewing this scholarship?" });
    renewalPending = answers.renewal !== "yes" && answers.renewal !== "no";
  }

  for (const item of pilot.criteria) {
    if ("when" in item && item.when === "renewal" && answers.renewal !== "yes") continue;
    const { evidence } = item;
    if ("manual" in item && item.manual) {
      const message = evidence === "Student should belong to SC"
        ? "This scholarship is for Scheduled Caste (SC) students. Check this requirement privately."
        : item.manual;
      manual.push({ message, evidence });
    }
    if ("blocked" in item) blocked.push({ message: item.blocked, evidence });
    if ("note" in item) notes.push({ message: evidence, evidence });
    if (!("checks" in item)) continue;
    for (const check of item.checks) {
      const id = check.field;
      const { prompt, requirement } = wording(check);
      questions.push({ id, prompt });
      const result = outcome(check, answers[id]);
      checks.push({ id, reason: requirement + " " + explanations[result], evidence, outcome: result });
    }
  }

  // Lead with a known mismatch, then missing answers. Never hide a blocked
  // rule or let it produce a positive summary after the visitor finishes.
  const incomplete = renewalPending || checks.some(c => c.outcome === "unsure" || c.outcome === "unanswered");
  let status: keyof typeof summaries = "checked-criteria-met";
  if (checks.some(c => c.outcome === "not-met")) status = "criteria-not-met";
  else if (incomplete) status = "needs-verification";
  else if (blocked.length) status = "official-verification-required";

  return {
    status, summary: summaries[status], schemeId, source: { ...pilot.source }, questions, checks, manual, blocked,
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
export function hasEligibilityGuide(schemeId: string) {
  return pilots.has(schemeId);
}

export function eligibilityHref(schemeId: string) {
  return "/eligibility?scheme=" + encodeURIComponent(schemeId);
}

export function listEligibilityPilots() {
  return Array.from(pilots.values(), ({ schemeId, source }) => ({ schemeId, title: source.title }));
}

export type SupportedGuide = Exclude<ReturnType<typeof getEligibilityGuide>, { status: "unsupported" }>;
