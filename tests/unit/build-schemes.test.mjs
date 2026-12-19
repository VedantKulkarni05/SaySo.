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

test("combines records in filename order and ignores non-JSON files", async (t) => {
  const { root, source } = await temporaryProject(t);
  await writeFile(path.join(source, "scheme-002.json"), '{"id":"two"}');
  await writeFile(path.join(source, "scheme-001.json"), '{"id":"one"}');
  await writeFile(path.join(source, ".gitkeep"), "");
  const result = await buildSchemes({ root });
  assert.equal(result.count, 2);
  assert.deepEqual(JSON.parse(await readFile(result.outputFile, "utf8")), [
    { id: "one" },
    { id: "two" },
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
