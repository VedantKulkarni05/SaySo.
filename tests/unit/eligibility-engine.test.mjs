import assert from "node:assert/strict";
import { test } from "node:test";
import { checkDrafts, reviewedPilots } from "../../scripts/check-eligibility.mjs";
import { createAnswers, eligibilityHref, getEligibilityGuide, hasEligibilityGuide, listEligibilityPilots, updateAnswer } from "../../src/features/eligibility/engine.ts";

function guide(schemeId, values = {}) {
  return getEligibilityGuide(schemeId, { schemeId, values });
}

const open = "college-a98f7c6a6e52ca15";
const merit = "college-925991566d7fcbf4";
const eklavya = "college-a67f7636bfb59ee6";
const fresh = { renewal: "no", currentClass: "yes", firstAttemptSscPercent: "yes" };
const renewal = { ...fresh, renewal: "yes", class11Percent: "yes" };
const shahu = { currentClass: "yes", class10Percent: "yes", maharashtraResident: "yes" };
const graduate = {
  annualParentsIncomeInr: "yes", hasPartOrFullTimeJob: "no",
  maharashtraResident: "yes", studiesInMaharashtra: "yes",
};

test("only reviewed snapshots enter the engine", async () => {
  const drafts = await checkDrafts();
  assert.equal(reviewedPilots([...drafts, { schemeId: "unreviewed" }]).length, 3);
  assert.throws(() => reviewedPilots(drafts.slice(1)), /Missing or changed/);
  drafts[0].criteria[0].evidence += " changed";
  assert.throws(() => reviewedPilots(drafts), /Missing or changed/);
  for (const id of ["college-ae806c823ba3149d", "constructor", "unknown"]) {
    assert.deepEqual(guide(id), { status: "unsupported", schemeId: id });
  }
});

test("Open Merit asks about the first SSC attempt and only asks renewal marks when applicable", () => {
  const initial = guide(open, fresh);
  assert.deepEqual(initial.questions.map(q => q.id), ["renewal", "currentClass", "firstAttemptSscPercent"]);
  assert.match(initial.questions.at(-1).prompt, /at least 60%.*first SSC/);
  assert.equal(initial.manual.length, 1);
  const continuing = guide(open, renewal);
  assert.match(continuing.questions.at(-1).prompt, /at least 50%.*Class 11/);
  assert.equal(continuing.manual.length, 2);
  assert.match(continuing.manual[0].message, /progress/);
  assert.equal(guide(open, { ...fresh, class11Percent: "no" }).status, "checked-criteria-met");
});

test("unknown application type leaves renewal unresolved and edits discard hidden fields", () => {
  for (const answer of [undefined, "unsure"]) {
    const result = guide(open, { ...renewal, renewal: answer });
    assert.equal(result.status, "needs-verification");
    assert.equal(result.renewalPending, true);
    assert.ok(!result.questions.some(q => q.id === "class11Percent"));
  }
  const edited = updateAnswer(open, { schemeId: open, values: renewal }, "renewal", "no");
  assert.deepEqual(edited.values, fresh);
  const restored = updateAnswer(open, edited, "renewal", "yes");
  assert.equal(getEligibilityGuide(open, restored).checks.at(-1).outcome, "unanswered");
  assert.deepEqual(updateAnswer(open, edited, "class11Percent", "yes").values, fresh);
});

test("Shahu Maharaj keeps both private verification and Class 12 guidance visible", () => {
  const result = guide(merit, shahu);
  assert.deepEqual(result.questions.map(q => q.id), Object.keys(shahu));
  assert.match(result.questions[1].prompt, /at least 75%/);
  assert.match(result.manual[0].message, /privately/);
  assert.match(result.manual[1].message, /Class 12/);
  assert.match(result.notes[0].message, /no income limit/);
});

test("Eklavya keeps employment negative and marks blocked even when all checks match", () => {
  const result = guide(eklavya, graduate);
  assert.match(result.questions[0].prompt, /parents.*at most ₹75,000/);
  assert.equal(result.questions.length, 4);
  assert.equal(result.manual.length, 1);
  assert.match(result.blocked[0].evidence, /60%.*70%/);
  assert.equal(guide(eklavya, { ...graduate, hasPartOrFullTimeJob: "yes" }).status, "criteria-not-met");
});

test("each active check handles both answers, skipped, uncertain and invalid input", () => {
  for (const [id, answers] of [[open, fresh], [open, renewal], [merit, shahu], [eklavya, graduate]]) {
    const result = guide(id, answers);
    assert.equal(result.status, id === eklavya ? "official-verification-required" : "checked-criteria-met");
    assert.equal(result.needsConfirmation, true);
    if (id === eklavya) assert.match(result.summary, /Official verification required/);
    else assert.match(result.summary, /may be eligible/);
    assert.equal(result.source.retrievedOn, "2026-12-24");
    for (const check of result.checks) {
      assert.equal(check.outcome, "met");
      assert.ok(check.reason && check.evidence);
      const opposite = answers[check.id] === "yes" ? "no" : "yes";
      for (const [answer, outcome] of [[opposite, "not-met"], ["unsure", "unsure"], [undefined, "unanswered"], [60, "unanswered"]]) {
        const changed = guide(id, { ...answers, [check.id]: answer });
        assert.equal(changed.checks.find(c => c.id === check.id).outcome, outcome);
        assert.equal(changed.status, answer === opposite ? "criteria-not-met" : "needs-verification");
      }
    }
  }
});

