import assert from "node:assert/strict";
import { test } from "node:test";
import { listSchemes } from "../../src/features/schemes/index.ts";
import { publicOrigin, pageMetadata, schemeMetadata, sitemapEntries } from "../../src/lib/seo.ts";

const origin = "https://sayso.example";
const schemes = listSchemes();

test("preview and unconfigured builds do not advertise a public domain", () => {
  assert.equal(publicOrigin(origin, "preview"), undefined);
  assert.equal(publicOrigin(""), undefined);
  assert.equal(publicOrigin(origin + "/"), origin);
  for (const value of ["http://example.org", origin + "/ask", origin + "?q=sample", "https://user@example.org"]) {
    assert.throws(() => publicOrigin(value));
  }
  assert.deepEqual(sitemapEntries(schemes, ""), []);
  assert.equal(pageMetadata("/", "Home", "Demo", true, "").robots.index, false);
});

test("filtered pages point back to the public directory without indexing queries", () => {
  const meta = pageMetadata("/schemes", "Explore", "Directory", false, origin);
  assert.equal(meta.robots.index, false);
  assert.equal(meta.alternates.canonical, origin + "/schemes");
  assert.equal(meta.openGraph.url, meta.alternates.canonical);
});

test("sitemap and social links match the canonical URL for every scheme", () => {
  const urls = new Set(sitemapEntries(schemes, origin).map(entry => entry.url));
  assert.equal(urls.size, schemes.length + 4);
  for (const path of ["/", "/ask", "/eligibility", "/schemes"]) assert.ok(urls.has(origin + path));
  const titles = new Set();
  for (const scheme of schemes) {
    const meta = schemeMetadata(scheme, origin);
    const url = origin + "/schemes/" + scheme.id;
    assert.ok(urls.has(url));
    assert.equal(meta.alternates.canonical, url);
    assert.equal(meta.openGraph.url, url);
    assert.equal(meta.robots.index, true);
    assert.ok(meta.title.includes(scheme.department));
    titles.add(meta.title);
    assert.ok(meta.description.length <= 160);
    assert.ok(meta.description.includes(scheme.source.title.split(" ")[0]));
  }
  assert.equal(titles.size, schemes.length);
});
