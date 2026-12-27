import { z } from "zod";

const text = z.string().regex(/\S/);
const comparison = z.enum(["lt", "lte", "eq", "gte", "gt"]);

export const proposedCheck = z.union([
  z.strictObject({
    field: z.enum(["firstAttemptSscPercent", "class10Percent", "class11Percent"]),
    operator: comparison,
    value: z.number().min(0).max(100),
  }),
  z.strictObject({
    field: z.literal("annualParentsIncomeInr"),
    operator: comparison,
    value: z.int().nonnegative(),
  }),
  z.strictObject({
    field: z.literal("currentClass"),
    operator: z.literal("in"),
    value: z.array(z.int().min(1).max(12)).min(1).refine(list => new Set(list).size === list.length),
  }),
  z.strictObject({
    field: z.enum(["physicsOrMathsUndergraduate", "stateVidyaniketanClass10"]),
    operator: z.literal("eq"),
    value: z.literal(true),
  }),
  z.strictObject({
    field: z.enum(["maharashtraResident", "studiesInMaharashtra", "hasPartOrFullTimeJob"]),
    operator: z.literal("eq"),
    value: z.boolean(),
  }),
]);

const evidence = {
  section: z.enum(["eligibility", "renewal", "benefits", "summary"]),
  evidence: text,
};
const criterion = z.union([
  z.strictObject({
    ...evidence,
    section: z.enum(["eligibility", "renewal"]),
    checks: z.array(proposedCheck).min(1),
    when: z.literal("renewal").optional(),
    manual: text.optional(),
  }),
  z.strictObject({ ...evidence, manual: text }),
  z.strictObject({ ...evidence, blocked: text }),
  z.strictObject({ ...evidence, note: text }),
]);

// Draft-only contract. Passing validation never authorizes a public decision.
export const eligibilityDraft = z.strictObject({
  schemeId: z.string().regex(/^[a-z]+-[a-f0-9]{16}$/),
  status: z.literal("draft"),
  source: z.strictObject({ title: text, url: z.url(), retrievedOn: z.iso.date() }),
  sourceSha256: z.string().regex(/^[a-f0-9]{64}$/),
  criteria: z.array(criterion).min(1),
}).superRefine(({ criteria }, ctx) => {
  const seen = new Set();
  const fields = new Set();
  criteria.forEach((item, i) => {
    const key = JSON.stringify([item.section, item.evidence]);
    const issue = message => ctx.addIssue({ code: "custom", path: ["criteria", i], message });
    if (seen.has(key)) issue("Duplicate evidence");
    seen.add(key);
    if (!item.checks) return;
    if (item.section === "renewal" && !item.when) issue("Renewal condition needs a renewal scope");
    for (const check of item.checks) {
      if (fields.has(check.field)) issue("Duplicate eligibility question");
      fields.add(check.field);
      if (check.field === "class11Percent" && item.when !== "renewal") {
        issue("Class 11 marks apply only to renewal in this pilot");
      }
    }
  });
});
