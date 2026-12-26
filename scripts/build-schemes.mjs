import { mkdir, readFile, readdir, rename, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { verifiedScheme } from "../src/features/schemes/schema.mjs";

const projectRoot = fileURLToPath(new URL("../", import.meta.url));

export async function buildSchemes({ root = projectRoot } = {}) {
  const sourceDir = path.join(root, "data", "schemes");
  const outputDir = path.join(root, "data", "generated");
  const outputFile = path.join(outputDir, "schemes.json");

  const entries = await readdir(sourceDir, { withFileTypes: true });
  const files = entries
    .filter((entry) => entry.isFile() && entry.name.endsWith(".json"))
    .map((entry) => entry.name)
    .sort();

  const schemes = [];

  for (const file of files) {
    let record;

    try {
      record = JSON.parse(await readFile(path.join(sourceDir, file), "utf8"));
    } catch (error) {
      throw new Error(`Cannot read scheme ${file}: ${error.message}`, {
        cause: error,
      });
    }

    if (record === null || Array.isArray(record) || typeof record !== "object") {
      throw new Error(`Scheme ${file} must contain a JSON object.`);
    }

    const parsed = verifiedScheme.safeParse(record);
    if (!parsed.success) {
      throw new Error(`Invalid scheme ${file}: ${parsed.error.message}`);
    }
    if (file !== `${parsed.data.id}.json`) {
      throw new Error(`Scheme filename must match its ID: ${file}`);
    }
    schemes.push(parsed.data);
  }

  await mkdir(outputDir, { recursive: true });
  const temporaryFile = path.join(outputDir, `.schemes-${process.pid}.tmp`);

  try {
    await writeFile(temporaryFile, `${JSON.stringify(schemes, null, 2)}\n`);
    await rename(temporaryFile, outputFile);
  } finally {
    await rm(temporaryFile, { force: true });
  }

  return { count: schemes.length, outputFile };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const { count } = await buildSchemes();
    console.log(`Generated data/generated/schemes.json (${count} scheme records).`);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
