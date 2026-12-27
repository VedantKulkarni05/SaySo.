import assert from "node:assert/strict";
import { test } from "node:test";
import { previewExamples } from "../../src/features/landing/content.ts";
import { listSchemes } from "../../src/features/schemes/index.ts";
import { createRetriever, createRouter } from "../../src/lib/server/ask/retrieval.ts";

const records = listSchemes();
const farmer = "https://mahadbt2.maharashtra.gov.in/farmer";
const retrieve = createRetriever(records, farmer);
const eklavya = records.find(s => s.source.title === "Eklavya Scholarship");
const hostel = "Dr Panjabrao Deshmukh Hostel Maintenance Allowance";

test("every released title resolves to its own ID or all departments with that title", () => {
  for (const record of records) {
    const title = record.source.title;
    const matches = records.filter(s => s.source.title === title);
    const result = retrieve(title);
    if (matches.length === 1) {
      assert.equal(result.scheme?.id, record.id, title);
      assert.deepEqual(result.evidence, { summary: record.summary });
    } else {
      assert.equal(result.reason, "department", title);
      assert.deepEqual(result.schemes.map(s => s.id), matches.map(s => s.id));
      const qualified = retrieve(title + " " + record.department);
      assert.equal(qualified.scheme?.id, record.id, title);
    }
  }
});

test("conversational questions select only requested evidence and include source attribution", () => {
  for (const [query, fields] of [
    ["What documents do I need for Eklavya Scholarship?", ["documents"]],
    ["Ekalavya documents", ["documents"]],
    ["Am I eligible for EKLAVYA?", ["eligibility"]],
    ["How can I apply for Eklavya?", ["application"]],
    ["How do I apply for Eklavya?", ["application"]],
    ["Eklavya benefits and documents", ["benefits", "documents"]],
    ["How much does Eklavya pay?", ["benefits"]],
  ]) {
    const r = retrieve(query);
    assert.equal(r.kind, "answer", query);
    assert.equal(r.scheme.id, eklavya.id);
    assert.deepEqual(r.scheme.source, eklavya.source);
    assert.deepEqual(r.evidence, Object.fromEntries(fields.map(k => [k, eklavya[k]])));
  }
});

test("missing deadlines and renewal rules stay unknown even for an exact match", () => {
  for (const field of ["deadline", "renewal"]) {
    const r = retrieve("Eklavya Scholarship " + field);
    assert.equal(r.kind, "unavailable");
    assert.deepEqual(r.missing, [field]);
  }
  const both = retrieve("Eklavya Scholarship documents and deadline");
  assert.deepEqual(both.missing, ["deadline"]);
  assert.deepEqual(both.evidence, { documents: eklavya.documents });
});

test("broad requests return at most three relevant choices or ask for a category", () => {
  assert.equal(retrieve("Which schemes can I apply for?").reason, "category");
  for (const [q, category, count] of [
    ["I'm a college student. Which scholarships are available for me?", "college-student", 54],
    ["Scholarships for school students", "school-student", 15],
    ["Schemes for pensioners", "pensioner", 1],
    ["Schemes for persons with disabilities", "divyang", 1],
  ]) {
    const r = retrieve(q);
    assert.equal(r.kind, "discover", q);
    assert.equal(r.total, count);
    assert.equal(r.schemes.length, Math.min(3, count));
    assert.ok(r.schemes.every(s => s.source.url.endsWith("/" + category) && !s.documents));
  }
  const r = retrieve("OBC scholarships for college students");
  assert.match(r.schemes[0].source.title, /OBC/);
  assert.deepEqual(r, retrieve("OBC scholarships for college students"));
});

test("an empty farmer category offers an official route while named livestock records remain available", () => {
  assert.deepEqual(retrieve("What benefits can farmers get?"),
    { kind: "unavailable", reason: "coverage", url: farmer });
  assert.equal(retrieve("Subsidy for purchase of chaff cutter machines for livestock farmers").kind, "answer");
});

test("never substitute held or unrelated schemes", () => {
  for (const q of [hostel + " Medical Education", hostel + " SEBC", "Fish Waste Recycling Project", "Gaushala subsidy",
    "unicorn spacecraft grant", ""]) {
    assert.equal(retrieve(q).kind, "unavailable", q);
  }
  assert.equal(retrieve(hostel + " Technical Education").scheme.department, "Directorate of Technical Education");
  assert.equal(retrieve("Compare Open Merit Scholarships in Junior College and Eklavya Scholarship").reason, "scheme");
});

test("only use a valid selected ID for follow-ups, and never override an explicit new name", () => {
  assert.equal(retrieve("What documents?", "college-4ed6272fc7d37762").reason, "selection");
  assert.deepEqual(retrieve("What documents?", eklavya.id).evidence, { documents: eklavya.documents });
  assert.equal(retrieve("Open Merit benefits", eklavya.id).scheme.id, "college-a98f7c6a6e52ca15");
  assert.equal(retrieve("unknown scholarship", eklavya.id).kind, "unavailable");
  const a = retrieve("Eklavya documents");
  a.evidence.documents.length = 0;
  assert.deepEqual(retrieve("Eklavya documents").evidence.documents, eklavya.documents);
});

