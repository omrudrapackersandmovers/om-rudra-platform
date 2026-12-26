// Loaded by the generated Workbox worker. Private API responses are never cached.
const allowedPath = path => /^\/leads(?:\/[1-9]\d*)?$/.test(path) || ["/support", "/app"].includes(path);
self.addEventListener("push", event => {
  event.waitUntil((async () => {
    let data = {};
    try { data = event.data?.json() || {}; } catch { /* Still show a useful generic alert. */ }
    const path = typeof data.url === "string" && allowedPath(data.url) ? data.url : "/app";
    const titles = ["New moving enquiry", "New contact enquiry", "Notifications are ready"];
    const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    const visible = windows.find(window => window.visibilityState === "visible" && window.focused) || windows.find(window => window.visibilityState === "visible");
    await self.registration.showNotification(titles.includes(data.title) ? data.title : "Om Rudra Admin", {
      body: data.title === "Notifications are ready" ? "This device can receive Om Rudra alerts." : "Open Om Rudra Admin to review and follow up.",
      icon: "/brand/symbol-red-192.png", badge: "/brand/symbol-red-192.png",
      tag: /^(lead|support|test)-\d+$/.test(data.tag || "") ? data.tag : "om-rudra-activity",
      // Foreground app handles its optional ping; background uses system sound.
      silent: Boolean(visible),
      data: { path },
    });
    for (const window of windows) window.postMessage({ type: "ADMIN_PUSH_RECEIVED", playSound: window.id === visible?.id });
    if (!windows.length && self.navigator?.setAppBadge) await self.navigator.setAppBadge().catch(() => {});
  })());
});
self.addEventListener("notificationclick", event => {
  event.notification.close();
  event.waitUntil((async () => {
    const path = allowedPath(event.notification.data?.path) ? event.notification.data.path : "/app";
    const target = new URL(path, self.location.origin).href;
    const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    const current = windows.find(window => new URL(window.url).origin === self.location.origin);
    if (current) { await current.navigate(target); await current.focus(); }
    else await self.clients.openWindow(target);
    if (self.navigator?.clearAppBadge) await self.navigator.clearAppBadge().catch(() => {});
  })());
});
self.addEventListener("message", event => {
  if (event.data?.type === "CLEAR_ADMIN_ALERTS") event.waitUntil((async () => {
    for (const notification of await self.registration.getNotifications()) notification.close();
    if (self.navigator?.clearAppBadge) await self.navigator.clearAppBadge().catch(() => {});
  })());
});
