import type { z } from "zod";
import records from "../../../data/generated/schemes.json" with { type: "json" };
import { sourceUrls, verifiedDataset } from "./schema.mjs";

export type Scheme = z.infer<typeof verifiedDataset>[number];

export interface SchemeQuery {
  query?: string;
  category?: string;
  department?: string;
  page?: number;
}

export interface SchemeResults {
  items: Scheme[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

const pageSize = 6;
const schemes = verifiedDataset.parse(records);
const byId = new Map(schemes.map(scheme => [scheme.id, scheme]));

function categoryOf(url: string) {
  return new URL(url).pathname.slice(1);
}

function normalize(value: string) {
  return value.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, " ").trim();
}

// Prepare searchable fields once. Keep the full records on the server.
const index = schemes.map(scheme => {
  const category = categoryOf(scheme.source.url);
  const title = normalize(scheme.source.title);
  const department = normalize(scheme.department);
  const keywords = normalize([category, scheme.summary, ...scheme.benefits].join(" "));
  return { scheme, category, title, department, keywords };
});

export function listSchemes(category?: string): Scheme[] {
  return structuredClone(index
    .filter(entry => category === undefined || entry.category === category)
    .map(entry => entry.scheme));
}

export function getSchemeById(id: string): Scheme | undefined {
  return structuredClone(byId.get(id));
}

// Use the source contract so categories with zero approved schemes stay visible.
export function getSchemeFilters(category?: string) {
  const departments = new Set(index
    .filter(entry => category === undefined || entry.category === category)
    .map(entry => entry.scheme.department));

  return {
    categories: sourceUrls.map(categoryOf).map(id => ({
      id,
      count: index.filter(entry => entry.category === id).length,
    })),
    departments: [...departments].sort((a, b) => a.localeCompare(b, "en")),
  };
}

function relevance(entry: typeof index[number], phrase: string, terms: string[]) {
  if (!phrase) return 0;
  if (entry.title === phrase) return 4;
  if (entry.title.includes(phrase)) return 3;
  if (terms.every(term => entry.title.includes(term))) return 2;
  if (terms.every(term => entry.title.includes(term) || entry.department.includes(term))) return 1;
  return terms.every(term => entry.title.includes(term) ||
    entry.department.includes(term) || entry.keywords.includes(term)) ? 0 : -1;
}

export function searchSchemes(options: SchemeQuery = {}): SchemeResults {
  const phrase = normalize(options.query ?? "");
  const terms = phrase.split(" ");
  const department = options.department?.trim().toLowerCase();
  const matches = index
    .filter(entry => (!options.category || entry.category === options.category) &&
      (!department || entry.scheme.department.toLowerCase() === department))
    .map(entry => ({ entry, score: relevance(entry, phrase, terms) }))
    .filter(match => match.score >= 0)
    .sort((a, b) => b.score - a.score ||
      a.entry.title.localeCompare(b.entry.title, "en") ||
      a.entry.department.localeCompare(b.entry.department, "en") ||
      a.entry.scheme.id.localeCompare(b.entry.scheme.id, "en"));

  const totalPages = Math.ceil(matches.length / pageSize);
  const requested = options.page ?? 1;
  const page = Number.isSafeInteger(requested)
    ? Math.max(1, Math.min(requested, totalPages)) : 1;
  const start = (page - 1) * pageSize;
  const items = matches.slice(start, start + pageSize).map(match => match.entry.scheme);
  return { items: structuredClone(items), total: matches.length, page, pageSize, totalPages };
}
