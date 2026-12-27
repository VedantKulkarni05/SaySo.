import { pageMetadata } from "@/lib/seo";
import { EligibilityWorkspace } from "@/features/eligibility/workspace";
import { getSchemeById } from "@/features/schemes";

export async function generateMetadata({ searchParams }: PageProps<"/eligibility">) {
  const params = await searchParams;
  return pageMetadata("/eligibility", "Check Scholarship Eligibility | SaySo",
    "Check selected Maharashtra scholarship requirements for five college scholarships using a private questionnaire.",
    Object.keys(params).length === 0);
}

export default async function EligibilityPage({ searchParams }: PageProps<"/eligibility">) {
  const { scheme, lang } = await searchParams;
  const record = typeof scheme === "string" ? getSchemeById(scheme) : undefined;
  const initialLocale = lang === "mr" || lang === "hi" ? lang : "en";
  return <EligibilityWorkspace key={record?.id ?? "chooser"} initialLocale={initialLocale}
    invalid={scheme !== undefined && !record} record={record && {
      id: record.id, source: record.source, eligibility: record.eligibility,
    }} />;
}
