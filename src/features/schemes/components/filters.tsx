import Link from "next/link";
import Form from "next/form";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { categories } from "@/features/landing/content";
import { getSchemeFilters, type SchemeQuery } from "..";
import { schemesHref } from "../navigation";
import { FilterMenu } from "./filter-menu";

export function SearchBar({ filters }: { filters: SchemeQuery }) {
  const { category, department, query } = filters;
  return (
    <Form action="/schemes" role="search" key={schemesHref(filters)}
      className="my-6 flex items-center gap-2 rounded-card border border-border bg-surface p-2 pl-4 focus-within:ring-2 focus-within:ring-accent md:my-8 md:pl-6">
      {category && <input type="hidden" name="category" value={category} />}
      {department && <input type="hidden" name="department" value={department} />}
      <input name="q" aria-label="Search schemes" placeholder="Search schemes, departments or keywords…"
        className="min-w-0 flex-1 py-2 outline-none placeholder:text-muted md:text-body-emphasis"
        defaultValue={query} maxLength={150} />
      {query && <Link href={schemesHref({ category, department })} aria-label="Clear keyword"
        className="grid size-11 place-items-center rounded-full border border-border hover:bg-subtle"><Icon name="close" /></Link>}
      <Button type="submit" size="compact" className="md:min-h-13 md:min-w-32">Search</Button>
    </Form>
  );
}

const option = "flex min-h-11 items-center justify-between gap-3 rounded-control px-3 py-3 text-nav font-medium hover:bg-subtle aria-current:bg-subtle aria-current:font-bold aria-current:text-accent";

export function Filters({ filters, facets }: {
  filters: SchemeQuery;
  facets: ReturnType<typeof getSchemeFilters>;
}) {
  const { category, department, query } = filters;
  const total = facets.categories.reduce((sum, item) => sum + item.count, 0);
  const choices = [{ id: undefined, title: "All schemes", count: total },
    ...categories.map(item => ({
      ...item, count: facets.categories.find(c => c.id === item.id)?.count ?? 0,
    }))];
  const links = choices.map(({ id, title, count }) => (
    <Link key={id ?? "all"} className={option} href={schemesHref({ category: id, query })}
      aria-current={id === category ? "true" : undefined}>
      {title}<span className="text-label tabular-nums">{count}</span>
    </Link>
  ));
  return (
    <aside aria-label="Scheme filters" className="mb-6 grid grid-cols-2 gap-2 sm:flex lg:block">
      <nav aria-label="Category" className="hidden space-y-2 border-b border-border pb-4 lg:block">
        <h2 className="text-body-lg font-bold">Category</h2>
        {links}
      </nav>
      <div className="grid min-w-0 lg:hidden">
        <FilterMenu title="Choose category" active={!!category}
          label={choices.find(c => c.id === category)?.title ?? "Category"}>{links}</FilterMenu>
      </div>
      {facets.departments.length > 0 && <div className="grid min-w-0 gap-3 lg:mt-5">
        <h2 className="hidden text-body-lg font-bold lg:block">Department</h2>
        <FilterMenu title="Choose department" active={!!department} label={department || "All departments"}>
          {[undefined, ...facets.departments].map(name => (
            <Link key={name ?? "all"} className={option} href={schemesHref({ category, query, department: name })}
              aria-current={department === name ? "true" : undefined}>{name || "All departments"}</Link>
          ))}
        </FilterMenu>
      </div>}
    </aside>
  );
}
