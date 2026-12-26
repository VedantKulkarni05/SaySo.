import { answerSpeech } from "@/lib/server/ask/speech";
import { hasEligibilityGuide } from "@/features/eligibility/engine";
import { retrieveSchemes } from "@/lib/server/ask";
import { explain } from "@/lib/server/ask/gemini";
import { createAskHandler } from "@/lib/server/ask/handler";

export const POST = createAskHandler(retrieveSchemes, explain, hasEligibilityGuide, answerSpeech);
