# Search demand analysis

Export ends 2026-12-24. Queries are anonymized/limited by Google: exported query totals must not be treated as the property's full traffic. Regex groups classify existing demand; they do not create demand or improve rankings by themselves. Groups use first-match priority to avoid double counting; all matched tags are retained in JSON. Position means impression-weighted average of exported rows.

## Coverage

| Dataset | Rows | Clicks | Impressions |
| --- | --- | --- | --- |
| Query export | 539 | 8 | 2757 |
| Daily chart | 76 | 62 | 4663 |

## Intent groups

| Intent | Queries | Clicks | Impressions | CTR % | Position |
| --- | --- | --- | --- | --- | --- |
| Brand | 10 | 1 | 51 | 1.96 | 17.65 |
| Nearby | 68 | 2 | 561 | 0.36 | 16.65 |
| Price | 25 | 0 | 165 | 0 | 53.44 |
| City-to-city | 16 | 0 | 81 | 0 | 79.22 |
| Vehicle | 1 | 0 | 1 | 0 | 9 |
| Home | 19 | 0 | 40 | 0 | 82.55 |
| Office | 9 | 0 | 25 | 0 | 78.48 |
| Storage | 4 | 0 | 16 | 0 | 76.06 |
| General location/service | 387 | 5 | 1817 | 0.28 | 72.19 |

## Existing visibility opportunities

At least 10 impressions and average position 20 or better; excludes brand. Small samples remain uncertain.

| Query | Clicks | Impressions | Position | Intent |
| --- | --- | --- | --- | --- |
| packers and movers near me | 2 | 408 | 13.35 | Nearby |
| interstate moving pricing | 0 | 30 | 4.6 | Price |

## Recent periods

The latest 28 exported days are compared with the preceding 28 exported days. These are historical baselines, not evidence of this audit's effect.

| Period | Days | Clicks | Impressions | CTR % | Position |
| --- | --- | --- | --- | --- | --- |
| Latest 28 | 28 | 6 | 2965 | 0.2 | 50.55 |
| Previous 28 | 28 | 13 | 1184 | 1.1 | 37.63 |

## Top 30 observed queries

| Query | Clicks | Impressions | Position | Intent |
| --- | --- | --- | --- | --- |
| packers and movers near me | 2 | 408 | 13.35 | Nearby |
| packers and movers in bokaro | 0 | 96 | 50.09 | General location/service |
| packers and movers in durgapur | 1 | 51 | 65.9 | General location/service |
| packers and movers in begusarai | 0 | 41 | 75.73 | General location/service |
| packers and movers in katihar | 0 | 36 | 71.83 | General location/service |
| packers and movers in muzaffarpur | 0 | 35 | 72.2 | General location/service |
| packers and movers in bhopal | 0 | 35 | 125.54 | General location/service |
| packers and movers in gaya | 1 | 30 | 82.6 | General location/service |
| interstate moving pricing | 0 | 30 | 4.6 | Price |
| movers and packers near me | 0 | 30 | 20.5 | Nearby |
| movers and packers in patna boring road | 0 | 27 | 37.07 | General location/service |
| packers and movers patna gola road | 0 | 26 | 25.77 | General location/service |
| packers and movers in indore | 0 | 26 | 95.27 | General location/service |
| packers and movers in samastipur | 0 | 25 | 74.64 | General location/service |
| packers and movers charges in burdwan | 0 | 24 | 44.58 | Price |
| packers and movers in burdwan rates | 0 | 24 | 57.67 | Price |
| packers and movers asansol | 0 | 24 | 63.29 | General location/service |
| best packers and movers in durgapur | 0 | 24 | 67.62 | General location/service |
| packers and movers from kolkata to patna | 0 | 24 | 75.58 | City-to-city |
| packers and movers charges in durgapur | 0 | 24 | 78.38 | Price |
| movers and packers in chennai | 0 | 22 | 80.05 | General location/service |
| packers and movers in chandigarh | 0 | 22 | 103.86 | General location/service |
| packers and movers in hyderabad | 0 | 20 | 74.05 | General location/service |
| packers and movers in bhagalpur | 0 | 20 | 75.3 | General location/service |
| packers and movers in durgapur rates | 0 | 20 | 76 | Price |
| packers movers in asansol | 0 | 19 | 61.42 | General location/service |
| packers and movers bhopal | 0 | 19 | 116.05 | General location/service |
| rudra packers and movers | 1 | 18 | 15.61 | Brand |
| packers and movers in burdwan | 0 | 18 | 30.67 | General location/service |
| packers and movers from kolkata to siliguri | 0 | 18 | 90.17 | City-to-city |

## Search Console RE2 filters

Apply each independently under Query → Custom (regex) → Matches regex. Prefix uses case-insensitive RE2 syntax; no lookarounds or backreferences. These filters can overlap even though the summary buckets do not.

- **Brand:** `(?i)\b(?:om\s*rudra|rudra)\b`
- **Nearby:** `(?i)\b(?:near\s+me|nearby|near\s+by)\b`
- **Price:** `(?i)\b(?:charges?|costs?|prices?|pricing|rates?|cheap|affordable|budget|quotation|quotes?)\b`
- **City-to-city:** `(?i)\bfrom\b.*\bto\b|\bto\s+(?:patna|delhi|kolkata|ranchi|mumbai|bangalore|bengaluru|siliguri)\b`
- **Vehicle:** `(?i)\b(?:cars?|bikes?|vehicles?|scooters?|two[ -]?wheelers?)\b`
- **Home:** `(?i)\b(?:home|house|household|bhk|residential|furniture)\b`
- **Office:** `(?i)\b(?:office|commercial|corporate)\b`
- **Storage:** `(?i)\b(?:storage|warehouse|warehousing)\b`
