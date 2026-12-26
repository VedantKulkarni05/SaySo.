import assert from "node:assert/strict";
import { test } from "node:test";
import { parseBenefits } from "../../src/features/schemes/benefits.ts";
import { categories } from "../../src/features/landing/content.ts";
import { readFilters, schemesHref, validateFilters } from "../../src/features/schemes/navigation.ts";
import {
  getSchemeById, getSchemeFilters, listSchemes, searchSchemes,
} from "../../src/features/schemes/index.ts";

const category = "college-student";
const college = listSchemes(category);

test("the approved release includes all six filter options, including Farmers", () => {
  const { categories, departments } = getSchemeFilters(category);
  assert.deepEqual(Object.fromEntries(categories.map(({ id, count }) => [id, count])), {
    "college-student": 54, "school-student": 15, farmer: 0,
    pensioner: 1, divyang: 1, others: 55,
  });
  assert.deepEqual(new Set(departments), new Set(college.map(s => s.department)));
  assert.equal(departments.length, new Set(departments).size);
  assert.deepEqual(getSchemeFilters("farmer").departments, []);
});

test("every ID resolves independently and unpublished IDs stay inaccessible", () => {
  for (const scheme of listSchemes()) assert.deepEqual(getSchemeById(scheme.id), scheme);
  for (const id of ["missing", "others-31f7766e29954bb6", "college-4ed6272fc7d37762"]) {
    assert.equal(getSchemeById(id), undefined);
  }
});

test("title matches ignore case, punctuation and extra spaces", () => {
  const result = searchSchemes({ category, query: "  OPEN--Merit  " });
  assert.equal(result.items[0].source.title, "Open Merit Scholarships in Junior College");
  assert.deepEqual(searchSchemes({ query: "   " }), searchSchemes());
});

test("exact names rank ahead of longer variants and retain each department", () => {
  const query = "Dr Panjabrao Deshmukh Hostel Maintenance Allowance";
  const exact = college.filter(s => s.source.title === query);
  const { items } = searchSchemes({ query });
  assert.ok(exact.length > 1 && items.length > exact.length);
  assert.deepEqual(new Set(items.slice(0, exact.length).map(s => s.id)), new Set(exact.map(s => s.id)));
  for (const scheme of exact) {
    const result = searchSchemes({ category, query, department: scheme.department.toLowerCase() });
    assert.equal(result.items[0].id, scheme.id);
    assert.ok(result.items.every(s => s.department === scheme.department));
  }
});

test("terms can span title and department, but every term is required", () => {
  const { items } = searchSchemes({ query: "eklavya directorate", category });
  assert.equal(items[0].source.title, "Eklavya Scholarship");
  assert.equal(searchSchemes({ query: "eklavya robotics" }).total, 0);
  assert.equal(searchSchemes({ query: "eklavya", category: "school-student" }).total, 0);
  assert.equal(searchSchemes({ department: "Directorate" }).total, 0);
});

test("pagination covers the full release once in a stable order", () => {
  const first = searchSchemes();
  assert.equal(first.total, 126);
  assert.equal(first.pageSize, 6);
  assert.equal(first.totalPages, 21);
  assert.equal(searchSchemes({ category }).totalPages, 9);
  const ids = [];
  for (let page = 1; page <= first.totalPages; page++) {
    const result = searchSchemes({ page });
    ids.push(...result.items.map(s => s.id));
  }
  assert.equal(ids.length, first.total);
  assert.deepEqual(new Set(ids), new Set(listSchemes().map(s => s.id)));
  assert.deepEqual(searchSchemes({ page: 999 }), searchSchemes({ page: 21 }));
  for (const page of [0, -2, 1.5, NaN, Infinity]) assert.deepEqual(searchSchemes({ page }), first);
  assert.equal(searchSchemes({ category: "school-student", page: 3 }).items.length, 3);
});

test("empty filters and missing keywords never fall back to unrelated records", () => {
  for (const options of [{ category: "farmer" }, { category: "unknown" }, { query: "Robotics" }]) {
    assert.deepEqual(searchSchemes({ ...options, page: 3 }),
      { items: [], page: 1, pageSize: 6, total: 0, totalPages: 0 });
  }
});

