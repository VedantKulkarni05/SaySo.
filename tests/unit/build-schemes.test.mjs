import assert from "node:assert/strict";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { buildSchemes } from "../../scripts/build-schemes.mjs";

async function temporaryProject(t) {
  const root = await mkdtemp(path.join(os.tmpdir(), "sayso-schemes-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const source = path.join(root, "data", "schemes");
  await mkdir(source, { recursive: true });
  return { root, source };
}

function fixture(id) {
  return {
    id, status: "verified", verifiedOn: "2025-01-02",
    source: { title: "Example", retrievedOn: "2025-01-01",
      url: "https://mahadbt2.maharashtra.gov.in/school-student" },
    department: "Example", summary: "Example", application: "Apply at school",
    benefits: ["Example"], eligibility: ["Student"], documents: ["Example"],
  };
}

test("combines records in filename order and ignores non-JSON files", async (t) => {
  const { root, source } = await temporaryProject(t);
  await writeFile(path.join(source, "scheme-002.json"), JSON.stringify(fixture("scheme-002")));
  await writeFile(path.join(source, "scheme-001.json"), JSON.stringify(fixture("scheme-001")));
  await writeFile(path.join(source, ".gitkeep"), "");
  const result = await buildSchemes({ root });
  assert.equal(result.count, 2);
  assert.deepEqual(JSON.parse(await readFile(result.outputFile, "utf8")), [
    fixture("scheme-001"),
    fixture("scheme-002"),
  ]);
});

test("supports an empty dataset before collection begins", async (t) => {
  const { root } = await temporaryProject(t);
  const result = await buildSchemes({ root });
  assert.equal(result.count, 0);
  assert.deepEqual(JSON.parse(await readFile(result.outputFile, "utf8")), []);
});

test("rejects malformed JSON and non-object records", async (t) => {
  const { root, source } = await temporaryProject(t);
  const file = path.join(source, "scheme-001.json");

  await writeFile(file, "{ invalid json");
  await assert.rejects(buildSchemes({ root }), /Cannot read scheme scheme-001.json/);

  await writeFile(file, "[]");
  await assert.rejects(buildSchemes({ root }), /must contain a JSON object/);
});

test("rejects drafts, missing evidence, invalid dates and mismatched filenames", async t => {
  const { root, source } = await temporaryProject(t);
  const file = path.join(source, "sample.json");
  for (const patch of [
    {status: "draft"}, {documents: undefined}, {verifiedOn: "2024-12-31"},
    {verifiedOn: "2999-01-01"}, {id: "wrong"}, {summary: " "},
    {source: {...fixture("sample").source, url: "https://example.org"}},
  ]) {
    await writeFile(file, JSON.stringify({...fixture("sample"), ...patch}));
    await assert.rejects(buildSchemes({ root }), /Invalid scheme|filename must match/);
  }
});

test("release exclusions apply even to records marked verified", async t => {
  const { root, source } = await temporaryProject(t);
  const id = "others-31f7766e29954bb6";
  await writeFile(path.join(source, id + ".json"), JSON.stringify(fixture(id)));
  await assert.rejects(buildSchemes({ root }), /Scheme excluded from release/);
});

test("temporary holds also block verified files", async t => {
  const { root, source } = await temporaryProject(t);
  for (const id of ["college-4ed6272fc7d37762", "others-c0a1ca50e826c62e"]) {
    const file = path.join(source, id + ".json");
    await writeFile(file, JSON.stringify(fixture(id)));
    await assert.rejects(buildSchemes({ root }), /Scheme excluded from release/);
    await rm(file);
  }
});
