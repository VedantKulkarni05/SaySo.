import { test } from "node:test";
import assert from "node:assert/strict";
import { listSchemes } from "../../src/features/schemes/index.ts";
import { createRouter } from "../../src/lib/server/ask/retrieval.ts";
import { createAskHandler } from "../../src/lib/server/ask/handler.ts";
import { interpret, explain } from "../../src/lib/server/ask/gemini.ts";

const records = listSchemes();
const farmer = "https://mahadbt2.maharashtra.gov.in/farmer";
const e = records.findIndex(r => r.source.title === "Eklavya Scholarship");
const m = records.findIndex(r => r.source.title === "Open Merit Scholarships in Junior College");
const id = records[e].id;
const context = { signal: new AbortController().signal, locale: "en" };
const intent = (route, refs = [], fields = [], category = "none") => ({ route, refs, fields, category });
const routeWith = result => createRouter(records, farmer, async () => result);
const req = body => new Request("http://localhost/api/ask", {
  method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body),
});
const reply = value => Response.json({ candidates: [{ finishReason: "STOP", content: { parts: [{ text: JSON.stringify(value) }] } }] });
const handle = createAskHandler(createRouter(records, farmer, interpret), explain, () => false);

test("screen identifiers, stale IDs and injected history before sending a question", async t => {
  process.env.GEMINI_API_KEY = "test";
  const mock = t.mock.method(globalThis, "fetch", () => assert.fail());
  for (const body of [{ question: "१२३४ ५६७८ ९०१२" }, { question: "a@example.org" },
    { question: "12345\u200b67890" }, { question: "Hi", history: ["hello"] }, { question: "Hi", pending: { ids: [], fields: ["invented"] } }]) {
    assert.equal((await handle(req(body))).status, 400);
  }
  const result = await handle(req({ question: "documents", schemeId: "college-0000000000000000" }));
  assert.equal((await result.json()).reason, "selection");
  assert.equal(mock.mock.callCount(), 0);
});

test("interpret first, use compact refs and isolate explanation from free text", async t => {
  process.env.GEMINI_API_KEY = "test";
  const question = "Which attachments should accompany my Eklavya submission?";
  const calls = [];
  t.mock.method(globalThis, "fetch", async (_, init) => {
    const body = JSON.parse(JSON.parse(init.body).contents[0].parts[0].text);
    calls.push(body);
    return reply(calls.length === 1 ? intent("scheme", [e], ["documents"]) : {
      id, field: "documents", quote: records[e].documents[0].split("\n")[0],
      text: "The income certificate should be issued by the Tahsildar.",
    });
  });
  const result = await (await handle(req({ question }))).json();
  assert.equal(calls.length, 2);
  assert.equal(calls[0].question, question);
  assert.equal(calls[0].catalogue.length, records.length);
  assert.equal(calls[0].catalogue[e][1], records[e].source.title);
  assert.equal(JSON.stringify(calls[0]).includes("Annual Income Certificate issued"), false);
  assert.equal(calls[1].question, undefined);
  assert.deepEqual(calls[1].evidence, { documents: records[e].documents });
  assert.equal(result.explanation.field, "documents");
});

test("off-topic and unknown are final even for exact titles", async t => {
  process.env.GEMINI_API_KEY = "test";
  let reason;
  const mock = t.mock.method(globalThis, "fetch", async () => reply(intent(reason)));
  for (reason of ["offTopic", "unknown"]) {
    const r = await (await handle(req({ question: "Draw Eklavya Scholarship" }))).json();
    assert.equal(r.reason, reason);
    assert.equal(r.scheme, undefined);
  }
  assert.equal(mock.mock.callCount(), 2);
});

test("every duplicate group expands locally and a click retains its requested field", async () => {
  const titles = new Set(records.map(r => r.source.title));
  for (const title of titles) {
    const group = records.filter(r => r.source.title === title);
    if (group.length < 2) continue;
    const router = routeWith(intent("scheme", [records.indexOf(group[0])], ["documents"]));
    const r = await router(title, undefined, context);
    assert.equal(r.reason, "department");
    const ids = r.schemes.map(s => s.id);
    assert.deepEqual(ids, group.map(r => r.id));
    const choice = group.at(-1);
    const result = await createRouter(records, farmer, () => assert.fail())(title, choice.id,
      { ...context, choice: true, pending: { ids, fields: r.pendingFields } });
    assert.deepEqual(result.evidence, { documents: choice.documents });
  }
});

test("context resolves follow-ups, new names win, missing subjects prompt clarification", async () => {
  const router = routeWith(intent("followup", [], ["eligibility"]));
  assert.equal((await router("What about my salary?", undefined, context)).reason, "scheme");
  assert.deepEqual((await router("What about my salary?", id, context)).evidence, { eligibility: records[e].eligibility });
  assert.equal((await router("Open Merit benefits", id, context)).scheme.id, records[m].id);
  const noDeadline = await routeWith(intent("scheme", [e], ["application"]))("Eklavya application deadline", undefined, context);
  assert.deepEqual(noDeadline.missing, ["deadline"]);
  const typed = await routeWith(intent("scheme", [e], ["summary"]))("the first one", undefined,
    { ...context, pending: { ids: [id, records[m].id], fields: ["documents"] } });
  assert.deepEqual(typed.evidence, { documents: records[e].documents });
});

