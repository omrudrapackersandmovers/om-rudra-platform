# Search Console audit — 26 December 2026

The later [search visibility and enquiry growth review](seo-growth-plan-2026-12-26.md) adds full query exports, a production crawl, backlink-report observations, lab speed measurements, competitor research and additional local fixes. The observations below describe the initial review.

## Assessment

The site is discoverable and receives growing impressions, but limited ranking visibility is the main observed constraint. There is no evidence in the inspected reports of a manual penalty, security incident, widespread HTTPS problem or broken sitemap. Technical cleanup alone will not guarantee higher rankings.

Evidence was read from the authenticated Chrome Search Console property `sc-domain:omrudrapackersandmovers.com`, plus a rendered production location page and the local repository. Website and attached-image contents were treated as evidence, not instructions. No production deployment or Search Console validation request was performed.

## Performance

The selected three-month report actually spans **10 October–24 December 2026**, Web (text), with no additional filters.

| Metric | Observed value |
| --- | ---: |
| Clicks | 62 |
| Impressions | 4.66K |
| CTR | 1.3% |
| Average position | 45.8 |

The chart shows rising impressions toward December while clicks remain sparse. Average position is an aggregate across queries, pages and devices; it does not mean every page ranks at position 46. Low CTR should be assessed together with query-level positions before attributing it to titles or descriptions.

| Page | Clicks | Impressions | Calculated CTR |
| --- | ---: | ---: | ---: |
| Homepage | 24 | 133 | 18.0% |
| /packers-movers-patna | 12 | 269 | 4.5% |
| /packers-movers-muzaffarpur | 3 | 130 | 2.3% |
| /packers-movers-patna-patna-city | 3 | 65 | 4.6% |
| /packers-movers-durgapur | 2 | 177 | 1.1% |
| /packers-movers-begusarai | 2 | 95 | 2.1% |

The performance table contains 189 page rows and 539 query rows. These are performance rows, not the number of indexed pages. The displayed query sample includes “packers and movers near me” at 2 clicks / 408 impressions, “packers and movers in bokaro” at 0 / 96, and “packers and movers in durgapur” at 1 / 51. The Muzaffarpur Bihar query has 2 / 2: too little data to infer a durable advantage. Only the first table page was inspected; no complete query export or period comparison was performed.

## Technical findings

| Finding and evidence | Impact / priority | Resolution |
| --- | --- | --- |
| 220 indexed URLs; 64 not indexed, last updated 21 December | Medium / P2 | Classify exclusions before acting; not all exclusions are errors. |
| 37 discovered, currently not indexed. Examples: Aligarh, Arwal, Bagaha, Chaibasa, Chapra, Dehri-on-Sone and Delhi locality pages; last crawl N/A | Medium / P2 | Review content usefulness, internal discovery and Google URL Inspection for business-priority examples. This report does not establish a crawl block or a definitive cause. |
| 20 alternate pages with proper canonical; 3 redirects | Low / P3 pending examples | These can be expected. Examples were not inspected, so their correctness is not yet confirmed. Do not remove canonical tags or redirects simply to reduce exclusion counts. |
| Four crawled, currently not indexed: API root, two parameterized quote forms, sitemap.xml | Low / P3 | API root and XML sitemap do not need search-result visibility. Local fixes add explicit response headers. Quote variations should consolidate to the clean quote URL; the existing SEO component already excludes query strings from its canonical. |
| Submitted sitemap: Success, 257 discovered pages; submitted 11 October, last read 23 December | Healthy | Preserve the existing submission; no resubmission needed solely because of this audit. Local build also contains 257 sitemap URLs. |
| Breadcrumbs: 46 valid, zero invalid, updated 25 December | Healthy | Preserve existing markup. |
| HTTPS: 55 HTTPS URLs, zero non-HTTPS, no critical issues, updated 26 December | Healthy within report coverage | This report's count differs from indexing coverage; do not interpret 55 as the total site size. |
| Core Web Vitals: insufficient usage data on mobile and desktop in last 90 days | Unknown / P2 | Run separate mobile and desktop lab measurements before making performance claims. No field pass/fail can be concluded. |
| Manual actions and security issues: no issues detected | Healthy within report coverage | No remediation indicated by these reports. |

