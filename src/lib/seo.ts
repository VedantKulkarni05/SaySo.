import type { Metadata, MetadataRoute } from "next";
import type { Scheme } from "@/features/schemes";

export function publicOrigin(value: string | undefined, environment?: string) {
  if (!value?.trim() || environment === "preview" || environment === "development") return;
  const url = new URL(value.trim());
  if (url.protocol !== "https:" || url.pathname !== "/" || url.search || url.hash || url.username || url.password) {
    throw new Error("SITE_URL must be the HTTPS origin of the public site.");
  }
  return url.origin;
}

export const siteOrigin = publicOrigin(process.env.SITE_URL, process.env.VERCEL_ENV);

export function pageMetadata(path: string, title: string, description: string, index = true,
  origin = siteOrigin): Metadata {
  const url = origin && new URL(path, origin).href;
  return {
    title, description,
    robots: { index: Boolean(url && index), follow: true },
    alternates: url ? { canonical: url } : undefined,
    openGraph: { type: "website", siteName: "SaySo", title, description, url },
    twitter: { card: "summary", title, description },
  };
}

export function schemeMetadata(scheme: Scheme, origin = siteOrigin) {
  const name = scheme.source.title;
  const shortName = name.length <= 110 ? name : name.slice(0, 110).replace(/\s+\S*$/, "") + "…";
  return pageMetadata(`/schemes/${scheme.id}`, `${name} | ${scheme.department} | SaySo`,
    `MahaDBT benefits, eligibility and documents for ${shortName}`, true, origin);
}

export function sitemapEntries(schemes: Scheme[], origin = siteOrigin): MetadataRoute.Sitemap {
  if (!origin) return [];
  return ["/", "/schemes", "/eligibility", "/ask", ...schemes.map(s => "/schemes/" + s.id)]
    .map(path => ({ url: new URL(path, origin).href }));
}
