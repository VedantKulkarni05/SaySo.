import { listSchemes } from "@/features/schemes";
import { sourceUrls } from "@/features/schemes/schema.mjs";
import { createRetriever } from "./retrieval";

const farmerUrl = sourceUrls.find(url => new URL(url).pathname === "/farmer");
if (!farmerUrl) throw new Error("Missing official farmer category URL");

export const retrieveSchemes = createRetriever(listSchemes(), farmerUrl);
