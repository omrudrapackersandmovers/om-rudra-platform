import { Hono } from "hono";
import { z } from "zod";
import { AdminPayload, Bindings } from "../types";
import { allowedPushEndpoint, drainPushOutbox, pushConfigured } from "../services/push.service";

export const pushRouter = new Hono<{ Bindings: Bindings }>();
const subscriptionSchema = z.object({
  subscription: z.object({
    endpoint: z.string().max(4096).refine(allowedPushEndpoint),
    keys: z.object({ p256dh: z.string().regex(/^[A-Za-z0-9_-]{87}$/), auth: z.string().regex(/^[A-Za-z0-9_-]{22}$/) }),
  }),
  leads: z.boolean().default(true), support: z.boolean().default(true),
});
const endpointSchema = z.object({ endpoint: z.string().max(4096).refine(allowedPushEndpoint) });
const identity = (c: { get: (key: never) => unknown }) => c.get("admin" as never) as AdminPayload & { exp?: number };
pushRouter.use("*", async (c, next) => { c.header("Cache-Control", "no-store"); await next(); });
pushRouter.get("/config", c => c.json({ configured: pushConfigured(c.env), publicKey: pushConfigured(c.env) ? c.env.VAPID_PUBLIC_KEY : null }));
pushRouter.post("/status", async c => {
  const input = endpointSchema.safeParse(await c.req.json().catch(() => null));
  if (!input.success) return c.json({ error: "Invalid device subscription." }, 400);
  const device = await c.env.DB.prepare("SELECT wants_leads,wants_support,expires_at FROM push_subscriptions WHERE endpoint=? AND admin_id=? AND expires_at>unixepoch()")
    .bind(input.data.endpoint, identity(c).id).first();
  return c.json({ subscribed: Boolean(device), device });
});
pushRouter.put("/subscriptions", async c => {
  if (!pushConfigured(c.env)) return c.json({ error: "Notifications are not configured yet." }, 503);
  const input = subscriptionSchema.safeParse(await c.req.json().catch(() => null));
  if (!input.success) return c.json({ error: "Invalid device subscription." }, 400);
  const admin = identity(c), { subscription, leads, support } = input.data;
  const now = Math.floor(Date.now() / 1000);
  const expires = Math.min(admin.exp || now + 86400, now + 30 * 86400);
  const count = await c.env.DB.prepare("SELECT COUNT(*) AS count FROM push_subscriptions WHERE admin_id=? AND endpoint<>?").bind(admin.id, subscription.endpoint).first<{ count: number }>();
  if ((count?.count || 0) >= 20) return c.json({ error: "Too many registered devices. Disable notifications on an older device first." }, 429);
  const saved = await c.env.DB.prepare(`INSERT INTO push_subscriptions(admin_id,endpoint,p256dh,auth,wants_leads,wants_support,expires_at)
    VALUES(?,?,?,?,?,?,?) ON CONFLICT(endpoint) DO UPDATE SET admin_id=excluded.admin_id,p256dh=excluded.p256dh,auth=excluded.auth,
    wants_leads=excluded.wants_leads,wants_support=excluded.wants_support,expires_at=excluded.expires_at,last_seen=unixepoch()
    WHERE push_subscriptions.admin_id=excluded.admin_id OR (push_subscriptions.p256dh=excluded.p256dh AND push_subscriptions.auth=excluded.auth) RETURNING id`)
    .bind(admin.id, subscription.endpoint, subscription.keys.p256dh, subscription.keys.auth, leads ? 1 : 0, support ? 1 : 0, expires).first();
  if (!saved) return c.json({ error: "This device could not be registered. Disable its notifications and try again." }, 409);
  return c.json({ success: true, expiresAt: expires });
});
pushRouter.post("/unsubscribe", async c => {
  const input = endpointSchema.safeParse(await c.req.json().catch(() => null));
  if (!input.success) return c.json({ error: "Invalid device subscription." }, 400);
  await c.env.DB.prepare("DELETE FROM push_subscriptions WHERE endpoint=? AND admin_id=?").bind(input.data.endpoint, identity(c).id).run();
  return c.json({ success: true });
});
pushRouter.post("/test", async c => {
  if (!pushConfigured(c.env)) return c.json({ error: "Notifications are not configured yet." }, 503);
  const input = endpointSchema.safeParse(await c.req.json().catch(() => null));
  if (!input.success) return c.json({ error: "Invalid device subscription." }, 400);
  const device = await c.env.DB.prepare("SELECT id FROM push_subscriptions WHERE endpoint=? AND admin_id=? AND expires_at>unixepoch()")
    .bind(input.data.endpoint, identity(c).id).first<{ id: number }>();
  if (!device) return c.json({ error: "Enable notifications on this device first." }, 404);
  const recent = await c.env.DB.prepare("SELECT id FROM push_outbox WHERE subscription_id=? AND kind='test' AND created_at>unixepoch()-60").bind(device.id).first();
  if (recent) return c.json({ error: "Wait a minute before sending another test." }, 429);
  await c.env.DB.prepare("INSERT INTO push_outbox(subscription_id,event_key,kind,entity_id) VALUES(?,?,'test',0)").bind(device.id, `test:${crypto.randomUUID()}`).run();
  c.executionCtx.waitUntil(drainPushOutbox(c.env).catch(() => console.error("push_dispatch_failed")));
  return c.json({ success: true, message: "Test notification queued for this device." }, 202);
});
