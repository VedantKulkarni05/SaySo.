import { interpret } from "./gemini";
import { listSchemes } from "@/features/schemes";
import { sourceUrls } from "@/features/schemes/schema.mjs";
import { createRouter } from "./retrieval";

const farmerUrl = sourceUrls.find(url => new URL(url).pathname === "/farmer");
if (!farmerUrl) throw new Error("Missing official farmer category URL");

export const retrieveSchemes = createRouter(listSchemes(), farmerUrl, interpret);
