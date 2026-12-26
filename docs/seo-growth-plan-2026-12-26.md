# Search visibility and enquiry growth review

**Release update:** the tested website and API fixes were subsequently deployed on the user's instruction and verified on production. See the [production release record](seo-release-2026-12-26.md). References below to local-only changes describe the audit stage before that release. Business Profile video verification remains outstanding.

Prepared 26 December 2026. This extends the initial Search Console audit with complete exported query/page tables, a live crawl, competitor research and lab measurements. The business objective is qualified enquiries within the next month. That is a target, not a guaranteed outcome.

## What is actually holding the site back?

There is no evidence of a site-wide technical indexing failure. All **257 production sitemap URLs** returned 200 with matching canonical URLs, no noindex directive and one H1/title in the automated crawl. HTTP, www, trailing-slash and legacy-location redirects returned 301; an unknown URL returned 404. Robots.txt is accessible and permits crawling. Earlier console checks found no manual action or security issue.

The highest-priority confirmed local-search blocker is an **unverified, not publicly visible Google Business Profile**. Additional website opportunities are **limited competitive visibility, insufficiently distinctive local content, weak reported external authority, uneven contextual internal linking, and a pricing page that did not immediately expose interstate information**. These observations support priorities; no outside audit can identify every input to Google's ranking algorithm or prove a single cause for each ranking.

### Confirmed Business Profile blocker

The client subsequently supplied the profile screen, and the authenticated live page was inspected. Google explicitly reports that the business is not visible to customers and requires verification. Its displayed website and phone match the website's business data, and its service area is Patna. This is a direct listing-visibility problem, separate from the website's organic indexing; it does not prove that every low organic ranking is caused by verification.

The verification flow requested a postal address. The existing confirmed public office address from the website was entered: Ram Krishna Nagar, Soranpur, Goraiya Asthan, Patna, Bihar 800027. Google states that this verification address is hidden publicly. After saving the address, the only offered method was **Submit a business video**; More options showed Verify later rather than an alternative phone/email method.

Google's current screen requires one continuous recording showing surrounding street signs or neighbouring businesses, the matching business name on a business card/licence/vehicle, and equipment, a booking system or access to a branded vehicle to demonstrate management. No recording was made or submitted. An authorised person physically at the business must complete this step using authentic evidence. Do not stage a false office, borrow another business's equipment or fabricate proof. Verification and subsequent public visibility are subject to Google's review.

The flow was left open at the recording requirements. The profile lists hours 09:00–19:30, while the website configuration contains unconfirmed 09:00–19:00 weekday hours and different weekend hours. Confirm the real schedule with the client before changing either; neither source alone establishes the true hours. The existing service-area setup should not be changed to a public storefront unless customers genuinely visit an eligible staffed location.

