import assert from "node:assert/strict";
import { test } from "node:test";
import { captureFields, checkDrafts, reviewedPilots } from "../../scripts/check-eligibility.mjs";
import { hasCaptureEvidence, advanceGuide, guideStep, startGuide, createAnswers, eligibilityHref, getEligibilityGuide, hasEligibilityGuide, listEligibilityPilots, updateAnswer } from "../../src/features/eligibility/engine.ts";

function guide(schemeId, values = {}) {
  return getEligibilityGuide(schemeId, { schemeId, values });
}

const open = "college-a98f7c6a6e52ca15";
const merit = "college-925991566d7fcbf4";
const eklavya = "college-a67f7636bfb59ee6";
const maths = "college-4812f979cca7fcb8";
const vidya = "college-e94e1c05b07e8ca8";
const fresh = { renewal: "no", currentClass: "yes", firstAttemptSscPercent: "yes" };
const renewal = { ...fresh, renewal: "yes", class11Percent: "yes" };
const shahu = { currentClass: "yes", class10Percent: "yes", maharashtraResident: "yes" };
const graduate = {
  annualParentsIncomeInr: "yes", hasPartOrFullTimeJob: "no",
  maharashtraResident: "yes", studiesInMaharashtra: "yes",
};

test("only reviewed snapshots enter the engine", async () => {
  const drafts = await checkDrafts();
  assert.equal(reviewedPilots([...drafts, { schemeId: "unreviewed" }]).length, 5);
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
  assert.deepEqual(new Set(ids), new Set([open, merit, eklavya, maths, vidya]));
  for (const id of ids) {
    assert.equal(hasEligibilityGuide(id), true);
    assert.equal(eligibilityHref(id), "/eligibility?scheme=" + id);
  }
  for (const id of ["", "missing", "college-ae806c823ba3149d", open + "&renewal=yes"]) {
    assert.equal(hasEligibilityGuide(id), false);
  }
});

test("every conversational answer path agrees with the standalone guide", () => {
  assert.equal(startGuide("unknown"), undefined);
  function visit(session, standalone, count) {
    assert.ok(count <= 4, "skipped or uncertain answer caused a loop");
    const { guide: actual, question } = guideStep(session);
    assert.deepEqual(actual, getEligibilityGuide(standalone.schemeId, standalone));
    if (!question) return 1;
    let total = 0;
    for (const answer of ["yes", "no", "unsure", "skip"]) {
      const next = updateAnswer(standalone.schemeId, standalone, question.id, answer === "skip" ? undefined : answer);
      total += visit(advanceGuide(session, answer), next, count + 1);
    }
    return total;
  }
  assert.equal(visit(startGuide(eklavya), createAnswers(eklavya), 0), 256);
  assert.equal(visit(startGuide(merit), createAnswers(merit), 0), 64);
  assert.equal(visit(startGuide(open), createAnswers(open), 0), 112);
});

test("edits remove hidden answers and skips, and reopened renewal branches ask again", () => {
  for (const answer of ["skip", "yes"]) {
    let session = startGuide(open);
    for (const reply of ["yes", "yes", "yes", answer]) session = advanceGuide(session, reply);
    assert.equal(guideStep(session).question, undefined);
    session = advanceGuide({ ...session, editing: "renewal" }, "no");
    assert.deepEqual(session.answers.values, fresh);
    assert.deepEqual(session.skipped, []);
    session = advanceGuide({ ...session, editing: "renewal" }, "yes");
    assert.equal(guideStep(session).question.id, "class11Percent");
    session = advanceGuide(session, "no");
    assert.equal(guideStep(session).guide.status, "criteria-not-met");
    session = advanceGuide({ ...session, editing: "class11Percent" }, "yes");
    assert.equal(guideStep(session).guide.status, "checked-criteria-met");
  }
});

