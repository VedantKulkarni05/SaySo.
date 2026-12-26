import Link from "next/link";
import { ButtonLink } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { categories } from "@/features/landing/content";
import type { Scheme, SchemeQuery, SchemeResults } from "..";
import { schemesHref } from "../navigation";

function SchemeCard({ scheme, filters }: { scheme: Scheme; filters: SchemeQuery }) {
  const benefit = scheme.benefits[0];
  const concise = scheme.benefits.length === 1 && benefit.length <= 140 && !benefit.includes("|");
  return (
    <Link href={schemesHref(filters, scheme.id)}
      aria-labelledby={`title-${scheme.id} department-${scheme.id}`}
      className="group flex min-h-58 min-w-0 flex-col gap-3 rounded-card border border-border bg-surface p-5 transition-colors hover:border-accent focus-visible:outline-accent md:p-6">
      <p id={`department-${scheme.id}`} className="text-caption font-semibold text-accent">{scheme.department}</p>
      <h3 id={`title-${scheme.id}`} className="text-card-title leading-tight font-bold tracking-tight">{scheme.source.title}</h3>
      <p className="text-nav leading-relaxed text-muted">
        {concise ? benefit : <span className="line-clamp-3">{scheme.summary}</span>}
      </p>
      <span className="mt-auto flex items-center gap-1 pt-3 text-nav font-bold text-accent group-hover:underline">
        View scheme <Icon name="arrowRight" size={16} />
      </span>
    </Link>
  );
}

function Pagination({ page, totalPages, filters }: Pick<SchemeResults, "page" | "totalPages"> & { filters: SchemeQuery }) {
  if (totalPages <= 1) return null;
  const first = Math.max(1, Math.min(page - 1, totalPages - 2));
  const pages = Array.from({ length: Math.min(3, totalPages) }, (_, i) => first + i);
  const style = "grid size-11 place-items-center rounded-full border border-border bg-surface font-semibold hover:bg-subtle aria-current:bg-primary aria-current:text-white";
  const href = (page: number) => schemesHref({ ...filters, page });
  return (
    <nav aria-label="Pages" className="mt-7 flex flex-wrap items-center justify-center gap-2 text-label">
      {page > 1 && <Link href={href(page - 1)} aria-label="Previous page" className={style}><Icon name="arrowRight" className="rotate-180" /></Link>}
      {first > 1 && <div className="hidden items-center gap-3 sm:flex">
        <Link href={href(1)} aria-label="Page 1" className={style}>1</Link>{first > 2 && "…"}
      </div>}
      {pages.map(n => <Link key={n} href={href(n)} aria-label={`Page ${n}`}
        aria-current={n === page ? "page" : undefined} className={style}>{n}</Link>)}
      {first + 2 < totalPages && <div className="hidden items-center gap-3 sm:flex">
        {first + 3 < totalPages && "…"}<Link href={href(totalPages)} aria-label={`Page ${totalPages}`} className={style}>{totalPages}</Link>
      </div>}
      {page < totalPages && <Link href={href(page + 1)} aria-label="Next page" className={style}><Icon name="arrowRight" /></Link>}
    </nav>
  );
}

function EmptyResults({ filters }: { filters: SchemeQuery }) {
  const farmer = categories.find(c => c.id === "farmer" && filters.category === c.id);
  const { query, category } = filters;
  return (
    <div className="flex flex-col items-center gap-4 rounded-popover border border-border bg-surface px-5 py-10 text-center md:py-16">
      <span className="grid size-16 place-items-center rounded-full bg-subtle text-accent">
        <Icon name={farmer ? "plant" : "search"} size={32} />
      </span>
      <h2 aria-live="polite" className="text-2xl font-bold tracking-tight md:text-3xl">
        {farmer ? "Farmer schemes aren’t listed here yet" : query ? `No results for “${query}”` : "No matching schemes"}
      </h2>
      {farmer ? <>
        <p className="max-w-md text-muted">Visit MahaDBT 2.0 to explore schemes for farmers and check application requirements.</p>
        <ButtonLink href={farmer.officialHref} target="_blank" rel="noopener noreferrer">Browse farmer schemes <Icon name="externalLink" /><span className="sr-only"> (opens in a new tab)</span></ButtonLink>
      </> : <>
        <p className="max-w-md text-muted">Try a broader keyword or clear your filters to see more schemes.</p>
        <ButtonLink href={query ? schemesHref({ category, department: filters.department }) : "/schemes"}>
          {query ? "Clear search" : "Clear filters"}
        </ButtonLink>
      </>}
    </div>
  );
}

export function Results({ results, filters }: { results: SchemeResults; filters: SchemeQuery }) {
  const { page, pageSize, total, items } = results;
  const start = (page - 1) * pageSize;
  const category = categories.find(c => c.id === filters.category);
  if (!total) return <EmptyResults filters={filters} />;
  return (
    <>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-card-title font-bold tracking-tight md:text-2xl">{category?.title ?? "All schemes"}</h2>
        <p role="status" className="text-label text-muted">{start + 1}–{start + items.length} of {total} {total === 1 ? "scheme" : "schemes"}</p>
      </div>
      {filters.department && (
        <Link href={schemesHref({ query: filters.query, category: filters.category })}
          className="mb-5 inline-flex min-h-11 items-center gap-2 rounded-card bg-subtle px-4 py-2 text-label font-medium">
          <span className="sr-only">Remove department filter</span>
          {filters.department} <Icon name="close" size={16} />
        </Link>
      )}
      <div className="grid gap-5 md:grid-cols-2">
        {items.map(scheme => <SchemeCard key={scheme.id} scheme={scheme} filters={filters} />)}
      </div>
      <Pagination page={page} totalPages={results.totalPages} filters={filters} />
    </>
  );
}