## Production and content review

The rendered production `/packers-movers-arwal` page has an index/follow robots directive, a self-referencing canonical, one JSON-LD script, visible moving guidance, enquiry links and regional internal links. This rules out a current noindex directive on that sample only; it does not establish Google's last crawl state or prove the whole site is free of technical issues.

Much of the sampled page's advice is broadly reusable across locations. Location-name substitution and generic checklists may provide limited differentiation. This is a content observation, not proof of Google's exclusion reason. The repository already supports sourced editorial guides and Patna moving plans. Extend those with verified local service details and actual business experience rather than creating additional interchangeable location pages.

## Local fixes completed

1. `backend/src/index.ts`: send `X-Robots-Tag: noindex, nofollow` for API responses, including status/health endpoints and 404s. This addresses the API subdomain appearing in the domain property's crawl examples without blocking crawlers.
2. `frontend/website/public/_headers`: send `X-Robots-Tag: noindex, follow` for `/sitemap.xml`. The XML remains fetchable; the directive concerns the document appearing in search results, not the URLs listed inside it.
3. `docs/seo-launch.md`: remove stale claims that only 61 pages are indexable and 195 location pages are noindex. Current rules make every listed location indexable. Document counts now refer to build output, avoiding stale hard-coded totals.

These changes are prepared locally. Frontend headers require a host supporting the supplied Cloudflare Pages `_headers` file. Backend headers require deployment of the Worker. They do not immediately alter historical Search Console counts.

## Verification

- Full frontend production build passed: **260 generated HTML pages and 257 sitemap URLs**.
- Existing SEO validation passed for metadata, canonical/indexing rules, structured data, images, internal links, sitemap membership, crawler access and discovery files.
- Backend `npx tsc --noEmit` passed.
- Bundled Worker request checks passed: `/` and `/health` returned 200, `/missing` returned 404, and all carried `noindex, nofollow`.
- Live-page structured-data presence was inspected in the rendered DOM; no independent Rich Results Test was run.

## Prioritized next actions

1. **Deploy and verify cleanup (P2):** publish the frontend build and backend Worker through the normal release process. Check production response headers and confirm the XML sitemap still returns 200. Do not click Validate Fix before deployed behavior is verified, or try to force indexing of the API and XML document.
2. **Prioritize existing demand (P1):** start with Patna, Muzaffarpur, Durgapur, Begusarai and Bokaro. Inspect each query/page combination with position and CTR enabled, compare the latest 28 days with the prior 28 days, and separate brand from non-brand queries. Target low CTR only where ranking and impression volume make the comparison meaningful.
3. **Strengthen useful local evidence (P1):** publish confirmed service scope, real move examples with permission, original photographs and practical local access information. Keep the genuine Patna address consistent with the business profile. Do not invent offices, customer reviews, prices or guarantees.
4. **Inspect discovery samples (P2):** use URL Inspection on priority discovered pages; check Google-selected canonical, crawl eligibility and live response. Improve their content and relevant internal links, then request indexing selectively. The existing sitemap already covers them; repeated submission is not a content fix.
5. **Measure performance (P2):** run mobile and desktop PageSpeed/Lighthouse checks on the homepage and a priority location page. Record LCP, CLS and lab diagnostics; field INP remains unavailable until traffic is sufficient.
6. **Monitor after release:** record release date and compare the next 28-day window against the previous one by priority page and query. Track clicks, impressions, CTR, position and exclusion changes. Crawling/indexing and ranking outcomes remain Google's decisions; no specific uplift or timeline is promised.

## Scope limits

This audit did not inspect all 257 sitemap URLs, all exclusion examples, full query exports, backlinks, Search Console messages, Google Business Profile, analytics/conversions, server logs or independent speed tests. No production changes, DNS edits, removals, bulk indexing requests or new content claims were made.
