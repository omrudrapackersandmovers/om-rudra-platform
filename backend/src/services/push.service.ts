import { generateRequestDetails } from "web-push";
import { Bindings } from "../types";

export function allowedPushEndpoint(value: string): boolean {
  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase();
    return url.protocol === "https:" && !url.username && !url.password && !url.hash && (!url.port || url.port === "443") &&
      (host === "fcm.googleapis.com" || host === "updates.push.services.mozilla.com" ||
       host === "web.push.apple.com" || host.endsWith(".push.apple.com") || host.endsWith(".notify.windows.com"));
  } catch { return false; }
}
export const pushConfigured = (env: Bindings) => Boolean(env.VAPID_PUBLIC_KEY && env.VAPID_PRIVATE_KEY);

type Delivery = { id: number; subscription_id: number; kind: "lead" | "support" | "test"; entity_id: number; attempts: number; endpoint: string; p256dh: string; auth: string; expires_at: number };
export function pushMessage(kind: Delivery["kind"], id: number) {
  // Lock screens must never disclose customer names, contact details or addresses.
  return {
    title: kind === "test" ? "Notifications are ready" : kind === "support" ? "New contact enquiry" : "New moving enquiry",
    body: kind === "test" ? "This device can receive Om Rudra alerts." : "Open Om Rudra Admin to review and follow up.",
    url: kind === "support" ? "/support" : kind === "lead" ? `/leads/${id}` : "/app",
    tag: `${kind}-${id}`,
  };
}

export async function drainPushOutbox(env: Bindings, limit = 12) {
  if (!pushConfigured(env)) return;
  const now = Math.floor(Date.now() / 1000);
  const rows = await env.DB.prepare(`SELECT o.id,o.subscription_id,o.kind,o.entity_id,o.attempts,s.endpoint,s.p256dh,s.auth,s.expires_at
    FROM push_outbox o JOIN push_subscriptions s ON s.id=o.subscription_id
    WHERE (o.status='queued' AND o.next_attempt<=?) OR (o.status='sending' AND o.lease_until<?)
    ORDER BY o.id LIMIT ?`).bind(now, now, Math.min(24, limit)).all<Delivery>();
  for (let i = 0; i < rows.results.length; i += 4) {
    await Promise.all(rows.results.slice(i, i + 4).map(async row => {
      const lease = crypto.randomUUID();
      const claim = await env.DB.prepare(`UPDATE push_outbox SET status='sending',lease_token=?,lease_until=?,attempts=attempts+1
        WHERE id=? AND ((status='queued' AND next_attempt<=?) OR (status='sending' AND lease_until<?)) RETURNING attempts`)
        .bind(lease, now + 60, row.id, now, now).first<{ attempts: number }>();
      if (!claim) return;
      const finish = (status: string, error: string | null, delay = 0) => env.DB.prepare(`UPDATE push_outbox
        SET status=?,last_error=?,next_attempt=?,lease_token=NULL,lease_until=NULL,accepted_at=CASE WHEN ?='accepted' THEN unixepoch() ELSE accepted_at END
        WHERE id=? AND lease_token=?`).bind(status, error, now + delay, status, row.id, lease).run();
      if (row.expires_at <= now || !allowedPushEndpoint(row.endpoint)) {
        await env.DB.prepare("DELETE FROM push_subscriptions WHERE id=?").bind(row.subscription_id).run(); return;
      }
      try {
        const details = generateRequestDetails({ endpoint: row.endpoint, keys: { p256dh: row.p256dh, auth: row.auth } }, JSON.stringify(pushMessage(row.kind, row.entity_id)), {
          vapidDetails: { subject: "mailto:hello@omrudrapackersandmovers.com", publicKey: env.VAPID_PUBLIC_KEY!, privateKey: env.VAPID_PRIVATE_KEY! },
          TTL: 3600, urgency: "high", contentEncoding: "aes128gcm",
        });
        const response = await fetch(details.endpoint, { method: "POST", headers: details.headers, body: new Uint8Array(details.body!), redirect: "error", signal: AbortSignal.timeout(8000) });
        if (response.ok) { await finish("accepted", null); return; }
        if (response.status === 404 || response.status === 410) {
          await env.DB.prepare("DELETE FROM push_subscriptions WHERE id=?").bind(row.subscription_id).run(); return;
        }
        const retryable = response.status === 429 || response.status >= 500;
        const retryAfter = Number(response.headers.get("Retry-After"));
        const delay = Math.max(60, Math.min(3600, Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter : 30 * 2 ** claim.attempts));
        await finish(retryable && claim.attempts < 5 ? "queued" : "failed", `push_http_${response.status}`, delay);
      } catch {
        await finish(claim.attempts < 5 ? "queued" : "failed", "push_delivery_failed", Math.min(3600, 60 * 2 ** claim.attempts));
      }
    }));
  }
}

export async function maintainPushOutbox(env: Bindings) {
  await env.DB.prepare("DELETE FROM push_subscriptions WHERE expires_at<unixepoch()").run();
  // Old alerts are not useful on a newly reconnected device.
  await env.DB.prepare("DELETE FROM push_outbox WHERE created_at<unixepoch()-86400 AND status IN ('queued','sending')").run();
  await drainPushOutbox(env);
  await env.DB.prepare("DELETE FROM push_outbox WHERE created_at<unixepoch()-604800").run();
}
