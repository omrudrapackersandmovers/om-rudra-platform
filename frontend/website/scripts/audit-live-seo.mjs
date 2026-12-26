import { mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { load } from "cheerio";
import { siteUrl } from "../src/data/site.js";

const output = fileURLToPath(new URL("../../../docs/seo-evidence/2026-12-26/live-crawl.json", import.meta.url));
const get = url => fetch(url, { signal: AbortSignal.timeout(20000), headers: { "User-Agent": "OmRudraSiteAudit/1.0" } });
const sitemapResponse = await get(`${siteUrl}/sitemap.xml`);
if (!sitemapResponse.ok) throw new Error(`Sitemap HTTP ${sitemapResponse.status}`);
const sitemap = load(await sitemapResponse.text(), { xmlMode: true });
const urls = sitemap("loc").toArray().map(el => sitemap(el).text());
if (!urls.length || urls.some(url => new URL(url).origin !== siteUrl)) throw new Error("Unexpected sitemap origins or empty sitemap");
const results = []; let cursor = 0;
await Promise.all(Array.from({ length: 4 }, async () => {
  while (cursor < urls.length) {
    const url = urls[cursor++];
    try {
      const response = await get(url), html = await response.text(), $ = load(html);
      results.push({ url, status: response.status, finalUrl: response.url, redirected: response.redirected,
        title: $("title").text(), titleCount: $("title").length,
        canonical: $('link[rel="canonical"]').attr("href"), canonicalCount: $('link[rel="canonical"]').length,
        robots: $('meta[name="robots"]').attr("content"), xRobots: response.headers.get("x-robots-tag"),
        h1: $("h1").text().replace(/\s+/g, " ").trim(), h1Count: $("h1").length,
        description: $('meta[name="description"]').attr("content"),
        mainCharacters: $("main").text().replace(/\s+/g," ").trim().length,
        htmlBytes: Buffer.byteLength(html), jsonLdInHtml: $('script[type="application/ld+json"]').length,
        // Presence in raw HTML is recorded; absence does not rule out client-injected schema.
        issues: [response.status !== 200 && `HTTP ${response.status}`, response.url !== url && "Redirected sitemap URL",
          $('link[rel="canonical"]').attr("href") !== url && "Canonical mismatch",
          /noindex/i.test(`${$('meta[name="robots"]').attr("content") || ""} ${response.headers.get("x-robots-tag") || ""}`) && "Sitemap URL is noindex",
          $("h1").length !== 1 && "H1 count", $("title").length !== 1 && "Title count"].filter(Boolean) });
    } catch (error) { results.push({ url, issues: [error.message] }); }
  }
}));
results.sort((a,b) => a.url.localeCompare(b.url));
const summary = { checkedAt: new Date().toISOString(), sitemapCount: urls.length, checked: results.length,
  issuePages: results.filter(r => r.issues.length), results };
await mkdir(fileURLToPath(new URL("../../../docs/seo-evidence/2026-12-26/", import.meta.url)), { recursive: true });
await writeFile(output, JSON.stringify(summary, null, 2) + "\n");
console.log(JSON.stringify({ checked: results.length, sitemapCount: urls.length, issuePages: summary.issuePages.map(r=>({url:r.url,issues:r.issues})) }, null, 2));
