import { test } from "node:test";
import assert from "node:assert/strict";
import { encodeWav, record } from "../../src/features/voice/recording.ts";
import { issueSpeech, voiceHandler } from "../../src/lib/server/voice.ts";

const wav = encodeWav(new Float32Array(16000));
const stt = (language = "en", bytes = wav) => new Request("http://localhost/api/stt", {
  method: "POST", body: bytes, headers: { "Content-Type": "audio/wav", "x-sayso-locale": language },
});
const tts = value => new Request("http://localhost/api/tts", {
  method: "POST", body: JSON.stringify(value), headers: { "Content-Type": "application/json" },
});

test("no key means no voice charges or signed playback", async t => {
  delete process.env.SARVAM_API_KEY;
  t.mock.method(globalThis, "fetch", () => assert.fail("provider called"));
  assert.equal(issueSpeech("Example", "en"), undefined);
  assert.equal((await voiceHandler("stt")(stt())).status, 503);
});

test("recording stops on cancellation, including late microphone permission", async () => {
  const controller = new AbortController();
  const track = { readyState: "live", stop() { this.readyState = "ended"; } };
  const stream = async () => ({ getTracks: () => [track] });
  const original = globalThis.MediaRecorder;
  globalThis.MediaRecorder = class {
    start() { this.state = "recording"; }
    stop() { this.state = "inactive"; this.onstop(); }
  };
  try {
    await assert.rejects(record(controller.signal, () => controller.abort(), stream), { name: "AbortError" });
    assert.equal(track.readyState, "ended");
    track.readyState = "live";
    await assert.rejects(record(controller.signal, () => assert.fail(), stream), { name: "AbortError" });
    assert.equal(track.readyState, "ended");
    await assert.rejects(record(new AbortController().signal, () => assert.fail(),
      async () => { throw new DOMException("Denied", "NotAllowedError"); }), { name: "NotAllowedError" });
  } finally {
    globalThis.MediaRecorder = original;
  }
});

test("STT rejects bad headers, excessive duration and unsupported languages before billing", async t => {
  process.env.SARVAM_API_KEY = "fixture";
  const mock = t.mock.method(globalThis, "fetch", async () => Response.json({ transcript: "hello" }));
  const handle = voiceHandler("stt");
  assert.equal(encodeWav(new Float32Array(16000 * 23)).byteLength, 640044);
  for (const request of [stt("fr"), stt("hi", new ArrayBuffer(9000)), stt("en", new ArrayBuffer(640046)),
    stt("hi", encodeWav(new Float32Array(200)))]) {
    assert.equal((await handle(request)).status, 400);
  }
  assert.equal(mock.mock.calls.length, 0);
});

test("STT and TTS send correct locale, no-store headers and server credentials", async t => {
  process.env.SARVAM_API_KEY = "fixture";
  const mock = t.mock.method(globalThis, "fetch", async (_, init) => init.body instanceof FormData
    ? Response.json({ transcript: "  question  " }) : Response.json({ audios: ["SUQzBA=="] }));
  const listen = voiceHandler("stt");
  const play = voiceHandler("tts");
  for (const locale of ["en", "mr", "hi"]) {
    const response = await listen(stt(locale));
    assert.deepEqual(await response.json(), { transcript: "question" });
    assert.match(response.headers.get("cache-control"), /no-store/);
    const form = mock.mock.calls.at(-1).arguments[1].body;
    assert.equal(form.get("language_code"), locale + "-IN");
    assert.equal(form.get("file").size, wav.byteLength);
    assert.equal(form.get("mode"), "transcribe");
    const ticket = issueSpeech("Example", locale);
    assert.ok(!JSON.stringify(ticket).includes("fixture"));
    const audio = await play(tts(ticket));
    assert.equal(audio.headers.get("content-type"), "audio/mpeg");
    assert.equal((await audio.arrayBuffer()).byteLength, 4);
    const init = mock.mock.calls.at(-1).arguments[1];
    assert.equal(JSON.parse(init.body).language_code, locale + "-IN");
    assert.equal(init.headers["api-subscription-key"], "fixture");
  }
});

test("playback rejects modified, long and expired text, then caps provider calls", async t => {
  process.env.SARVAM_API_KEY = "fixture";
  const mock = t.mock.method(globalThis, "fetch", async () => Response.json({ audios: ["SUQzBA=="] }));
  const play = voiceHandler("tts");
  const ticket = issueSpeech("Verified text", "mr");
  assert.equal(issueSpeech("a".repeat(651), "mr"), undefined);
  assert.equal((await play(tts({ ...ticket, text: "different" }))).status, 403);
  assert.equal((await play(tts({ ...ticket, locale: "hi" }))).status, 403);
  const clock = t.mock.method(Date, "now", () => ticket.expires + 1);
  assert.equal((await play(tts(ticket))).status, 410);
  clock.mock.restore();
  assert.equal(mock.mock.calls.length, 0);
  for (let i = 0; i < 6; i++) assert.equal((await play(tts(ticket))).status, 200);
  assert.equal((await play(tts(ticket))).status, 429);
  assert.equal(mock.mock.calls.length, 6);
});

test("silent responses, quota and network errors return safe codes", async t => {
  process.env.SARVAM_API_KEY = "fixture";
  let respond;
  t.mock.method(globalThis, "fetch", () => respond());
  const listen = voiceHandler("stt");
  respond = () => Response.json({ transcript: " " });
  assert.equal((await listen(stt())).status, 422);
  respond = () => new Response("private provider message", { status: 429 });
  assert.deepEqual(await (await listen(stt())).json(), { code: "limit" });
  respond = () => { throw new Error("fixture secret"); };
  assert.deepEqual(await (await listen(stt())).json(), { code: "failed" });
});
