import { createHash } from "node:crypto";
import records from "../../../../data/generated/schemes.json" with { type: "json" };
import { createExplanationCache } from "@/lib/server/ask/explanation-cache";
import { answerSpeech } from "@/lib/server/ask/speech";
import { hasEligibilityGuide } from "@/features/eligibility/engine";
import { retrieveSchemes } from "@/lib/server/ask";
import { explain } from "@/lib/server/ask/gemini";
import { createAskHandler } from "@/lib/server/ask/handler";

const datasetVersion = createHash("sha256").update(JSON.stringify(records)).digest("hex");
const explainCached = createExplanationCache(explain, {
  version: () => datasetVersion + ":" + (process.env.GEMINI_MODEL || "gemini-3.1-flash-lite") + ":quote-v1",
  enabled: () => Boolean(process.env.GEMINI_API_KEY?.trim()),
});

export const POST = createAskHandler(retrieveSchemes, explainCached, hasEligibilityGuide, answerSpeech);
