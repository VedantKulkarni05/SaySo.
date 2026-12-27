import { listSchemes } from "@/features/schemes";
import { sitemapEntries } from "@/lib/seo";

export default function sitemap() {
  return sitemapEntries(listSchemes());
}