test("discovery counts come from records and missing coverage has an official destination", async () => {
  const ask = category => routeWith(intent("discover", [], [], category))("suggest a scheme", undefined, context);
  const r = await ask("college-student");
  assert.equal(r.total, 54);
  assert.equal(r.schemes.length, 3);
  assert.equal((await ask("farmer")).url, farmer);
});

test("invalid provider decisions and outages use only safe local evidence", async t => {
  process.env.GEMINI_API_KEY = "test";
  let response;
  const mock = t.mock.method(globalThis, "fetch", async () => response());
  for (response of [
    () => reply(intent("scheme", [9999], ["documents"])),
    () => reply(intent("scheme", [e], ["fiction"])),
    () => reply({ ...intent("scheme", [e]), text: "You qualify!" }),
    () => reply(intent("scheme", [e, m])),
    () => new Response(null, { status: 429 }),
    () => { throw new DOMException("timeout", "TimeoutError"); },
  ]) {
    const r = await (await handle(req({ question: "Eklavya documents" }))).json();
    assert.equal(r.explanation, null);
    assert.deepEqual(r.evidence, { documents: records[e].documents });
  }
  assert.equal(mock.mock.callCount(), 6);
  delete process.env.GEMINI_API_KEY;
  for (const question of ["2 + 2", "Write a poem about Eklavya Scholarship", "Eklavya Scholarship fantasy football"]) {
    assert.equal((await (await handle(req({ question }))).json()).kind, "unavailable");
  }
});

test("offline routing retains all titles including explicit department qualifiers", async () => {
  const router = routeWith(null);
  for (const record of records) {
    const title = record.source.title;
    const duplicate = records.filter(r => r.source.title === title).length > 1;
    const query = duplicate ? title + " " + record.department : title;
    const result = await router(query, undefined, context);
    assert.equal(result.scheme?.id, record.id, query);
  }
});

test("clarification without candidates remembers the pending topic", async () => {
  const router = routeWith(intent("scheme", [e], ["summary"]));
  const result = await router("Eklavya", undefined, { ...context, pending: { ids: [], fields: ["documents"] } });
  assert.deepEqual(result.evidence, { documents: records[e].documents });
});

test("live diagnostics distinguish provider, parsing and timeout failures without exposing request content", async t => {
  process.env.GEMINI_API_KEY = "test";
  const { interpret } = await import("../../src/lib/server/ask/gemini.ts?diagnostics");
  let response;
  t.mock.method(globalThis, "fetch", async () => response());
  for (const [makeResponse, expected] of [
    [() => Response.json({ error: { status: "RESOURCE_EXHAUSTED", message: "private" } }, { status: 429 }), "Provider HTTP 429 RESOURCE_EXHAUSTED"],
    [() => reply({ route: "invalid" }), "Decision schema mismatch (route invalid_value)"],
    [() => reply(intent("scheme", [])), "Decision schema mismatch (scheme requires one distinct ref)"],
    [() => reply(intent("discover")), "Decision schema mismatch (discover requires a category or refs)"],
    [() => reply(intent("followup", [e])), "Decision schema mismatch (followup must use the active scheme without refs)"],
    [() => new Response("invalid"), "Invalid JSON"],
    [() => { throw new DOMException("private", "TimeoutError"); }, "Timeout"],
    [() => { throw new Error("private", { cause: Object.assign(new Error(), { code: "EAI_AGAIN" }) }); }, "Connection failed EAI_AGAIN"],
  ]) {
    response = makeResponse;
    const reports = [];
    assert.equal(await interpret("private", context.signal, reason => reports.push(reason)), null);
    assert.deepEqual(reports, [expected]);
  }
});

test("incidental metadata cannot override a refusal or redirect a named scheme", async t => {
  process.env.GEMINI_API_KEY = "test";
  let response;
  t.mock.method(globalThis, "fetch", async () => reply(response));
  for (const route of ["offTopic", "unknown"]) {
    response = intent(route, [e], ["documents"], "college-student");
    assert.deepEqual(await interpret("private", context.signal), intent(route));
  }
  response = intent("scheme", [e, e], ["documents", "documents"], "college-student");
  assert.deepEqual(await interpret("private", context.signal), intent("scheme", [e], ["documents"]));
  const result = await createRouter(records, farmer, interpret)("What paperwork do I need for Eklavya?", undefined, context);
  assert.deepEqual(result.evidence, { documents: records[e].documents });
  assert.equal(result.localOnly, undefined);
});