test("callers cannot mutate the shared dataset through returned records", () => {
  const scheme = searchSchemes().items[0];
  const original = getSchemeById(scheme.id);
  scheme.source.title = "changed";
  original.benefits.length = 0;
  assert.notEqual(getSchemeById(scheme.id).source.title, "changed");
  assert.ok(searchSchemes().items[0].benefits.length);
});

test("detail and return URLs preserve filters and page without arbitrary destinations", () => {
  const filters = {
    category, page: 2, department: "OBC, VJNT & SBC Welfare Department", query: "fees + exam",
  };
  const detail = new URL(schemesHref(filters, college[0].id), "https://example.test");
  assert.equal(detail.pathname, "/schemes/" + college[0].id);
  const parsed = readFilters(Object.fromEntries(detail.searchParams));
  assert.deepEqual(parsed, filters);
  assert.equal(schemesHref(parsed), "/schemes" + detail.search);
  assert.equal(schemesHref(readFilters({ page: "-1", returnTo: "https://example.test" })), "/schemes");
});

test("every published table retains its source values, including unlabelled exam rows", () => {
  const records = college.filter(s => s.benefits.some(text => text.includes("|")));
  assert.equal(records.length, 12);
  for (const record of records) {
    const blocks = parseBenefits(record.benefits);
    const tables = blocks.filter(block => typeof block !== "string");
    assert.ok(tables.some(table => table.headers.length));
    for (const table of tables) {
      if (table.headers.length) {
        for (const row of table.rows) assert.equal(row.length, table.headers.length, record.id);
      }
    }
    const numbers = text => text.match(/\d[\d,.]*%?/g);
    const rendered = blocks.flatMap(block => typeof block === "string" ? block : [...block.headers, ...block.rows.flat()]).join(" ");
    assert.deepEqual(numbers(rendered), numbers(record.benefits.join(" ")), record.id);
  }
});

test("a sparse fee row cannot inherit another student's benefit", () => {
  const [table] = parseBenefits([
    "Sr. No. | Type | Income Limit | Course | Student | Fee\n1 | Scholarship | Limit | Course | Male | 50%\n2 | Female",
  ]);
  assert.deepEqual(table.rows[1], ["2", "", "", "", "Female", ""]);
});

test("a new quota or allowance header starts a separate table", () => {
  const [quota, allowance] = parseBenefits([
    "Sr.No. | Type | Quota\n1 | Student | All\nSr. No | Allowance | City\n1 | Food | 500\nTotal Amount | 500",
  ]);
  assert.deepEqual(quota.rows, [["1", "Student", "All"]]);
  assert.deepEqual(allowance.rows[1], ["", "Total Amount", "500"]);
});

test("every landing category opens the matching official collection", () => {
  const { categories: facets } = getSchemeFilters();
  assert.deepEqual(categories.map(c => c.id).sort(), facets.map(c => c.id).sort());
  for (const { id, officialHref } of categories) {
    const url = new URL(schemesHref({ category: id }), "https://example.test");
    const requested = readFilters(Object.fromEntries(url.searchParams));
    const { filters } = validateFilters(requested, getSchemeFilters(id));
    assert.equal(filters.category, id);
    const results = searchSchemes(filters);
    assert.equal(results.total, facets.find(item => item.id === id).count);
    assert.ok(results.items.every(item => item.source.url === officialHref));
  }
});

test("invalid filters are recoverable without losing a valid keyword or category", () => {
  const requested = { category, department: "Unknown", query: "Open Merit" };
  const result = validateFilters(requested, getSchemeFilters(category));
  assert.equal(result.recovery, "/schemes?q=Open+Merit&category=college-student");
  const invalid = validateFilters({ ...requested, category: "missing" }, getSchemeFilters());
  assert.equal(invalid.recovery, "/schemes?q=Open+Merit");
  const valid = validateFilters({ category, department: "directorate of higher education" }, getSchemeFilters(category));
  assert.equal(valid.filters.department, "Directorate of Higher Education");
});

test("malformed page values start on page one and repeated keys use the first value", () => {
  for (const page of ["", "10e1", "Infinity", "0x10", "1.5", "0", "-2", "9999999999999999999"]) {
    assert.equal(readFilters({ page }).page, 1);
  }
  const filters = readFilters({ q: [" merit ", "ignored"], page: ["2", "1"] });
  assert.equal(schemesHref(filters), "/schemes?q=merit&page=2");
});
