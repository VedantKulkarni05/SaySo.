import assert from "node:assert/strict";
import { test } from "node:test";
import { afterResult, resolveReply } from "../../src/features/ask/conversation.ts";
import { messages } from "../../src/features/ask/messages.ts";
import { hasEligibilityGuide } from "../../src/features/eligibility/engine.ts";
import { listSchemes } from "../../src/features/schemes/index.ts";
import { createRouter } from "../../src/lib/server/ask/retrieval.ts";
import { createAskHandler } from "../../src/lib/server/ask/handler.ts";

const records = listSchemes();
const eklavya = records.find(record => record.source.title === "Eklavya Scholarship");
const router = createRouter(records, "https://mahadbt2.maharashtra.gov.in/farmer", async () => null);
const handler = createAskHandler(router, async () => null, hasEligibilityGuide);

async function send(state, text, locale = "en") {
  const { kind, ...payload } = resolveReply(state, text);
  assert.equal(kind, "request");
  const response = await handler(new Request("http://localhost/api/ask", {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...payload, locale }),
  }));
  assert.equal(response.status, 200);
  const result = await response.json();
  return { state: afterResult(state, result, hasEligibilityGuide), result };
}

const discovery = "I'm a postgraduate student. Are there any scholarships for me?";
test("postgraduate discovery → Commerce → short confirmation opens only the reviewed guide", async () => {
  const { state, result } = await send({}, discovery);
  assert.equal(state.prompt.kind, "stream");
  assert.equal(afterResult({}, result, () => false).prompt, undefined);
  assert.equal(resolveReply(state, "Yes").note, "retry");
  const reply = resolveReply(state, "Commerce.");
  assert.equal(reply.kind, "local");
  assert.equal(reply.state.prompt.kind, "offer");
  assert.equal(reply.state.selection.id, eklavya.id);
  assert.deepEqual(resolveReply(reply.state, "Yes, please!"), { kind: "guide", id: eklavya.id });
  const reset = {};
  for (const text of ["yes", "Commerce", "the second one"]) {
    assert.deepEqual(resolveReply(reset, text), {
      kind: "request", question: text, schemeId: undefined, choice: false, pending: undefined,
    });
  }
  const other = resolveReply(state, "Engineering");
  assert.equal(other.note, "other");
  assert.equal(other.state.prompt, undefined);
  const choice = state.choices.schemes[1];
  assert.deepEqual(resolveReply(state, choice.source.title, choice.id), resolveReply(state, "second"));
});

test("all localized prompts and labels resolve without another API call", async () => {
  for (const locale of ["en", "mr", "hi"]) {
    const copy = messages(locale);
    const { state } = await send({}, copy.examples[0], locale);
    assert.equal(state.prompt.kind, "stream");
    assert.equal(resolveReply(state, copy.otherStream).note, "other");
    for (const [stream, label] of Object.entries(copy.streams)) {
      const offer = resolveReply(state, label);
      assert.equal(offer.state.prompt.stream, stream);
      assert.equal(resolveReply(offer.state, copy.yesGuide).kind, "guide");
      const declined = resolveReply(offer.state, copy.noGuide);
      assert.equal(declined.note, "declined");
      assert.equal(declined.state.prompt, undefined);
      assert.notEqual(resolveReply(declined.state, "yes").kind, "guide");
    }
  }
});

test("a graduation stream stated up front skips the question, current studies do not imply a degree", async () => {
  const { state } = await send({}, "I'm a postgraduate student. I graduated in Commerce. Any scholarships?");
  assert.equal(state.prompt.stream, "commerce");
  const { state: different } = await send({}, "I study BSc. What help can I get?");
  assert.equal(different.prompt, undefined);
});

test("an evidence detour keeps the offer and a new topic replaces it", async () => {
  const start = await send({}, "I'm a postgraduate student");
  const { state } = resolveReply(start.state, "B.Com");
  const request = resolveReply(state, "Show me the benefits first");
  assert.equal(request.pending, undefined);
  assert.ok(!JSON.stringify(request).includes("commerce"));
  const info = await send(state, request.question);
  assert.deepEqual(info.result.evidence, { benefits: eklavya.benefits });
  assert.equal(resolveReply(info.state, "yes").kind, "guide");
  const switched = await send(info.state, "Yes, but what about Open Merit instead?");
  assert.equal(switched.state.selection.title, "Open Merit Scholarships in Junior College");
  assert.equal(switched.state.prompt, undefined);
  assert.notEqual(resolveReply(switched.state, "yes").kind, "guide");
});

test("ordinal replies survive an unrelated turn and keep the requested field", async () => {
  const { state } = await send({}, discovery);
  const side = await send(state, "Who won the IPL?");
  assert.equal(side.result.reason, "offTopic");
  const chosen = state.choices.schemes[1];
  const { state: pending } = await send(side.state, "What documents do I need?");
  assert.deepEqual(pending.choices.pendingFields, ["documents"]);
  assert.equal(pending.choices.schemes[1].id, chosen.id);
  for (const ordinal of ["the second one", "2", "दुसरी", "दूसरा"]) {
    const selected = await send(pending, ordinal);
    assert.equal(selected.result.scheme.id, chosen.id);
    assert.deepEqual(selected.result.evidence.documents, records.find(r => r.id === chosen.id).documents);
    assert.equal(selected.state.prompt, undefined);
  }
  assert.equal(resolveReply(state, "fourth").note, "retry");
  assert.equal(resolveReply(state, "that one").note, "retry");
});