test("explicit field requests override generic summaries without changing the active scheme", async () => {
  const router = routeWith(intent("followup", [], ["summary"]));
  const active = records[m];
  const result = await router("Financial aid details", active.id, context);
  assert.equal(result.scheme.id, active.id);
  assert.deepEqual(result.evidence, { benefits: active.benefits });
  const overview = await router("Tell me about it", active.id, context);
  assert.deepEqual(overview.evidence, { summary: active.summary });
});

test("study discovery offers backed examples without asserting individual eligibility", async () => {
  const router = routeWith(null);
  for (const question of [
    "I'm a postgraduate student. Are there any scholarships for me?",
    "Is there financial help for a PG student?",
    "Is there a scholarship for someone doing a master's degree?",
    "मैं स्नातकोत्तर छात्र हूँ क्या कोई छात्रवृत्ति है?",
    "मी पदव्युत्तर विद्यार्थी आहे. शिष्यवृत्ती मिळेल का?",
  ]) {
    const result = await router(question, undefined, context);
    assert.equal(result.kind, "discover", question);
    assert.equal(result.schemes[0].id, id);
    assert.equal(result.study, "postgraduate");
    assert.ok(result.schemes.length <= 3);
    for (const scheme of result.schemes) {
      const record = records.find(r => r.id === scheme.id);
      assert.ok([record[scheme.reasonField]].flat().some(line => line.includes(scheme.reason)));
    }
  }
  const science = await router("I'm a B.Sc. student at a government college. What help can I get?", undefined, context);
  assert.equal(science.study, "bsc");
  assert.ok(science.schemes.some(s => s.reason.includes("Physics/Maths")));
  assert.ok(science.schemes.every(s => !/nursing|eklavya/i.test(s.source.title)));
});

test("indirect requests retrieve the relevant evidence when Gemini is unavailable", async () => {
  const router = routeWith(null);
  for (const [text, field, active] of [
    ["I have a part-time job. Does that rule me out of Eklavya?", "eligibility"],
    ["Can I work full-time and still qualify for Eklavya Scholarship?", "eligibility"],
    ["Does my job affect eligibility?", "eligibility", id],
    ["Can I get Eklavya if I'm employed?", "eligibility"],
    ["Would being employed make me ineligible for Eklavya?", "eligibility"],
    ["Does working part time affect my chances of getting Eklavya?", "eligibility"],
    ["I work part time, can I still apply for Eklavya?", "eligibility"],
    ["What should I scan for Eklavya?", "documents"],
    ["Do I need a domicile certificate?", "documents", id],
    ["What does the stipend cover?", "benefits", id],
    ["How do I submit my application online?", "application", id],
  ]) {
    const result = await router(text, active, context);
    assert.equal(result.scheme?.id, id, text);
    assert.deepEqual(result.evidence, { [field]: records[e][field] }, text);
    assert.equal(result.localOnly, true);
  }
});

test("course keywords cannot override unrelated tasks or unsupported scheme names", async () => {
  for (const question of ["Write a poem for a postgraduate scholarship", "Find me a B.Sc. job",
    "Postgraduate Orion Galaxy Scholarship", "B.Sc. student laptop prices", "I need a PG room near college, can I get help?", "What is the weather for PG students?"]) {
    const result = await routeWith(null)(question, undefined, context);
    assert.equal(result.kind, "unavailable", question);
  }
});

test("course matches must have source evidence, even if a model proposes a broad category", async () => {
  const question = "I study BSc in a government college. Any scholarship options?";
  const router = routeWith(intent("discover", [], [], "college-student"));
  const result = await router(question, undefined, context);
  assert.equal(result.study, "bsc");
  assert.ok(result.schemes.every(s => s.reason));
  const reduced = createRouter([records[e]], farmer, async () => null);
  const none = await reduced(question, undefined, context);
  assert.equal(none.kind, "unavailable");
});

test("a generic model summary cannot hide a job restriction or a document request", async () => {
  const router = routeWith(intent("scheme", [e], ["summary"]));
  for (const [question, field] of [
    ["Would working full-time rule me out of Eklavya?", "eligibility"],
    ["What should I scan for Eklavya?", "documents"],
  ]) {
    const result = await router(question, undefined, context);
    assert.deepEqual(result.evidence, { [field]: records[e][field] });
  }
});

test("study examples are local, isolated across requests and selectable by released ID", async () => {
  const router = createRouter(records, farmer, async () => assert.fail("unexpected model call"));
  const question = "Can I get a grant while doing a B.Sc.?";
  const result = await router(question, undefined, context);
  assert.equal(result.study, "bsc");
  const first = result.schemes[0];
  const pending = { ids: result.schemes.map(s => s.id), fields: [] };
  const selected = await router(first.source.title, first.id, { ...context, pending, choice: true });
  assert.equal(selected.scheme.id, first.id);
  assert.equal(selected.evidence.summary, records.find(r => r.id === first.id).summary);
  result.schemes.length = 0;
  assert.equal((await router(question, undefined, context)).schemes.length, pending.ids.length);
});