test("capture review binds each pilot citation to its published source and exact field", async () => {
  const { listSchemes } = await import("../../src/features/schemes/index.ts");
  const records = listSchemes();
  const drafts = await checkDrafts({ reviewedOnly: true });
  const pilots = reviewedPilots(drafts);
  const audit = (await import("../../data/evidence-review.json", { with: { type: "json" } })).default;
  let fields = 0;
  for (const { schemeId, source, criteria, captureFields: matched } of pilots) {
    assert.equal(matched.length, 5);
    fields += matched.length;
    const record = records.find(s => s.id === schemeId);
    const guide = getEligibilityGuide(schemeId, updateAnswer(schemeId, createAnswers(schemeId), "renewal", "yes"));
    for (const c of [...criteria, ...guide.questions, ...guide.checks, ...guide.blocked, ...guide.manual, ...guide.notes]) {
      assert.ok([record[c.section]].flat().some(text => text.includes(c.evidence)));
      assert.equal(hasCaptureEvidence(schemeId, source, c.section), true);
    }
    assert.equal(hasCaptureEvidence(schemeId, { ...source, retrievedOn: "2026-12-25" }, "benefits"), false);
    assert.equal(hasCaptureEvidence(schemeId, source, "deadline"), false);
    const draft = drafts.find(d => d.schemeId === schemeId);
    assert.deepEqual(captureFields({ ...draft, sourceSha256: "0".repeat(64) }, audit), []);
    const changed = structuredClone(audit);
    changed.pilots[schemeId].unmatchedFields.push("benefits");
    assert.ok(!captureFields(draft, changed).includes("benefits"));
  }
  assert.equal(fields, 25);
  const other = records.find(s => !hasEligibilityGuide(s.id));
  assert.equal(hasCaptureEvidence(other.id, other.source, "eligibility"), false);
});

test("all 560 conversational paths keep identical decisions and sources in all three languages", () => {
  const passages = list => list.map(({ id, section, evidence, outcome }) => ({ id, section, evidence, outcome }));
  const facts = guide => ({
    schemeId: guide.schemeId, status: guide.status, source: guide.source,
    renewalPending: guide.renewalPending, needsConfirmation: guide.needsConfirmation,
    questions: passages(guide.questions), checks: passages(guide.checks),
    manual: passages(guide.manual), blocked: passages(guide.blocked), notes: passages(guide.notes),
  });
  function visit(session) {
    const en = guideStep(session, "en");
    for (const locale of ["mr", "hi"]) {
      const localized = guideStep(session, locale);
      assert.deepEqual(localized.guide, getEligibilityGuide(session.answers.schemeId, session.answers, locale));
      assert.deepEqual(facts(localized.guide), facts(en.guide));
      assert.equal(localized.question?.id, en.question?.id);
      assert.equal(localized.guide.locale, locale);
      for (const wording of [localized.guide.summary, ...localized.guide.questions.map(q => q.prompt),
        ...localized.guide.checks.map(c => c.reason),
        ...[...localized.guide.manual, ...localized.guide.notes, ...localized.guide.blocked].map(n => n.message)]) {
        assert.match(wording, /\p{Script=Devanagari}/u);
      }
      for (const q of localized.guide.questions) {
        const original = en.guide.questions.find(english => english.id === q.id);
        for (const threshold of original.prompt.match(/₹75,000|\d+%/g) ?? []) assert.ok(q.prompt.includes(threshold));
      }
    }
    if (!en.question) return 1;
    return ["yes", "no", "unsure", "skip"].reduce((sum, answer) => sum + visit(advanceGuide(session, answer)), 0);
  }
  assert.equal([open, merit, eklavya, maths, vidya].reduce((total, id) => total + visit(startGuide(id)), 0), 560);
  for (const locale of ["mr", "hi"]) {
    assert.equal(eligibilityHref(open, locale), "/eligibility?scheme=" + open + "&lang=" + locale);
    const result = getEligibilityGuide(eklavya, { schemeId: eklavya, values: graduate }, locale);
    assert.match(result.checks.find(c => c.id === "hasPartOrFullTimeJob").reason, locale === "mr" ? /करत नसावे/ : /नहीं करनी चाहिए/);
    assert.equal(result.status, "official-verification-required");
  }
});

test("new guides keep disputed conditions unresolved and isolate each answer", () => {
  for (const [id, field] of [[maths, "physicsOrMathsUndergraduate"], [vidya, "stateVidyaniketanClass10"]]) {
    const values = { [field]: "yes", studiesInMaharashtra: "yes", maharashtraResident: "yes" };
    const result = guide(id, values);
    assert.deepEqual(result.questions.map(q => q.id), Object.keys(values));
    assert.equal(result.status, "official-verification-required");
    assert.equal(result.needsConfirmation, true);
    assert.match(result.blocked[0].message, id === maths ? /at least 60%.*more than 60%/ : /whether 60%/);
    if (id === vidya) assert.match(result.blocked[1].message, /undergraduate.*11 and 12/);
    for (const key of Object.keys(values)) {
      assert.equal(guide(id, { ...values, [key]: "no" }).status, "criteria-not-met");
      assert.equal(guide(id, { ...values, [key]: "unsure" }).status, "needs-verification");
    }
  }
});
