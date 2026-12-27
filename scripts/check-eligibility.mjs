import { createHash } from "node:crypto";
import review from "../data/eligibility-review.json" with { type: "json" };
import captureReview from "../data/evidence-review.json" with { type: "json" };
import { mkdir, readFile, readdir, rename, writeFile } from "node:fs/promises";
import { isDeepStrictEqual } from "node:util";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { verifiedScheme } from "../src/features/schemes/schema.mjs";
import { eligibilityDraft } from "../src/features/eligibility/schema.mjs";

const root = new URL("../data/", import.meta.url);

export function validateDraft(input, raw, filename) {
  const draft = eligibilityDraft.parse(input);
  const scheme = verifiedScheme.parse(JSON.parse(raw));
  if (filename !== scheme.id + ".json" || draft.schemeId !== scheme.id ||
      !isDeepStrictEqual(scheme.source, draft.source)) {
    throw new Error("Scheme identity or source mismatch");
  }
  if (createHash("sha256").update(raw).digest("hex") !== draft.sourceSha256) {
    throw new Error("Source changed. Review the rules again.");
  }
  const lines = section => [scheme[section]].flat().filter(Boolean)
    .flatMap(value => value.split(/\r?\n/)).filter(line => line.trim());
  for (const { section, evidence } of draft.criteria) {
    if (!lines(section).includes(evidence)) throw new Error("Evidence missing from " + section);
  }
  for (const section of ["eligibility", "renewal"]) {
    for (const line of lines(section)) {
      if (!draft.criteria.some(item => item.section === section && item.evidence === line)) {
        throw new Error("Unreviewed source line in " + section);
      }
    }
  }
  return draft;
}

export async function checkDrafts({ reviewedOnly = false } = {}) {
  const files = reviewedOnly
    ? Object.keys(review.pilots).map(id => id + ".json")
    : (await readdir(new URL("eligibility/", root))).filter(file => file.endsWith(".json"));
  if (!files.length) throw new Error("Missing eligibility drafts");
  return Promise.all(files.map(async file => {
    try {
      const draft = JSON.parse(await readFile(new URL("eligibility/" + file, root), "utf8"));
      const source = await readFile(new URL("schemes/" + file, root));
      return validateDraft(draft, source, file);
    } catch (error) {
      throw new Error(file + ": " + error.message, { cause: error });
    }
  }));
}

// Capture claims are optional metadata. A changed release cannot inherit
// an older capture review even if its eligibility interpretation is unchanged.
export function captureFields(draft, manifest = captureReview) {
  const entry = manifest.version === 1 && manifest.pilots?.[draft.schemeId];
  const allowed = ["summary", "eligibility", "benefits", "documents", "application", "renewal", "deadline"];
  if (!entry || entry.sourceSha256 !== draft.sourceSha256 ||
      !Array.isArray(entry.captureSha256) || !entry.captureSha256.length ||
      !entry.captureSha256.every(sha => /^[a-f0-9]{64}$/.test(sha)) ||
      !Array.isArray(entry.fields) || !Array.isArray(entry.unmatchedFields)) return [];
  return allowed.filter(field => entry.fields.includes(field) && !entry.unmatchedFields.includes(field));
}

// Validation checks the source snapshot. Review also pins the interpretation.
export function reviewedPilots(drafts) {
  return Object.entries(review.pilots).map(([id, expected]) => {
    const draft = drafts.find(item => item.schemeId === id);
    if (!draft || createHash("sha256").update(JSON.stringify(draft)).digest("hex") !== expected) {
      throw new Error(`Missing or changed rules for ${id}. Review before building the pilot.`);
    }
    const { schemeId, source, criteria } = draft;
    return { schemeId, source, criteria, captureFields: captureFields(draft) };
  });
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const build = process.argv.includes("--build");
  const drafts = await checkDrafts({ reviewedOnly: build });
  if (build) {
    const pilots = reviewedPilots(drafts);
    await mkdir(new URL("generated/", root), { recursive: true });
    const temp = new URL(`generated/.eligibility-${process.pid}.tmp`, root);
    await writeFile(temp, JSON.stringify(pilots, null, 2) + "\n");
    await rename(temp, new URL("generated/eligibility.json", root));
    console.log(`Prepared ${pilots.length} reviewed pilots.`);
    for (const pilot of pilots) {
      const unconfirmed = pilot.criteria.filter(c => !pilot.captureFields.includes(c.section));
      if (unconfirmed.length) console.warn(`Capture evidence needs review for ${pilot.schemeId}.`);
    }
  } else {
    reviewedPilots(drafts);
    for (const draft of drafts) {
      const checks = draft.criteria.flatMap(c => c.checks ?? []);
      console.log(draft.source.title, {
        proposed: checks.length,
        manual: draft.criteria.filter(c => c.manual).length,
        blocked: draft.criteria.filter(c => c.blocked).length,
      });
    }
  }
}