test("private replies accept explicit choices only in all supported locales", async () => {
  const { privateReply } = await import("../../src/features/ask/private-reply.ts");
  for (const locale of ["en", "mr", "hi"]) {
    for (const [answer, label] of Object.entries(messages(locale).options)) {
      assert.equal(privateReply(label + "."), answer);
    }
  }
  for (const text of ["75000", "Yes, but what about my job?", "No?", "Open Merit", ""]) {
    assert.equal(privateReply(text), undefined);
  }
});

test("the Eklavya invitation leads to an income comparison and keeps the marks rule unresolved", async () => {
  const { startGuide, guideStep, advanceGuide } = await import("../../src/features/eligibility/engine.ts");
  const { state } = await send({}, discovery);
  const offer = resolveReply(state, "Commerce");
  const accepted = resolveReply(offer.state, "Yes");
  let session = startGuide(accepted.id);
  assert.match(guideStep(session).question.prompt, /at most ₹75,000/);
  for (const answer of ["yes", "yes", "no", "yes"]) session = advanceGuide(session, answer);
  const { question, guide } = guideStep(session);
  assert.equal(question, undefined);
  assert.equal(guide.status, "official-verification-required");
  assert.ok(guide.blocked.length);
  assert.equal(guide.source.retrievedOn, "2026-12-24");
  assert.equal(advanceGuide(session, "yes"), session);
});

test("natural Marathi and Hindi discovery and typed stream replies stay grounded", async () => {
  const examples = [
    ["mr", "मी पदव्युत्तर शिक्षण घेत आहे. माझ्यासाठी कोणती शिष्यवृत्ती आहे?", "मी वाणिज्य शाखेतून पदवी घेतली आहे.", "ho"],
    ["hi", "मैं स्नातकोत्तर की पढ़ाई कर रहा हूँ। क्या कोई छात्रवृत्ति मिल सकती है?", "मैंने वाणिज्य में स्नातक किया है।", "haan"],
  ];
  for (const [locale, question, stream, yes] of examples) {
    const { state } = await send({}, question, locale);
    assert.equal(state.prompt?.kind, "stream", question);
    const offer = resolveReply(state, stream);
    assert.equal(offer.state?.prompt?.stream, "commerce", stream);
    assert.deepEqual(resolveReply(offer.state, yes), { kind: "guide", id: eklavya.id });
    assert.notEqual(resolveReply(offer.state, yes + " but what about Open Merit?").kind, "guide");
    assert.equal(resolveReply(state, "दुसरी योजना").schemeId, state.choices.schemes[1].id);
    assert.equal(resolveReply(state, "२").schemeId, state.choices.schemes[1].id);
  }
  for (const [locale, question] of [
    ["mr", "मी पदव्युत्तर विद्यार्थी आहे. मी वाणिज्य शाखेतून पदवी घेतली आहे. शिष्यवृत्ती मिळेल का?"],
    ["hi", "मैं स्नातकोत्तर छात्र हूँ। मैंने वाणिज्य में स्नातक किया है। क्या कोई छात्रवृत्ति है?"],
  ]) {
    const { state } = await send({}, question, locale);
    assert.equal(state.prompt?.stream, "commerce", question);
  }
  for (const [locale, question] of [
    ["mr", "मी बीएससीचा विद्यार्थी आहे. शिष्यवृत्ती मिळेल का?"],
    ["hi", "मैं बीएससी में पढ़ रहा हूँ। कौन सी छात्रवृत्ति मिलेगी?"],
  ]) {
    const { result, state } = await send({}, question, locale);
    assert.equal(result.study, "bsc", question);
    assert.equal(state.prompt, undefined);
  }
});

test("private transliterated replies do not accept values or mixed consent", async () => {
  const { privateReply } = await import("../../src/features/ask/private-reply.ts");
  for (const [text, answer] of [["haan", "yes"], ["ho", "yes"], ["nahi", "no"], ["mahit nahi", "unsure"], ["pata nahi", "unsure"]]) {
    assert.equal(privateReply(text), answer);
  }
  for (const text of ["७५०००", "haan but no", "हो पण", "नहीं, लेकिन", "हाँ?", "75000 yes"]) {
    assert.equal(privateReply(text), undefined);
  }
});

test("localized study aliases do not consume unknown conditions or off-topic requests", async () => {
  for (const [locale, question] of [
    ["mr", "मी पदव्युत्तर विद्यार्थी आहे. परदेशात शिक्षण घेत आहे. शिष्यवृत्ती मिळेल का?"],
    ["hi", "मैं स्नातकोत्तर छात्र हूँ। विदेश में पढ़ रहा हूँ। क्या कोई छात्रवृत्ति है?"],
    ["mr", "मी पदव्युत्तर विद्यार्थी आहे. शिष्यवृत्तीवर कविता लिहा"],
    ["hi", "मैं स्नातकोत्तर छात्र हूँ। छात्रवृत्ति पर गाना लिखो"],
  ]) {
    const { result, state } = await send({}, question, locale);
    assert.equal(result.study, undefined, question);
    assert.equal(state.prompt, undefined);
  }
});

test("Ask opens both new guides from a direct eligibility question without Gemini", async () => {
  for (const id of ["college-4812f979cca7fcb8", "college-e94e1c05b07e8ca8"]) {
    const record = records.find(item => item.id === id);
    const { result, state } = await send({}, "Who can apply for " + record.source.title + "?");
    assert.equal(result.kind, "answer", record.source.title);
    assert.equal(result.guide, true);
    assert.equal(state.selection.id, id);
    assert.deepEqual(result.evidence.eligibility, record.eligibility);
  }
});