test("Marathi, Hindi, mixed and romanized questions select the same evidence", () => {
  for (const [english, variants] of [
    ["Eklavya documents", [
      "एकलव्य शिष्यवृत्तीसाठी कोणती कागदपत्रे लागतात?",
      "एकलव्य छात्रवृत्ति के लिए कौन से दस्तावेज़ चाहिए?",
      "Eklavya Scholarship साठी कोणती कागदपत्रे लागतात?",
      "Eklavya ke liye kaun se documents chahiye?",
      "Ekalavya sathi konti kagadpatre lagtat?",
    ]],
    ["Eklavya eligibility", ["एकलव्य शिष्यवृत्तीची पात्रता काय आहे?", "Eklavya की पात्रता क्या है?"]],
    ["Eklavya benefits", ["एकलव्य शिष्यवृत्तीची रक्कम किती आहे?", "एकलव्य छात्रवृत्ति में कितनी राशि मिलती है?"]],
    ["Open Merit benefits", ["ओपन मेरिटचे फायदे काय आहेत?", "Open Merit ke labh kya hain?"]],
    ["Open Merit renewal", ["ओपन मेरिटचे नूतनीकरण कसे करावे?", "ओपन मेरिट का नवीनीकरण कैसे करें?"]],
    ["Eklavya deadline", ["एकलव्य अर्जाची अंतिम तारीख काय आहे?", "एकलव्य के आवेदन की अंतिम तिथि क्या है?"]],
    ["Dr Panjabrao Deshmukh Hostel Maintenance Allowance", ["डॉ. पंजाबराव देशमुख वसतिगृह निर्वाह भत्ता"]],
    ["Farmers", ["शेतकऱ्यांसाठी कोणत्या योजना आहेत?", "किसानों के लिए कौन सी योजनाएँ हैं?"]],
    ["College students", ["कॉलेज के छात्रों के लिए कौन सी छात्रवृत्तियाँ हैं?", "महाविद्यालयीन विद्यार्थ्यांसाठी कोणत्या शिष्यवृत्त्या आहेत?"]],
  ]) {
    for (const question of variants) assert.deepEqual(retrieve(question), retrieve(english), question);
  }
});

test("an unknown name never silently inherits the selected scheme", () => {
  assert.equal(retrieve("अज्ञात योजना कागदपत्रे", eklavya.id).kind, "unavailable");
  assert.equal(retrieve("अज्ञात योजना के दस्तावेज", eklavya.id).kind, "unavailable");
});

test("all localized examples, category buttons and follow-ups preserve English behavior", async () => {
  const { messages } = await import("../../src/features/ask/messages.ts");
  const english = messages("en");
  // Study discovery runs in the router before catalogue keyword matching.
  const route = createRouter(records, farmer, async () => null);
  const signal = new AbortController().signal;
  for (const locale of ["mr", "hi"]) {
    const localized = messages(locale);
    assert.deepEqual(retrieve(localized.starterQuestions.discovery), retrieve(english.starterQuestions.discovery));
    for (const group of ["examples", "categories", "followUps"]) {
      const selection = group === "followUps" ? eklavya.id : undefined;
      for (const [i, q] of localized[group].entries()) {
        const expected = await route(english[group][i], selection, { locale: "en", signal });
        assert.deepEqual(await route(q, selection, { locale, signal }), expected, q);
      }
    }
  }
});

test("localized benefit follow-ups preserve original tables and amounts across the release", () => {
  for (const record of records) {
    for (const question of ["लाभ काय आहेत?", "क्या लाभ मिलता है?"]) {
      const r = retrieve(question, record.id);
      assert.equal(r.scheme.id, record.id);
      assert.deepEqual(r.evidence.benefits, record.benefits);
    }
  }
});

test("both landing scholarship examples retrieve the cited document list", () => {
  for (const example of [previewExamples.eklavya, previewExamples.eklavyaMarathi]) {
    const result = retrieve(example.question);
    assert.equal(result.scheme?.id, eklavya.id);
    assert.equal(example.href, eklavya.source.url);
    assert.deepEqual(result.evidence, { documents: eklavya.documents });
  }
});

test("landing starter links prefill known questions in the correct language", async () => {
  const { resolveLandingStarter, heroContent } = await import("../../src/features/landing/content.ts");
  const { messages } = await import("../../src/features/ask/messages.ts");
  for (const [id, example] of Object.entries(previewExamples)) {
    const starter = resolveLandingStarter(id);
    assert.equal(starter.question, example.question);
    assert.equal(starter.locale, example.locale);
    assert.equal(starter.question, messages(starter.locale).starterQuestions[starter.topic]);
  }
  assert.equal(resolveLandingStarter("discovery").question, heroContent.suggestion.question);
  for (const invalid of [undefined, "", "constructor", "__proto__", ["postgraduate"], "my private question"]) {
    assert.equal(resolveLandingStarter(invalid), undefined);
  }
});

test("the landing postgraduate example follows the reviewed conversational journey", async () => {
  const { afterResult, resolveReply } = await import("../../src/features/ask/conversation.ts");
  const { hasEligibilityGuide, startGuide, guideStep } = await import("../../src/features/eligibility/engine.ts");
  const example = previewExamples.postgraduate;
  const route = createRouter(records, farmer, async () => null);
  const r = await route(example.question, undefined, { locale: example.locale, signal: new AbortController().signal });
  assert.equal(r.kind, "discover");
  assert.equal(example.href, eklavya.source.url);
  const state = afterResult({}, r, hasEligibilityGuide);
  assert.equal(state.prompt.kind, "stream");
  const offered = resolveReply(state, example.continuation.reply);
  assert.equal(offered.kind, "local");
  const confirmed = resolveReply(offered.state, example.continuation.consent);
  assert.deepEqual(confirmed, { kind: "guide", id: eklavya.id });
  const step = guideStep(startGuide(confirmed.id));
  assert.equal(step.question.prompt, example.continuation.question);
  assert.equal(step.guide.source.retrievedOn, "2026-12-24");
});
