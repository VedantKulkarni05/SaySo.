import assert from "node:assert/strict";
import { test } from "node:test";
import { createExplanationCache } from "../../src/lib/server/ask/explanation-cache.ts";
import { createAskHandler } from "../../src/lib/server/ask/handler.ts";
import { createRetriever } from "../../src/lib/server/ask/retrieval.ts";
import { listSchemes } from "../../src/features/schemes/index.ts";
import { hasEligibilityGuide } from "../../src/features/eligibility/engine.ts";

const retrieve = createRetriever(listSchemes(), "https://mahadbt2.maharashtra.gov.in/farmer");
const match = retrieve("What documents are needed for Eklavya Scholarship?");
const quote = match.evidence.documents[0].split("\n")[0];
const valid = { field: "documents", quote, text: "The income certificate needs to come from the Tahsildar." };
const signal = new AbortController().signal;

test("same public fields share a cache entry after separate validated retrievals", async () => {
  let generations = 0, retrievals = 0, speeches = 0;
  const cached = createExplanationCache(async () => { generations++; return valid; }, { version: () => "release" });
  const handler = createAskHandler((...args) => { retrievals++; return retrieve(...args); },
    cached, hasEligibilityGuide, () => ({ token: "fixture-" + ++speeches }));
  const ask = async question => {
    const res = await handler(new Request("http://localhost/api/ask", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ question, schemeId: match.scheme.id }),
    }));
    assert.match(res.headers.get("cache-control"), /private, no-store/);
    return res.json();
  };
  const a = await ask("What documents?");
  const b = await ask("Documents required?");
  assert.deepEqual(a.evidence, match.evidence);
  assert.deepEqual(a.explanation, valid);
  assert.deepEqual(b.explanation, valid);
  assert.notDeepEqual(a.speech, b.speech);
  assert.equal(generations, 1);
  assert.equal(retrievals, 2);
  assert.equal(speeches, 2);
  await ask("What are the eligibility requirements?");
  assert.equal(generations, 1);
});

test("cache isolates language, scheme, field set, release version, and updated evidence", async () => {
  let count = 0, version = "one";
  const cache = createExplanationCache(async (answer, _signal, locale) => {
    count++;
    const field = Object.keys(answer.evidence)[0];
    return { field, quote: [answer.evidence[field]].flat()[0], text: locale };
  }, { version: () => version });
  for (const [answer, locale] of [
    [match, "en"], [match, "mr"], [match, "hi"], [retrieve("Open Merit documents"), "en"],
    [{ ...match, evidence: { ...match.evidence, benefits: ["Original benefit text"] } }, "en"],
    [{ ...match, evidence: { documents: ["Changed source wording"] } }, "en"],
  ]) {
    const expected = count + 1;
    await cache(answer, signal, locale);
    await cache(answer, signal, locale);
    assert.equal(count, expected);
  }
  // Identical fields in a different order are the same public answer.
  await cache({ ...match, evidence: { benefits: ["Original benefit text"], ...match.evidence } }, signal);
  assert.equal(count, 6);
  version = "two";
  await cache(match, signal);
  assert.equal(count, 7);
});

test("cache expires entries, bounds storage, and returns independent values", async () => {
  let count = 0, now = 0;
  const cache = createExplanationCache(async () => { count++; return { ...valid }; }, {
    version: () => "release", now: () => now, ttlMs: 100, maxEntries: 2,
  });
  const original = await cache(match, signal);
  original.text = "changed";
  // The stored value is a copy, not a mutable result from a request.
  assert.equal((await cache(match, signal)).text, "The income certificate needs to come from the Tahsildar.");
  await cache(match, signal, "mr");
  await cache(match, signal);
  await cache(match, signal, "hi");
  assert.equal(count, 3);
  await cache(match, signal);
  assert.equal(count, 3);
  await cache(match, signal, "mr");
  assert.equal(count, 4);
  now = 100;
  await cache(match, signal, "mr");
  assert.equal(count, 5);
});

test("no failed, incomplete, cancelled, or eligibility answers enter the cache", async () => {
  let count = 0, result = null, enabled = true;
  const cache = createExplanationCache(async () => { count++; return result; }, {
    version: () => "release", enabled: () => enabled,
  });
  for (result of [null, { failure: "provider outage" }, { ...valid, quote: "invented" }]) {
    await cache(match, signal);
    await cache(match, signal);
  }
  assert.equal(count, 6);
  for (const answer of [
    { ...match, localOnly: true }, { ...match, missing: ["deadline"] },
    { ...match, evidence: { eligibility: ["Private guide decision"] } },
  ]) assert.equal(await cache(answer, signal), null);
  assert.equal(await cache(match, AbortSignal.abort()), null);
  assert.equal(count, 6);
  result = valid;
  await cache(match, signal);
  assert.equal(count, 7);
  enabled = false;
  assert.equal(await cache(match, signal), null);
  assert.equal(count, 7);

  const controller = new AbortController();
  let cancelledCalls = 0;
  const cancelled = createExplanationCache(async () => { cancelledCalls++; controller.abort(); return valid; }, { version: () => "release" });
  await cancelled(match, controller.signal);
  await cancelled(match, signal);
  assert.equal(cancelledCalls, 2);
});

test("actual Gemini adapter caches only a citation-validated explanation", async t => {
  const { explain } = await import("../../src/lib/server/ask/gemini.ts?cache");
  const previous = process.env.GEMINI_API_KEY;
  process.env.GEMINI_API_KEY = "fixture";
  try {
    let reply = { id: match.scheme.id, ...valid, quote: "invented source text" };
    const provider = t.mock.method(globalThis, "fetch", async () => Response.json({
      candidates: [{ finishReason: "STOP", content: { parts: [{ text: JSON.stringify(reply) }] } }],
    }));
    const cache = createExplanationCache(explain, { version: () => "release" });
    assert.equal(await cache(match, signal), null);
    reply = { id: match.scheme.id, ...valid };
    assert.deepEqual(await cache(match, signal), valid);
    assert.deepEqual(await cache(match, signal), valid);
    assert.equal(provider.mock.callCount(), 2);
  } finally {
    if (previous === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = previous;
  }
});
