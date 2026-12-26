import assert from "node:assert/strict";
import { test } from "node:test";
import { listSchemes } from "../../src/features/schemes/index.ts";
import { hasEligibilityGuide } from "../../src/features/eligibility/engine.ts";
import { createRetriever } from "../../src/lib/server/ask/retrieval.ts";
import { createAskHandler } from "../../src/lib/server/ask/handler.ts";
import { explain } from "../../src/lib/server/ask/gemini.ts";

const retrieve = createRetriever(listSchemes(), "https://mahadbt2.maharashtra.gov.in/farmer");
const handler = createAskHandler(retrieve, explain, hasEligibilityGuide);
const request = (body, contentType = "application/json") => new Request("http://localhost/api/ask", {
  method: "POST", headers: { "Content-Type": contentType }, body: JSON.stringify(body),
});
const question = "What documents do I need for Eklavya Scholarship?";
const match = retrieve(question);
const valid = {
  id: match.scheme.id, field: "documents", quote: match.evidence.documents[0].split("\n")[0],
  text: "The income certificate needs to come from the Tahsildar.",
};

function provider(data) {
  return Response.json({ candidates: [{ finishReason: "STOP", content: { parts: [{ text: JSON.stringify(data) }] } }] });
}

test("invalid requests and local clarifications never invoke Gemini", async () => {
  const local = createAskHandler(retrieve, () => assert.fail("unexpected provider call"), hasEligibilityGuide);
  for (const body of [{}, { question: " " }, { question: "a".repeat(501) }, { question, history: [] },
    { question, locale: "fr" }, { question: "email me at example@example.com" }, { question: "1234 1234 1234" },
    { question: "ABCDE1234F" }, { question: "x".repeat(4200) }]) {
    assert.equal((await local(request(body))).status, 400);
  }
  assert.equal((await local(request({ question }, "text/plain"))).status, 415);
  for (const [question, kind] of [
    ["Which scholarships can I explore as a college student?", "discover"],
    ["Dr Panjabrao Deshmukh Hostel Maintenance Allowance", "clarify"],
    ["Eklavya deadline", "unavailable"], ["Farmers", "unavailable"],
  ]) {
    const res = await local(request({ question }));
    assert.equal((await res.json()).kind, kind, question);
    assert.match(res.headers.get("cache-control"), /no-store/);
  }
});

test("only requested fields go to the provider and links come from the released record", async t => {
  process.env.GEMINI_API_KEY = "fixture";
  const mock = t.mock.method(globalThis, "fetch", async () => provider(valid));
  const result = await (await handler(request({ question: "What documents?", schemeId: match.scheme.id }))).json();
  assert.equal(result.explanation.text, valid.text);
  assert.equal(result.guide, true);
  assert.deepEqual(result.scheme, match.scheme);
  const [url, init] = mock.mock.calls[0].arguments;
  assert.ok(!url.includes("fixture"));
  const sent = JSON.parse(JSON.parse(init.body).contents[0].parts[0].text);
  assert.deepEqual(sent.evidence, match.evidence);
  assert.equal("question" in sent, false);
  assert.ok(!init.body.includes("What documents?"));
});

test("missing credentials, outages, invalid citations and unsafe summaries preserve original evidence", async t => {
  delete process.env.GEMINI_API_KEY;
  const send = async () => (await handler(request({ question }))).json();
  assert.equal((await send()).explanation, null);
  process.env.GEMINI_API_KEY = "fixture";
  let reply;
  t.mock.method(globalThis, "fetch", () => reply());
  for (reply of [
    () => { throw new DOMException("Timed out", "TimeoutError"); },
    () => new Response(null, { status: 429 }),
    () => new Response("not JSON"),
    () => provider({ ...valid, id: "invented" }),
    () => provider({ ...valid, field: "deadline" }),
    () => provider({ ...valid, quote: "invented quotation" }),
    () => provider({ ...valid, text: "You qualify for this scholarship." }),
    () => provider({ ...valid, text: "You receive ₹5000." }),
    () => provider({ ...valid, url: "https://example.com" }),
  ]) {
    const result = await send();
    assert.equal(result.explanation, null);
    assert.deepEqual(result.evidence, match.evidence);
  }
});

