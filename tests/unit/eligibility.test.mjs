import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { checkDrafts, validateDraft } from "../../scripts/check-eligibility.mjs";
import { eligibilityDraft, proposedCheck } from "../../src/features/eligibility/schema.mjs";

const drafts = await checkDrafts();
const open = drafts.find(d => d.schemeId === "college-a98f7c6a6e52ca15");
const merit = drafts.find(d => d.schemeId === "college-925991566d7fcbf4");
const eklavya = drafts.find(d => d.schemeId === "college-a67f7636bfb59ee6");
const checks = draft => draft.criteria.flatMap(c => c.checks ?? []);

test("only the three draft pilots are present with no caste input or inferred income", () => {
  assert.equal(drafts.length, 3);
  assert.ok(drafts.every(d => d.status === "draft"));
  assert.deepEqual(checks(merit).map(c => c.field), ["currentClass", "class10Percent", "maharashtraResident"]);
  assert.ok(merit.criteria.some(c => c.manual && c.evidence.includes("SC")));
  assert.ok(merit.criteria.some(c => c.note && c.evidence.includes("no income limit")));
});

test("numeric boundaries are inclusive and use the right person and exam", () => {
  for (const [draft, field, operator, value] of [
    [open, "firstAttemptSscPercent", "gte", 60],
    [open, "class11Percent", "gte", 50],
    [merit, "class10Percent", "gte", 75],
    [eklavya, "annualParentsIncomeInr", "lte", 75000],
  ]) {
    const rule = checks(draft).find(c => c.field === field);
    assert.deepEqual(rule, { field, operator, value });
    const outcomes = [value - 1, value, value + 1].map(n =>
      rule.operator === "gte" ? n >= rule.value : n <= rule.value);
    assert.deepEqual(outcomes, operator === "gte" ? [false, true, true] : [true, true, false]);
  }
});

test("renewal remains conditional and satisfactory progress stays manual", () => {
  const copy = structuredClone(open);
  const renewal = copy.criteria.find(c => c.when === "renewal");
  assert.ok(renewal.manual);
  assert.equal(renewal.checks[0].field, "class11Percent");
  delete renewal.when;
  assert.equal(eligibilityDraft.safeParse(copy).success, false);
});

test("class, residence, study location and employment remain separate", () => {
  for (const d of [open, merit]) {
    assert.deepEqual(checks(d).find(c => c.field === "currentClass").value, [11, 12]);
  }
  assert.deepEqual(checks(eklavya).filter(c => c.operator === "eq").map(c => [c.field, c.value]), [
    ["maharashtraResident", true], ["hasPartOrFullTimeJob", false], ["studiesInMaharashtra", true],
  ]);
  const unresolved = eklavya.criteria.find(c => c.blocked);
  assert.match(unresolved.evidence, /60%.*70%/);
  assert.equal(unresolved.checks, undefined);
});

test("invalid values, operators, contradictory dispositions and approval are rejected", () => {
  for (const rule of [
    { field: "class10Percent", operator: "gte", value: 101 },
    { field: "annualParentsIncomeInr", operator: "lte", value: -1 },
    { field: "currentClass", operator: "in", value: [] },
    { field: "maharashtraResident", operator: "gte", value: true },
    { field: "hasPartOrFullTimeJob", operator: "eq", value: "false" },
    { field: "caste", operator: "eq", value: "SC" },
  ]) assert.equal(proposedCheck.safeParse(rule).success, false);
  const copy = structuredClone(open);
  copy.criteria[0].blocked = "Not settled";
  assert.equal(eligibilityDraft.safeParse(copy).success, false);
  assert.equal(eligibilityDraft.safeParse({ ...open, status: "approved" }).success, false);
});

test("source drift, swapped records, fabricated evidence and missing clauses fail review", async () => {
  const filename = open.schemeId + ".json";
  const raw = await readFile(new URL("../../data/schemes/" + filename, import.meta.url), "utf8");
  assert.throws(() => validateDraft(open, raw.replace("60 percent", "65 percent"), filename), /Source changed/);
  assert.throws(() => validateDraft(open, raw, "wrong.json"), /identity/);
  const copy = structuredClone(open);
  copy.criteria[0].evidence = "Other requirement";
  assert.throws(() => validateDraft(copy, raw, filename), /Evidence missing/);
  copy.criteria.shift();
  assert.throws(() => validateDraft(copy, raw, filename), /Unreviewed/);
});
