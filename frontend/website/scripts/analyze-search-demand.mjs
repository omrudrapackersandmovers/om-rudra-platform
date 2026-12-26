import { readFile, writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

// Offline analysis of the user's Search Console CSV export. No customer data or API calls.
const defaultDirectory = fileURLToPath(new URL("../../../docs/seo-evidence/2026-12-26/", import.meta.url));
const directory = path.resolve(process.argv[2] || defaultDirectory);
function csv(text) {
  const rows = []; let row = [], value = "", quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '"') { if (quoted && text[i + 1] === '"') { value += '"'; i++; } else quoted = !quoted; }
    else if (c === ',' && !quoted) { row.push(value); value = ""; }
    else if (c === '\n' && !quoted) { row.push(value.replace(/\r$/, "")); rows.push(row); row = []; value = ""; }
    else value += c;
  }
  if (value || row.length) { row.push(value.replace(/\r$/, "")); rows.push(row); }
  const headers = rows.shift().map(v => v.replace(/^\uFEFF/, ""));
  return rows.filter(r => r.some(Boolean)).map(r => Object.fromEntries(headers.map((h, i) => [h, r[i] || ""])));
}
const read = async name => csv(await readFile(path.join(directory, name), "utf8"));
const metrics = row => ({ clicks: Number(row.Clicks), impressions: Number(row.Impressions), position: Number(row.Position) });
const rules = [
  ["Brand", "\\b(?:om\\s*rudra|rudra)\\b"],
  ["Nearby", "\\b(?:near\\s+me|nearby|near\\s+by)\\b"],
  ["Price", "\\b(?:charges?|costs?|prices?|pricing|rates?|cheap|affordable|budget|quotation|quotes?)\\b"],
  ["City-to-city", "\\bfrom\\b.*\\bto\\b|\\bto\\s+(?:patna|delhi|kolkata|ranchi|mumbai|bangalore|bengaluru|siliguri)\\b"],
  ["Vehicle", "\\b(?:cars?|bikes?|vehicles?|scooters?|two[ -]?wheelers?)\\b"],
  ["Home", "\\b(?:home|house|household|bhk|residential|furniture)\\b"],
  ["Office", "\\b(?:office|commercial|corporate)\\b"],
  ["Storage", "\\b(?:storage|warehouse|warehousing)\\b"],
];
const queries = (await read("Queries.csv")).map(row => {
  const query = row["Top queries"].trim();
  const tags = rules.filter(([, pattern]) => new RegExp(pattern, "i").test(query)).map(([name]) => name);
  return { query, ...metrics(row), intent: tags[0] || "General location/service", tags };
});
function aggregate(items) {
  const clicks = items.reduce((sum, r) => sum + r.clicks, 0);
  const impressions = items.reduce((sum, r) => sum + r.impressions, 0);
  return { rows: items.length, clicks, impressions, ctr: impressions ? +(clicks / impressions * 100).toFixed(2) : 0,
    position: impressions && items.every(r => Number.isFinite(r.position)) ? +(items.reduce((s, r) => s + r.position * r.impressions, 0) / impressions).toFixed(2) : null };
}
const groups = [...rules.map(([name]) => name), "General location/service"].map(intent => ({ intent, ...aggregate(queries.filter(r => r.intent === intent)) }));
const top = [...queries].sort((a, b) => b.impressions - a.impressions);
const opportunities = top.filter(r => r.impressions >= 10 && r.position <= 20 && r.intent !== "Brand");
const chart = (await read("Chart.csv")).map(r => ({ date: r.Date, ...metrics(r) })).sort((a,b) => a.date.localeCompare(b.date));
const lastDay = chart.at(-1)?.date;
const recent = aggregate(chart.slice(-28)), previous = aggregate(chart.slice(-56, -28));
const pages = (await read("Pages.csv")).map(row => ({ page: row["Top pages"], ...metrics(row) })).sort((a,b) => b.impressions - a.impressions);
const report = { generatedFrom: directory, lastDay, queryTotals: aggregate(queries), chartTotals: aggregate(chart), groups, opportunities, recent28Days: recent, preceding28Days: previous, queries: top, pages };
await mkdir(directory, { recursive: true });
await writeFile(path.join(directory, "demand-analysis.json"), JSON.stringify(report, null, 2) + "\n");
const table = (headers, rows) => `| ${headers.join(" | ")} |\n| ${headers.map(() => "---").join(" | ")} |\n${rows.map(row => `| ${row.map(v => String(v).replaceAll("|", "\\|")).join(" | ")} |`).join("\n")}`;
const markdown = `# Search demand analysis\n\nExport ends ${lastDay}. Queries are anonymized/limited by Google: exported query totals must not be treated as the property's full traffic. Regex groups classify existing demand; they do not create demand or improve rankings by themselves. Groups use first-match priority to avoid double counting; all matched tags are retained in JSON. Position means impression-weighted average of exported rows.\n\n## Coverage\n\n${table(["Dataset", "Rows", "Clicks", "Impressions"], [["Query export", queries.length, report.queryTotals.clicks, report.queryTotals.impressions], ["Daily chart", chart.length, report.chartTotals.clicks, report.chartTotals.impressions]])}\n\n## Intent groups\n\n${table(["Intent", "Queries", "Clicks", "Impressions", "CTR %", "Position"], groups.map(r => [r.intent, r.rows, r.clicks, r.impressions, r.ctr, r.position]))}\n\n## Existing visibility opportunities\n\nAt least 10 impressions and average position 20 or better; excludes brand. Small samples remain uncertain.\n\n${table(["Query", "Clicks", "Impressions", "Position", "Intent"], opportunities.map(r => [r.query, r.clicks, r.impressions, r.position, r.intent]))}\n\n## Recent periods\n\nThe latest 28 exported days are compared with the preceding 28 exported days. These are historical baselines, not evidence of this audit's effect.\n\n${table(["Period", "Days", "Clicks", "Impressions", "CTR %", "Position"], [["Latest 28", recent.rows, recent.clicks, recent.impressions, recent.ctr, recent.position], ["Previous 28", previous.rows, previous.clicks, previous.impressions, previous.ctr, previous.position]])}\n\n## Top 30 observed queries\n\n${table(["Query", "Clicks", "Impressions", "Position", "Intent"], top.slice(0,30).map(r => [r.query,r.clicks,r.impressions,r.position,r.intent]))}\n\n## Search Console RE2 filters\n\nApply each independently under Query → Custom (regex) → Matches regex. Prefix uses case-insensitive RE2 syntax; no lookarounds or backreferences. These filters can overlap even though the summary buckets do not.\n\n${rules.map(([name, pattern]) => `- **${name}:** \`(?i)${pattern}\``).join("\n")}\n`;
await writeFile(path.join(directory, "demand-analysis.md"), markdown);
console.log(JSON.stringify({ coverage: report.queryTotals, chart: report.chartTotals, groups, opportunities, recent28Days: recent, preceding28Days: previous }, null, 2));
