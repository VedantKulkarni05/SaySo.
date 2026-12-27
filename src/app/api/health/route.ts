import { providerHealth } from "../../../lib/server/provider-health.mjs";

export function GET() {
  return Response.json(providerHealth(), {
    headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" },
  });
}
