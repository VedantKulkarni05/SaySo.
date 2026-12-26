import type { SchemeQuery } from "./index";

type Params = Record<string, string | string[] | undefined>;

export function readFilters(params: Params): SchemeQuery {
  function value(key: string) {
    const raw = params[key];
    return (Array.isArray(raw) ? raw[0] : raw)?.trim() || undefined;
  }
  const page = value("page");
  return {
    query: value("q")?.slice(0, 150),
    category: value("category"),
    department: value("department"),
    page: page && /^\d+$/.test(page) && Number.isSafeInteger(Number(page)) ? Math.max(1, Number(page)) : 1,
  };
}

export function schemesHref({ query, category, department, page }: SchemeQuery, id?: string) {
  const params = new URLSearchParams();
  if (query) params.set("q", query);
  if (category) params.set("category", category);
  if (department) params.set("department", department);
  if (page && page > 1 && Number.isSafeInteger(page)) params.set("page", String(page));
  const path = id ? "/schemes/" + encodeURIComponent(id) : "/schemes";
  return params.size ? path + "?" + params : path;
}

// Keep invalid links distinguishable from a valid search with zero matches.
export function validateFilters(
  filters: SchemeQuery,
  facets: { categories: { id: string }[]; departments: string[] },
) {
  const { category, department, query } = filters;
  if (category && !facets.categories.some(item => item.id === category)) {
    return { error: "Category unavailable", recovery: schemesHref({ query }) };
  }
  if (department) {
    const name = facets.departments.find(item => item.toLowerCase() === department.toLowerCase());
    if (!name) {
      return { error: "Department unavailable for this selection", recovery: schemesHref({ category, query }) };
    }
    return { filters: { ...filters, department: name } };
  }
  return { filters };
}
