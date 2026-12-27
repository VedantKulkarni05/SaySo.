import { pageMetadata } from "@/lib/seo";
import { getSchemeFilters, searchSchemes } from "@/features/schemes";
import { Filters, SearchBar } from "@/features/schemes/components/filters";
import { Results } from "@/features/schemes/components/results";
import { redirect } from "next/navigation";
import { ButtonLink } from "@/components/ui/button";
import { readFilters, schemesHref, validateFilters } from "@/features/schemes/navigation";

export async function generateMetadata({ searchParams }: PageProps<"/schemes">) {
  const params = await searchParams;
  return pageMetadata("/schemes", "Explore Maharashtra Government Schemes | SaySo",
    "Search MahaDBT schemes by category or department and review their benefits, eligibility criteria and required documents.",
    Object.keys(params).length === 0);
}

export default async function SchemesPage({ searchParams }: PageProps<"/schemes">) {
  const params = await searchParams;
  const requested = readFilters(params);
  const facets = getSchemeFilters(requested.category);
  const selection = validateFilters(requested, facets);
  if (!selection.filters) {
    return (
      <section className="space-y-5 py-16 text-center">
        <h1 className="text-3xl font-bold">{selection.error}</h1>
        <p className="text-muted">This link includes a filter that isn’t available in the current scheme directory.</p>
        <ButtonLink href={selection.recovery}>Remove unavailable filter</ButtonLink>
      </section>
    );
  }
  const filters = selection.filters;
  const results = searchSchemes(filters);
  if (params.page !== undefined && params.page !== String(results.page)) {
    redirect(schemesHref({ ...filters, page: results.page }));
  }
  const total = facets.categories.reduce((sum, item) => sum + item.count, 0);
  return (
    <>
      <h1 className="text-editorial-compact font-bold tracking-tight md:text-6xl">
        Explore <em className="font-editorial font-normal text-accent">schemes</em>
      </h1>
      <p className="mt-2 font-medium text-muted md:text-body-emphasis">Browse {total} schemes from MahaDBT 2.0</p>
      <SearchBar filters={filters} />
      <div className="lg:grid lg:grid-cols-[16.25rem_minmax(0,1fr)] lg:gap-11">
        <Filters filters={filters} facets={facets} />
        <section aria-label="Scheme results" className="min-w-0">
          <Results filters={{ ...filters, page: results.page }} results={results} />
        </section>
      </div>
    </>
  );
}
