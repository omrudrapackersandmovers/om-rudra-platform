import assert from "node:assert/strict";
import { readFileSync, readdirSync, writeFileSync, unlinkSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { randomBytes } from "node:crypto";
import { build } from "esbuild";
import ts from "typescript";
import { generateRequestDetails, generateVAPIDKeys } from "web-push";
import { sign } from "hono/jwt";

const db = new DatabaseSync(":memory:");
db.exec("PRAGMA foreign_keys=ON");
for (const file of readdirSync("drizzle").filter(name => /^\d+.*\.sql$/.test(name)).sort()) db.exec(readFileSync(`drizzle/${file}`, "utf8"));
db.exec("INSERT INTO admins(id,username,password_hash,salt) VALUES(1,'push-test-one','test','test'),(2,'push-test-two','test','test')");
const sql = (query, ...values) => db.prepare(query).run(...values);
const lead = (type = "Home shifting", source = "website") => Number(sql(`INSERT INTO leads(name,phone,email,moving_from,moving_to,move_type,service,timeline,support_source)
  VALUES('Test customer','9876543210','test@example.invalid','Patna','Ranchi',?,'Home shifting','Next week',?)`, type, source).lastInsertRowid);
const rows = () => db.prepare("SELECT * FROM push_outbox ORDER BY id").all();
const d1 = { prepare(query) { let values = []; return { bind(...params) { values = params; return this; }, async all() { return { results: db.prepare(query).all(...values) }; }, async first() { return db.prepare(query).get(...values) || null; }, async run() { const result = db.prepare(query).run(...values); return { meta: { changes: result.changes } }; } }; } };
const vapid = generateVAPIDKeys();
const env = { DB: d1, VAPID_PUBLIC_KEY: vapid.publicKey, VAPID_PRIVATE_KEY: vapid.privateKey, JWT_SECRET: "local-push-tests-only-not-a-production-key", ENVIRONMENT: "development" };
const subscription = label => ({ endpoint: `https://fcm.googleapis.com/fcm/send/${label}`, keys: { p256dh: generateVAPIDKeys().publicKey, auth: randomBytes(16).toString("base64url") } });
const a = subscription("one"), b = subscription("two"), expired = subscription("expired");
const device = (owner, sub, leads = 1, support = 1, until = Math.floor(Date.now()/1000) + 3600) => Number(sql("INSERT INTO push_subscriptions(admin_id,endpoint,p256dh,auth,wants_leads,wants_support,expires_at) VALUES(?,?,?,?,?,?,?)", owner, sub.endpoint, sub.keys.p256dh, sub.keys.auth, leads, support, until).lastInsertRowid);
lead(); assert.equal(rows().length, 0, "No subscribers means no historic backlog");
const aid = device(1, a, 1, 0), bid = device(2, b, 0, 1); device(1, expired, 1, 1, 1);
const leadId = lead(); lead("Contact enquiry"); lead("Home shifting", "sample");
assert.deepEqual(rows().map(row=>[row.subscription_id,row.kind]), [[aid,"lead"],[bid,"support"]], "Only selected categories and active devices");
sql("UPDATE leads SET status='contacted' WHERE id=?", leadId); assert.equal(rows().length, 2, "Status changes do not produce new-enquiry noise");
db.exec("BEGIN"); lead(); db.exec("ROLLBACK"); assert.equal(rows().length, 2, "Queue rolls back atomically with the enquiry");

let sends = 0, reply = 201;
const fakeFetch = async (url, options) => {
  sends++;
  assert(url.startsWith("https://fcm.googleapis.com/"));
  assert.equal(options.redirect, "error");
  assert(options.headers.Authorization || options.headers.authorization);
  assert(options.body instanceof Uint8Array && options.body.length > 0, "Use real standard-library Web Push encryption");
  return new Response(null, { status: reply });
};
const source = readFileSync("src/services/push.service.ts", "utf8").replace(/^import .*;\r?\n/gm, "").replace(/export /g, "");
const js = ts.transpile(source, { target: ts.ScriptTarget.ES2022 });
const service = new Function("generateRequestDetails", "fetch", js + ";return {drainPushOutbox,maintainPushOutbox,allowedPushEndpoint,pushMessage};")(generateRequestDetails, fakeFetch);
assert(service.allowedPushEndpoint(a.endpoint));
for (const endpoint of ["http://fcm.googleapis.com/x", "https://localhost/x", "https://127.0.0.1/x", "https://fcm.googleapis.com.evil.invalid/x", "https://user:password@fcm.googleapis.com/x", "https://example.invalid/x", "https://fcm.googleapis.com:8443/x"]) assert(!service.allowedPushEndpoint(endpoint), "Reject non-provider/credentialed endpoints");
assert(!JSON.stringify(service.pushMessage("lead", leadId)).includes("Test customer"), "No customer details in alerts");
await Promise.all([service.drainPushOutbox(env), service.drainPushOutbox(env)]);
assert.equal(sends, 2, "Concurrent workers claim distinct deliveries");
assert(rows().every(row=>row.status === "accepted"));
lead(); reply = 503; await service.drainPushOutbox(env); assert.equal(rows().at(-1).status, "queued");
sql("UPDATE push_outbox SET next_attempt=0 WHERE status='queued'"); reply = 201; await service.drainPushOutbox(env); assert.equal(rows().at(-1).status, "accepted");
lead(); reply = 410; await service.drainPushOutbox(env); assert.equal(db.prepare("SELECT id FROM push_subscriptions WHERE id=?").get(aid), undefined, "Gone push endpoints are removed with pending deliveries");
assert(!rows().some(row=>row.subscription_id === aid));

// Test the real protected router without external delivery or production data.
const runtime = ".push-test-runtime.mjs";
try {
  await build({ stdin: { contents: 'import {Hono} from "hono";import {authMiddleware} from "./src/middlewares/auth.ts";import {pushRouter} from "./src/routes/push.routes.ts";const app=new Hono();app.use("*",authMiddleware);app.route("/push",pushRouter);export default app;', resolveDir: process.cwd() }, bundle: true, packages: "external", platform: "node", format: "esm", outfile: runtime, logLevel: "silent" });
  const { default: app } = await import(`../${runtime}`);
  const token = await sign({ id: 1, username: "push-test-one", exp: Math.floor(Date.now()/1000)+3600 }, env.JWT_SECRET);
  const request = (path, method = "GET", body, auth = true) => app.request(`https://local.invalid/push${path}`, { method, headers: { "Content-Type": "application/json", ...(auth ? { Authorization: `Bearer ${token}` } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) }, env);
  assert.equal((await request("/config", "GET", null, false)).status, 401);
  const config = await request("/config"); assert.equal(config.status, 200); assert.equal(config.headers.get("cache-control"), "no-store"); assert.equal((await config.json()).publicKey, vapid.publicKey);
  assert.equal((await request("/subscriptions", "PUT", { subscription: { ...a, endpoint: "https://127.0.0.1/x" } })).status, 400);
  assert.equal((await request("/subscriptions", "PUT", { subscription: a, leads: true, support: false })).status, 200);
  const saved = db.prepare("SELECT * FROM push_subscriptions WHERE endpoint=?").get(a.endpoint); assert(saved.expires_at <= Math.floor(Date.now()/1000)+3600);
  const status = await (await request("/status", "POST", { endpoint: a.endpoint })).json(); assert(status.subscribed);
  assert.equal((await request("/test", "POST", { endpoint: b.endpoint })).status, 404, "Cannot test another admin's device");
  await request("/unsubscribe", "POST", { endpoint: b.endpoint }); assert(db.prepare("SELECT id FROM push_subscriptions WHERE endpoint=?").get(b.endpoint), "Cannot remove another admin's device");
  await request("/unsubscribe", "POST", { endpoint: a.endpoint }); assert(!db.prepare("SELECT id FROM push_subscriptions WHERE endpoint=?").get(a.endpoint));
} finally { try { unlinkSync(runtime); } catch {} db.close(); }
console.log("Push checks passed: transactional opt-in routing, session expiry, privacy, endpoint validation, real encrypted requests, concurrency, retries, stale cleanup, authentication and device ownership.");