test("independent calls do not share answers or mutable result data", () => {
  const result = guide(open, fresh);
  result.source.title = "edited";
  result.questions.pop();
  const next = guide(open);
  assert.notEqual(next.source.title, "edited");
  assert.equal(next.questions.length, 3);
  assert.ok(next.checks.every(c => c.outcome === "unanswered"));
  assert.deepEqual(updateAnswer(merit, { schemeId: merit, values: { caste: "ignored" } }, "currentClass", "yes").values, { currentClass: "yes" });
});

test("all 576 answer combinations respect active branches and never grant approval", () => {
  const values = ["yes", "no", "unsure", undefined];
  let count = 0;
  for (const [id, reference] of [[open, renewal], [merit, shahu], [eklavya, graduate]]) {
    const fields = Object.keys(reference);
    for (let i = 0; i < values.length ** fields.length; i++) {
      const answers = Object.fromEntries(fields.map((key, j) => [key, values[(i >> (2 * j)) & 3]]));
      const result = guide(id, answers);
      const active = fields.filter(key => key !== "class11Percent" || answers.renewal === "yes");
      const definite = key => ["yes", "no"].includes(answers[key]);
      const mismatch = active.some(key => key !== "renewal" && definite(key) && answers[key] !== reference[key]);
      const missing = active.some(key => !definite(key));
      const completed = id === eklavya ? "official-verification-required" : "checked-criteria-met";
      assert.equal(result.status, mismatch ? "criteria-not-met" : missing ? "needs-verification" : completed);
      if (id === eklavya) {
        assert.doesNotMatch(result.summary, /may be eligible/i);
        assert.equal(result.blocked.length, 1);
      }
      assert.equal(result.needsConfirmation, true);
      assert.equal(result.questions.length, active.length);
      count++;
    }
  }
  assert.equal(count, 576);
});

test("reading or editing a different scheme never reuses shared answers", () => {
  for (const [from, to, field, edit] of [
    [open, merit, "currentClass", "class10Percent"],
    [merit, open, "currentClass", "renewal"],
    [merit, eklavya, "maharashtraResident", "studiesInMaharashtra"],
    [eklavya, merit, "maharashtraResident", "class10Percent"],
  ]) {
    const original = updateAnswer(from, createAnswers(from), field, "yes");
    assert.deepEqual(getEligibilityGuide(to, original), getEligibilityGuide(to));
    const next = updateAnswer(to, original, edit, "yes");
    assert.deepEqual(next, { schemeId: to, values: { [edit]: "yes" } });
    assert.deepEqual(getEligibilityGuide(from, next), getEligibilityGuide(from));
    assert.deepEqual(original.values, { [field]: "yes" });
  }
  assert.deepEqual(getEligibilityGuide(open, fresh), getEligibilityGuide(open));
});

test("each explanation names the rule and distinguishes missing, uncertain and failed answers", () => {
  const patterns = {
    currentClass: /Class 11 or 12/,
    firstAttemptSscPercent: /at least 60%.*first SSC attempt/,
    class11Percent: /Renewal.*at least 50%.*Class 11/,
    class10Percent: /at least 75%.*Class 10/,
    annualParentsIncomeInr: /parents’ combined annual income.*at most ₹75,000/,
    maharashtraResident: /Maharashtra resident/,
    studiesInMaharashtra: /study in Maharashtra/,
    hasPartOrFullTimeJob: /must not have a part-time or full-time job/,
  };
  for (const [id, values] of [[open, renewal], [merit, shahu], [eklavya, graduate]]) {
    for (const check of guide(id, values).checks) {
      const opposite = values[check.id] === "yes" ? "no" : "yes";
      for (const [answer, pattern] of [
        [values[check.id], /answer meets/], [opposite, /does not meet/],
        [undefined, /not been answered/], ["unsure", /Not sure/],
      ]) {
        const result = guide(id, { ...values, [check.id]: answer });
        const changed = result.checks.find(c => c.id === check.id);
        assert.match(changed.reason, patterns[check.id]);
        assert.match(changed.reason, pattern);
        assert.equal(changed.evidence, check.evidence);
      }
    }
  }
});

test("the chooser and detail pages expose the same reviewed IDs and no answer data", () => {
  const ids = listEligibilityPilots().map(pilot => pilot.schemeId);
  assert.deepEqual(new Set(ids), new Set([open, merit, eklavya]));
  for (const id of ids) {
    assert.equal(hasEligibilityGuide(id), true);
    assert.equal(eligibilityHref(id), "/eligibility?scheme=" + id);
  }
  for (const id of ["", "missing", "college-ae806c823ba3149d", open + "&renewal=yes"]) {
    assert.equal(hasEligibilityGuide(id), false);
  }
});
