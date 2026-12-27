// Run against a fresh local Next build. Never send fixture questions to live providers.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { createInterface } from "node:readline";

const next = createRequire(import.meta.url).resolve("next/dist/bin/next");
const env = { ...process.env, NODE_ENV: "production", GEMINI_API_KEY: "", SARVAM_API_KEY: "" };
const build = spawn(process.execPath, [next, "build"], { env, stdio: "inherit" });
const [code] = await once(build, "exit");
assert.equal(code, 0, "Production build failed. Skipping server checks.");
assert.ok(readFileSync(".next/BUILD_ID", "utf8").trim());

const schemes = JSON.parse(readFileSync("data/generated/schemes.json", "utf8"));
const guides = JSON.parse(readFileSync("data/generated/eligibility.json", "utf8"));
assert.equal(schemes.length, 126);
assert.equal(guides.length, 5);
const eklavya = schemes.find(s => s.source.title === "Eklavya Scholarship");
const server = spawn(process.execPath, [next, "start", "-H", "127.0.0.1", "-p", "0"],
  { env, stdio: ["ignore", "pipe", "inherit"] });
const stop = () => server.kill();
const startup = setTimeout(stop, 30000);
process.once("exit", stop);
try {
  const lines = createInterface({ input: server.stdout });
  let origin;
  for await (const line of lines) {
    const url = line.match(/http:\/\/127\.0\.0\.1:\d+/);
    if (url) { origin = url[0]; break; }
  }
  assert.ok(origin, "Next did not start on loopback");
  clearTimeout(startup);
  await checkRoutes(origin);
  console.log("Production smoke checks passed.");
} finally {
  clearTimeout(startup);
  process.off("exit", stop);
  stop();
}

async function checkRoutes(origin) {
  async function get(path, expected) {
    const res = await fetch(origin + path, { redirect: "error", signal: AbortSignal.timeout(15000) });
    assert.equal(res.status, 200, path);
    const html = await res.text();
    assert.ok(html.includes(expected), path + " missing " + expected);
    return html;
  }

  const home = await get("/", "Government schemes");
  assert.ok(home.includes('href="/ask"'));
  const health = await fetch(origin + "/api/health");
  assert.match(health.headers.get("cache-control") ?? "", /no-store/);
  assert.deepEqual(await health.json(), { gemini: "disabled", sarvam: { transcription: "disabled", playback: "disabled" } });
  const robots = await get("/robots.txt", "Disallow: /api/");
  const sitemap = await get("/sitemap.xml", "<urlset");
  const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => match[1]);
  if (robots.includes("Sitemap:")) {
    const domain = new URL(robots.match(/Sitemap: (\S+)/)[1]).origin;
    const paths = ["/", "/schemes", "/eligibility", "/ask", ...schemes.map(s => "/schemes/" + s.id)];
    assert.deepEqual(urls.sort(), paths.map(path => domain + path).sort());
  } else {
    assert.equal(urls.length, 0);
    assert.match(home, /name="robots" content="noindex/);
  }
  await get("/schemes", 'aria-label="Next page"');
  await get("/schemes?page=2", 'aria-label="Previous page"');
  await get("/schemes?category=farmer", "https://mahadbt2.maharashtra.gov.in/farmer");
  await get("/schemes?q=Eklavya", "/schemes/" + eklavya.id);
  await get("/schemes/" + eklavya.id, 'href="' + eklavya.source.url + '"');
  const missing = await fetch(origin + "/schemes/invalid-id", { signal: AbortSignal.timeout(15000) });
  const body = await missing.text();
  // Streamed Next responses can carry a not-found boundary with HTTP 200.
  assert.ok(missing.status === 404 || (missing.status === 200 && body.includes("NEXT_HTTP_ERROR_FALLBACK;404") &&
    body.includes("noindex")), "Unknown ID must render the not-found page");
  const chooser = await get("/eligibility", "college scholarships");
  for (const { schemeId } of guides) {
    assert.ok(chooser.includes("/eligibility?scheme=" + schemeId));
    await get("/eligibility?scheme=" + schemeId, "Start over");
    for (const [lang, restart] of [["mr", "पुन्हा सुरू करा"], ["hi", "फिर से शुरू करें"]]) {
      const localized = await get("/eligibility?scheme=" + schemeId + "&lang=" + lang, restart);
      assert.ok(localized.includes(`lang="${lang}"`));
      assert.ok(localized.includes('href="/eligibility?lang=' + lang + '"'));
      assert.match(localized, /name="robots" content="noindex/);
    }
  }
  console.log("Directory, details, source, eligibility and indexing checks passed.");

  await get("/ask", "What can I help you with?");
  async function post(path, data, status) {
    const res = await fetch(origin + "/api/" + path, {
      method: "POST", headers: { "Content-Type": "application/json", Origin: origin },
      body: JSON.stringify(data), signal: AbortSignal.timeout(10000), redirect: "error",
    });
    assert.equal(res.status, status, path);
    assert.match(res.headers.get("cache-control") ?? "", /no-store/);
    assert.equal(res.headers.get("x-content-type-options"), "nosniff");
    return res.json();
  }
  const answer = await post("ask", { question: "What documents do I need for Eklavya Scholarship?" }, 200);
  assert.equal(answer.scheme.id, eklavya.id);
  assert.deepEqual(answer.evidence.documents, eklavya.documents);
  assert.equal(answer.localOnly, true);
  const followup = await post("ask", { question: "Financial aid details", schemeId: answer.scheme.id }, 200);
  assert.deepEqual(followup.evidence.benefits, eklavya.benefits);
  assert.equal((await post("ask", { question: "Who won the IPL?" }, 200)).reason, "offTopic");
  assert.equal((await post("ask", { question: "test@example.com" }, 400)).code, "sensitive");
  for (const path of ["tts", "stt"]) assert.equal((await post(path, {}, 503)).code, "disabled");
  console.log("Ask fallback, follow-up, privacy, headers and disabled voice checks passed.");
}
