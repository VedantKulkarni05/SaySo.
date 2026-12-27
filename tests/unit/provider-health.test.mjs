import { GET } from "../../src/app/api/health/route.ts";
import assert from "node:assert/strict";
import { test } from "node:test";
import { createHealthMonitor, providerHealth, trackCall } from "../../src/lib/server/provider-health.mjs";
import { interpret } from "../../src/lib/server/ask/gemini.ts";
import { issueSpeech, voiceHandler } from "../../src/lib/server/voice.ts";

test("independent observations age out, degrade and recover", () => {
  let time = 0;
  const { observe, status } = createHealthMonitor(() => time);
  assert.equal(status("gemini", true), "unknown");
  observe("gemini", "success");
  assert.equal(status("gemini", true), "available");
  observe("gemini", "timeout");
  assert.equal(status("gemini", true), "degraded");
  observe("gemini", "failure");
  observe("gemini", "timeout");
  assert.equal(status("gemini", true), "unavailable");
  assert.equal(status("gemini", false), "disabled");
  assert.equal(status("tts", true), "unknown");
  for (let i = 0; i < 3; i++) observe("gemini", "success");
  assert.equal(status("gemini", true), "available");
  time += 900000;
  assert.equal(status("gemini", true), "unknown");
});

test("only real calls affect health and reading it spends no quota", async t => {
  process.env.GEMINI_API_KEY = process.env.SARVAM_API_KEY = "test-key";
  const signal = new AbortController().signal;
  const fetch = t.mock.method(globalThis, "fetch", async () => new Response("private", { status: 503 }));
  trackCall("stt", AbortSignal.abort(), signal)(false);
  assert.deepEqual(providerHealth(), { gemini: "unknown", sarvam: { playback: "unknown", transcription: "unknown" } });
  assert.equal(fetch.mock.callCount(), 0);
  await interpret("fixture", signal);
  const play = voiceHandler("tts");
  const ticket = issueSpeech("public response", "en");
  await play(new Request("http://localhost/api/tts", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(ticket) }));
  assert.deepEqual(providerHealth(), { gemini: "degraded", sarvam: { playback: "degraded", transcription: "unknown" } });
  assert.equal(fetch.mock.callCount(), 2);
  const finish = trackCall("stt", signal, signal);
  finish(true);
  finish(false);
  assert.equal(providerHealth().sarvam.transcription, "available");
});

test("health route is passive, non-cacheable and exposes only coarse status", async t => {
  delete process.env.GEMINI_API_KEY;
  delete process.env.SARVAM_API_KEY;
  const mock = t.mock.method(globalThis, "fetch", () => assert.fail("probe"));
  const response = GET();
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.deepEqual(await response.json(), {
    gemini: "disabled", sarvam: { transcription: "disabled", playback: "disabled" },
  });
  assert.equal(mock.mock.callCount(), 0);
});
