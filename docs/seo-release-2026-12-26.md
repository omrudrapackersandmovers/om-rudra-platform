# SEO fixes: production release

Released on the user's explicit instruction after the initial audit and local verification.

## Deployment

- Website project: `omrudrapackersandmovers`, production branch `main`.
- New Pages deployment: `https://cde44be4.omrudrapackersandmovers.pages.dev`; custom production domain verified at `https://omrudrapackersandmovers.com`.
- Previous production Pages deployment: `24e855f6-89a0-4739-85ac-682b9e925c6c` (retained by Cloudflare for rollback).
- Backend Worker: `backend`, version `649de0fa-44f4-4835-ae3c-e64df01d72f4`.
- Backend deployed with `--keep-vars`; no database migration, secret change, advertising launch or Business Profile verification was performed.
- Prior backend deployment metadata is retained in `seo-evidence/2026-12-26/backend-deployments-before-release.json`.

## Released changes

1. Pricing title/H1/description explicitly describe moving charges; local, interstate and vehicle rate guides are present in initial HTML, with working jump-link destinations.
2. Regional location suggestions rotate within the same state rather than repeating only the first eight entries.
3. Location service-detail links and quote service chips have larger tap targets.
4. Bike quote links correctly select Bike Transport; selected service is exposed accessibly.
5. Quote form supports the configured Turnstile token. This is preventive support, not a claim that the previous live API was failing.
6. XML sitemap and API responses carry their intended noindex headers while the public website pages remain indexable.

## Checks

- Existing frontend production build/SEO checks passed for 260 HTML documents and 257 sitemap URLs.
- Enquiry analytics checks passed; backend type checking and deployment dry run passed.
- Production `/pricing`, `/packers-movers-begusarai`, `/packers-movers-arwal`, `/packers-movers-patna` and `/sitemap.xml` returned 200. Canonical URLs matched the checked HTML pages.
- All three pricing sections were found in production HTML. Changed regional suggestions and minimum service-link height were verified.
- `/sitemap.xml` returns `X-Robots-Tag: noindex, follow`.
- Live browser check: `get-quote?service=bike-transportation` selects Bike Transport (`aria-pressed=true`); no browser console errors were observed.
- Live API root and health return 200; an unknown API route returns 404. All three return `X-Robots-Tag: noindex, nofollow`.
- No fake lead or customer notification was sent during release verification.

Raw smoke-check results are in `seo-evidence/2026-12-26/production-release-checks.json` and `api-production-release-checks.json`.

The full repository lint still contains the pre-existing errors recorded in the growth review. This release does not assert that those unrelated errors were resolved. Ranking changes require recrawling and are not guaranteed by deployment.

## Message to send the client

Your Google Business Profile is currently not publicly visible because Google requires video verification. Please use your phone at the actual business location, sign into the Google account that manages the profile, and choose **Get verified → Business video**.

Record one continuous, unedited video of at least 30 seconds through Google's verification screen. Show nearby street signs or landmarks, your business name on genuine business materials or a vehicle, and your work equipment or access that proves you manage the business. Keep customer details, ID/bank numbers and other people's faces out of the video.

Review and submit it directly to Google. Please record it in Google's flow rather than sending us a separate video file. Google will review it before confirming verification; approval is not automatic.

[Google's video verification guide](https://support.google.com/business/answer/14271705)