test("localized explanations require Devanagari and a verbatim source quote", async t => {
  process.env.GEMINI_API_KEY = "fixture";
  // Isolate this suite from the per-instance budget consumed in other tests.
  const { explain: localized } = await import("../../src/lib/server/ask/gemini.ts?localized");
  const localHandler = createAskHandler(retrieve, localized, hasEligibilityGuide);
  let reply;
  const mock = t.mock.method(globalThis, "fetch", async () => provider(reply));
  for (const [locale, language, text] of [
    ["mr", "Marathi", "तहसीलदारांनी दिलेले उत्पन्नाचे प्रमाणपत्र आवश्यक आहे."],
    ["hi", "Hindi", "तहसीलदार द्वारा जारी आय प्रमाणपत्र आवश्यक है।"],
  ]) {
    const ask = async () => (await localHandler(request({ question, locale }))).json();
    reply = { ...valid, text };
    const result = await ask();
    assert.equal(result.explanation.text, text);
    assert.deepEqual(result.evidence, match.evidence);
    assert.deepEqual(result.scheme, match.scheme);
    const body = JSON.parse(mock.mock.calls.at(-1).arguments[1].body);
    assert.ok(body.systemInstruction.parts[0].text.includes(language));
    for (reply of [valid, { ...valid, text, quote: text }, { ...valid, text: "आपको ५००० रुपये मिलेंगे।" },
      { ...valid, text: "तुम्ही पात्र आहात." }, { ...valid, text: "आप पात्र हैं।" }]) {
      assert.equal((await ask()).explanation, null);
    }
    assert.equal(mock.mock.callCount(), locale === "mr" ? 6 : 12);
    const sensitive = await handler(request({ locale, question: "१२३४ ५६७८ ९०१२" }));
    assert.equal(sensitive.status, 400);
  }
});

test("release cases keep deadlines and eligibility local across languages", async () => {
  const local = createAskHandler(retrieve, () => assert.fail("unexpected provider call"), hasEligibilityGuide);
  for (const question of ["Eklavya application deadline", "Eklavya Scholarship last day to apply",
    "Eklavya Scholarship applications still open?", "एकलव्य अर्ज कधीपर्यंत करू शकतो", "एकलव्य आवेदन कब तक कर सकते हैं"]) {
    const result = await (await local(request({ question }))).json();
    assert.equal(result.kind, "unavailable", question);
    assert.deepEqual(result.missing, ["deadline"], question);
  }
  for (const question of ["Can I apply for Eklavya?", "एकलव्य पात्रता", "एकलव्य की पात्रता क्या है?"]) {
    const result = await (await local(request({ question }))).json();
    assert.deepEqual(result.evidence, retrieve("Eklavya eligibility").evidence, question);
    assert.equal(result.explanation, null);
  }
  const partial = await (await local(request({ question: "Eklavya documents and deadline" }))).json();
  assert.deepEqual(partial.missing, ["deadline"]);
  assert.deepEqual(partial.evidence, match.evidence);
});

test("unsafe paraphrases are rejected even with a valid quote and budget remaining", async t => {
  process.env.GEMINI_API_KEY = "fixture";
  const { explain } = await import("../../src/lib/server/ask/gemini.ts?review");
  let reply;
  const mock = t.mock.method(globalThis, "fetch", async () => provider(reply));
  for (const [locale, text] of [["en", "Apply by next Friday."], ["en", "You will receive the scholarship."],
    ["mr", "तुम्ही पात्र ठरता."], ["hi", "आवेदन की आखिरी तारीख कल है।"]]) {
    reply = { ...valid, text };
    assert.equal(await explain(match, new AbortController().signal, locale), null);
  }
  assert.equal(mock.mock.callCount(), 4);
});

test("Gemini stops after twenty requests and preserves evidence on exhaustion", async t => {
  process.env.GEMINI_API_KEY = "fixture";
  const { explain } = await import("../../src/lib/server/ask/gemini.ts?budget");
  const local = createAskHandler(retrieve, explain, hasEligibilityGuide);
  const mock = t.mock.method(globalThis, "fetch", async () => provider(valid));
  for (let i = 0; i < 21; i++) {
    const result = await (await local(request({ question }))).json();
    assert.equal(result.explanation?.text, i < 20 ? valid.text : undefined);
    assert.deepEqual(result.evidence, match.evidence);
  }
  assert.equal(mock.mock.callCount(), 20);
});
