import { api, API_BASE_URL } from "../util/api";

export const supportsPush = () => window.isSecureContext && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
export async function currentPushSubscription() {
  if (!("serviceWorker" in navigator)) return null;
  const registration = await navigator.serviceWorker.getRegistration();
  return registration?.pushManager.getSubscription() || null;
}
function applicationKey(value) {
  const binary = atob(value.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(value.length / 4) * 4, "="));
  return Uint8Array.from(binary, letter => letter.charCodeAt(0));
}
export async function enablePush(publicKey, preferences) {
  // Called from an explicit button click; permission is requested before other async work.
  const permission = await Notification.requestPermission();
  if (permission !== "granted") throw new Error("Notifications were not allowed. You can enable them in this browser's site settings.");
  const registration = await Promise.race([navigator.serviceWorker.ready, new Promise((_, reject) => setTimeout(() => reject(new Error("The app is not ready yet. Reload and try again.")), 12000))]);
  let subscription = await registration.pushManager.getSubscription();
  const existingKey = subscription?.options.applicationServerKey;
  if (existingKey && Array.from(new Uint8Array(existingKey)).join(",") !== Array.from(applicationKey(publicKey)).join(",")) {
    await subscription.unsubscribe(); subscription = null;
  }
  let created = false;
  if (!subscription) { subscription = await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: applicationKey(publicKey) }); created = true; }
  try { await api.put("/push/subscriptions", { subscription: subscription.toJSON(), ...preferences }); }
  catch (error) { if (created) await subscription.unsubscribe().catch(() => {}); throw error; }
  return subscription;
}
export async function disablePush() {
  const subscription = await currentPushSubscription();
  if (!subscription) return;
  // Remove server delivery first; a failure is visible so the user can retry.
  await api.post("/push/unsubscribe", { endpoint: subscription.endpoint });
  await subscription.unsubscribe();
}
export async function detachPushOnLogout(token) {
  try {
    const subscription = await currentPushSubscription();
    if (!subscription) return;
    const request = fetch(`${API_BASE_URL}/push/unsubscribe`, {
      method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ endpoint: subscription.endpoint }), signal: AbortSignal.timeout(5000), keepalive: true,
    }).catch(() => {});
    await subscription.unsubscribe().catch(() => {});
    await request;
    const registration = await navigator.serviceWorker.getRegistration();
    registration?.active?.postMessage({ type: "CLEAR_ADMIN_ALERTS" });
  } catch { /* Expired server subscriptions also stop at the session expiry. */ }
}