[Google verification help](https://support.google.com/business/answer/7107242) explains the available methods and requirements. Completing the actual video is the immediate client-dependent action; website code cannot replace proof of business management.

The supplied admin screenshot shows existing enquiries in the system. It supports that the lead journey has worked. It does not attribute them to organic search or establish a conversion rate. No customer names, phone numbers or email addresses from the screenshot are copied into this report. We have no confirmed evidence of lost enquiries or a currently broken API.

## Search demand and trend

Source: authenticated Search Console CSV export, 10 October–24 December 2026, Web (text). Original CSVs and computed outputs are in [the evidence folder](seo-evidence/2026-12-26/). The reproducible [regex analysis](seo-evidence/2026-12-26/demand-analysis.md) includes the exact RE2 filters.

| Metric | Entire exported chart | Latest 28 days | Previous 28 days |
| --- | ---: | ---: | ---: |
| Clicks | 62 | 6 | 13 |
| Impressions | 4,663 | 2,965 | 1,184 |
| CTR | 1.33% | 0.20% | 1.10% |
| Impression-weighted position | 45.78 | 50.55 | 37.63 |

Impressions increased while clicks and average position worsened. This can reflect expansion into lower-ranking queries; it does not by itself prove that an individual page lost ranking. Six Google clicks over the latest 28 days are insufficient traffic to rely on a steady stream of website enquiries.

**Data limitation:** the 539 exported query rows contain only 8 clicks and 2,757 impressions, versus 62 clicks and 4,663 chart impressions. Google omits/anonymizes queries, so the visible query groups cannot explain all traffic. Do not calculate an organic lead-conversion rate from the admin screenshot and Search Console totals.

| Mutually exclusive regex bucket | Visible queries | Impressions | Clicks | Weighted position |
| --- | ---: | ---: | ---: | ---: |
| Nearby | 68 | 561 | 2 | 16.65 |
| Price | 25 | 165 | 0 | 53.44 |
| City-to-city | 16 | 81 | 0 | 79.22 |
| Brand | 10 | 51 | 1 | 17.65 |
| General location/service | 387 | 1,817 | 5 | 72.19 |

The remaining small buckets are home, office, vehicle and storage. Full results retain overlapping intent tags, but summary buckets use first-match priority to prevent double counting. Regex identifies demand in an existing dataset; it does not increase search demand or cause rankings.

### Useful query-to-page decisions

| Observed query | Evidence | Page / action |
| --- | --- | --- |
| packers and movers near me | 408 impressions, 2 clicks, position 13.35 | Review real local coverage and Business Profile. A filtered console view shows 163 impressions on Hyderabad, 35 on Siliguri, 34 on Jaipur and 32 on Ahmedabad; this is not solely Patna demand. Do not put “near me” into every title or invent offices. |
| interstate moving pricing | 30 impressions, no clicks, position 4.6 | Console confirms `/pricing` is the landing page. Improve its description, explicit heading and immediately available interstate ranges. Sample is too small to promise a CTR uplift. |
| packers and movers patna gola road | 26 impressions, position 25.77 | Improve the existing Gola Road page with real pickup information and examples. Do not create another competing URL. |
| movers and packers in patna boring road | 27 impressions, position 37.07 | Improve existing Boring Road content and enquiry relevance. |
| packers and movers in patna | 18 impressions, position 100.72 | Strengthen the existing Patna landing page around real operations, service scope, trust and useful costs; the homepage continues to target the broader Bihar business. |
| packers and movers in bokaro | 96 impressions, position 50.09 | Existing Bokaro page has demand; improve only with confirmed service evidence and useful regional details. |
| packers and movers in durgapur | 51 impressions, position 65.9 | Existing Durgapur page; consider alongside its charges/rates query variants. |

Avoid treating broad average position as a fixed rank. Google positions vary by query, device, user location and date. Multiple location pages receiving a broad nearby query is not, by itself, proof of harmful keyword cannibalization.

## Prioritized findings and fixes

| Priority | Finding and evidence | Action / status |
| --- | --- | --- |
| P0 | Live Business Profile explicitly says not publicly visible; video verification is required | **Blocked on authentic on-site video:** the address step is saved and the requirements are open. The client or authorised staff must record the real business evidence. This is the clearest confirmed barrier to listing-based local discovery. |
| P1 | Limited search traffic: 6 clicks in latest 28 days | Focus on existing local and price intent before adding more national pages. Pair organic work with genuine local distribution; paid acquisition needs a separate spending decision. |
| P1 | Search Console Links shows external links total 0 / no data | External authority is unproven in Google's report. It is not proof that no backlink exists anywhere: a branded search also found the agency's portfolio page. Review actual links, the business profile and genuine local citations. No purchased link schemes or fabricated reviews. |
| P1 | 202 location pages; 7 have sourced editorial guides and 3 have additional Patna moving plans | Most use shared planning and cost templates. Add real move examples, original business photos, actual service details and customer feedback with permission on priority pages. Geography references alone do not demonstrate moving experience. No penalty was established. |
| P1 | Pricing page initially rendered only local rate cards; interstate and vehicle cards depended on stateful tab clicks | **Fixed locally:** all three rate guides now render in initial HTML with accessible jump links, clear headings and existing pricing data. The title/description/H1 now describe local and interstate moving charges. No new price claims were invented. |
| P2 | 100 city/district pages had fewer than 3 incoming page links in the local build; regional suggestions repeated the first 8 entries | **Fixed locally:** rotate same-state recommendations around the current city, rather than repeating the same head of the directory. This reduces that count from 100 to 1; Begusarai and Arwal each now have 9 inbound page links. Added regression checks for contextual peer links. All pages were already within 2 links from home, so this is reinforcement rather than an orphan-page emergency. |
| P2 | 37 discovered, not indexed pages in console | Check priority samples after content/link improvements and deployment. Do not force API, sitemap or duplicate quote forms into the index. Full production crawl found no current noindex block on sitemap pages. |
| P2 | Patna Lighthouse accessibility score 97: four service-detail links flagged for touch targets | **Fixed locally:** service-detail links now have a 44px minimum height. This supports mobile usability; it is not claimed as a major ranking lever. |
| P2 | Bike quote links use `bike-transportation`, missing from quote-form aliases; browser reproduced Home Shifting selected after clicking a bike quote | **Fixed locally:** recognize that slug, expose selected service with `aria-pressed`, and make service chips easier to tap. This is a verified intent-preservation bug, not an API failure. |
| P3 | API root and XML sitemap appear among crawled/not-indexed examples | Earlier local changes add noindex response headers for those documents. This is search-result hygiene, not a primary ranking fix. Sitemap contents remain crawlable. |
| P3 | Quote form did not supply a security token if Turnstile is configured | **Preventive local fix:** show configured security check on contact step and include/reset its token. Current live empty-payload probe returned ordinary field-validation errors, not a missing-token error. Do not present this as a proven production lead-loss issue. Existing admin enquiries support that the flow has worked. |
| P2 | Analytics documentation said there were no lead events despite implemented events | **Documentation fixed:** distinguish accepted enquiries from call/WhatsApp clicks, identify the lead key event, and explain consent gaps. Local analytics checks pass; GA4 account reception and key-event configuration remain unverified. |

## Speed: measured rather than assumed

PageSpeed Insights lab reports captured today, before local changes were deployed:

| Production page/device | Performance | LCP | TBT | CLS | Accessibility / SEO |
| --- | ---: | ---: | ---: | ---: | --- |
| Homepage / mobile | 98 | 2.5 s rounded | 0 ms | 0.015 | 100 / 100 |
| Homepage / desktop | 100 | 0.3 s | 0 ms | 0 | 100 / 100 |
| Patna / mobile | 100 | 1.1 s | 0 ms | 0 | 97 / 100 |
| Patna / desktop | 100 | 0.3 s | 0 ms | 0 | 97 / 100 |

These are individual emulated runs, not field Core Web Vitals or proof of all-device performance. Real-user data remains insufficient; INP was not measured. Lighthouse SEO 100 checks technical basics and does not predict competitive ranking.

Measured smaller opportunities include homepage mobile render-blocking savings around 120 ms, unused JS around 40 KiB, and cache lifetime savings around 87 KiB. Patna mobile render-blocking savings were around 110 ms. These are lower priority than relevance and credibility at the current scores. Image delivery diagnostics showed potential desktop savings, but no unverified image removals or broad performance rewrite was made.

- [Homepage mobile report](https://pagespeed.web.dev/analysis/https-omrudrapackersandmovers-com/0zm1qw2g09cgc5p56y5mx5?form_factor=mobile)
- [Patna mobile report](https://pagespeed.web.dev/analysis/https-omrudrapackersandmovers-com-packers-movers-patna/zu6h3f6f7y8vfo6nbqgfhq?form_factor=mobile)

## Competitor gap analysis

Current search research used a focused Patna/home-shifting-charges query. Results are a snapshot, not an exhaustive, location-controlled Google ranking study. Competitor business claims were not independently verified and must not be copied as Om Rudra's facts.

| Reviewed competitor page | What it presents to customers | Appropriate response |
| --- | --- | --- |
| [NoBroker Patna](https://www.nobroker.in/packers-and-movers/patna) | Home-size and vehicle cost guides plus a moving-process explanation | Make existing approved price ranges easy to find, explain scope and make the next step obvious. Do not copy their guarantees or claimed scale. |
| [UrbanMove Patna](https://urbanmovepackers.com/patna-packers-movers-bihar) | Home-size packages, vehicle pricing and visible quote prompts | Clarify what the client's own written quote includes and preserve service/route choices into enquiry. Do not adopt a rival's inclusions or insurance promises. |
| [Patna Packers local guide](https://patnapackersmovers.in/blogs/local-shifting-in-patna-cost) | A detailed explanation of its own pricing model, extras and local service situations | Use the client's verified operating model and real move evidence to answer practical questions. Do not borrow rates, legal/tax assertions or review claims. |

The defensible competitive advantage is clearer, more credible information about this actual Patna business, relevant pages and responsive enquiry handling. There is no evidence-based promise that more words, more schema, exact-match repetition or mass city pages will beat established competitors.

Google describes local results as based on relevance, distance and prominence. A service page in another city does not change the real office's location. [Google's local-ranking guidance](https://support.google.com/business/answer/7091?hl=en) supports completing and verifying accurate business information, relevant categories and genuine reviews. Avoid doorway-style expansion and artificial links; see [Google spam policies](https://developers.google.com/search/docs/essentials/spam-policies) and [descriptive title guidance](https://developers.google.com/search/docs/appearance/title-link).

## Thirty-day execution plan

| When | Concrete deliverable | Evidence of completion |
| --- | --- | --- |
| Days 1–2 | Release the reviewed local fixes; verify production rates, quote prefill, regional links and headers. Retain a rollback through the normal release process. | Production checks and deployment date recorded; no unsupported claim that local code is already live. |
| Immediately | Complete the offered Google Business Profile video verification using an authorised person on site. After approval, confirm public visibility, appropriate category, accurate hours, website and real review link. | Address step saved; video requirements verified. Actual recording/submission and Google's approval are still outstanding. |
| Days 2–7 | Improve Patna, Boring Road, Gola Road and pricing with client-provided move evidence, actual packing/process photos, service inclusions and useful local details. | Reviewed pages, fact sources and before/after copies. This input cannot be truthfully fabricated. |
| Week 1 | Confirm GA4 receipt of successful enquiry events and compare with admin leads. Agree what counts as a qualified enquiry. | A lead accepted by the system, its source where known, contacted/qualified/booked statuses, and handling time. Call-link clicks remain separate. |
| Week 1 | If enquiries are urgently required, review the existing paused Google Ads draft and propose a narrow Patna search campaign. | Current budget and targeting approved before launch; verified landing page and lead tracking. Historical repository forecasts are not current evidence. No ads were launched or money spent. |
| Weeks 2–3 | Improve Bokaro, Durgapur, Muzaffarpur and other proven-demand pages only where actual service evidence is available. Add accurate, relevant business citations and invite genuine customers to leave voluntary reviews through the business's own process. | Real placements and content reviews; no bulk bought links, fake offices, review incentives or unsolicited outreach sent by this audit. |
| Weekly through day 30 | Review page/query/device performance and actual qualified enquiries. | Weekly scorecard: search clicks, priority-query visibility, accepted enquiries, qualified enquiries and bookings. Change one clear hypothesis at a time. |

Do not promise a number of enquiries without knowing available traffic, campaign budget, actual conversion rate, service capacity and response performance. The latest organic baseline is roughly one click every several days. A one-week lead objective cannot responsibly depend only on organic recrawling.

## Validation and limits

- Live crawl: all 257 submitted production URLs passed the checked HTTP/canonical/indexing/H1/title conditions. Raw results: [live crawl](seo-evidence/2026-12-26/live-crawl.json).
- Production redirect and robots checks passed as described above.
- Full local production build and expanded SEO checks pass, including all three initial-HTML pricing sections and regional inbound links.
- Offline regex analysis and enquiry-analytics checks pass.
- The new analyzer, crawler, pricing components and security hook pass focused lint checks. Full repository lint has existing failures in the quote form, search dialog and gallery. The quote form's pre-existing eight errors/one warning were confirmed against HEAD; they are not newly introduced by this change.
- Local browser review verified all pricing sections, reproduced the bike prefill issue before its fix, and confirmed Bike Transport is selected after the fix with no browser console errors.
- API noindex change passed backend type checking and bundled request checks in the initial audit. The live invalid request used an empty object, was rejected and created no customer lead; no notification or test enquiry was sent.
- No paid traffic, review requests, backlink outreach, DNS changes or production deployment occurred. The Business Profile verification address step was saved using the existing public business address; no video was recorded/submitted and no successful verification was claimed. Genuine business evidence and GA4 account verification remain external requirements.

This is a broad, evidence-led audit of the available site and reports, not an assertion that every possible ranking factor has been measured. Hidden queries, Google-selected canonicals for individual excluded URLs, historical server logs, competitor backlink datasets and real-user performance still limit causal conclusions.
