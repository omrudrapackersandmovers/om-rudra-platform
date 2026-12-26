import { registerSW } from "virtual:pwa-register";
import { useSyncExternalStore } from "react";

const UPDATE_CHECK_INTERVAL_MS = 5 * 60 * 1000;

const listeners = new Set();
const standalone = () => window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
let state = {
  online: navigator.onLine,
  installed: standalone(),
  canInstall: false,
  updateAvailable: false,
  updating: false,
  checkingUpdate: false,
  offlineReady: false,
};
let installEvent, updateWorker, swRegistration;
function change(next) { state = { ...state, ...next }; for (const listener of listeners) listener(); }
const subscribe = listener => { listeners.add(listener); return () => listeners.delete(listener); };
const snapshot = () => state;
export const usePwa = () => useSyncExternalStore(subscribe, snapshot, snapshot);

export async function checkForAppUpdate() {
  if (!swRegistration || !navigator.onLine) return false;
  change({ checkingUpdate: true });
  try {
    await swRegistration.update();
    if (swRegistration.waiting) {
      change({ updateAvailable: true });
      return true;
    }
    return state.updateAvailable;
  } catch {
    return false;
  } finally {
    change({ checkingUpdate: false });
  }
}

export function initializePwa() {
  window.addEventListener("beforeinstallprompt", event => { event.preventDefault(); installEvent = event; change({ canInstall: true }); });
  window.addEventListener("appinstalled", () => { installEvent = null; change({ installed: true, canInstall: false }); });
  window.addEventListener("online", () => {
    change({ online: true });
    void swRegistration?.update().catch(() => {});
  });
  window.addEventListener("offline", () => change({ online: false }));
  window.matchMedia("(display-mode: standalone)").addEventListener("change", () => change({ installed: standalone() }));
  if (import.meta.env.PROD && "serviceWorker" in navigator) {
    updateWorker = registerSW({
      immediate: true,
      onNeedRefresh: () => change({ updateAvailable: true, updating: false }),
      onOfflineReady: () => change({ offlineReady: true }),
      onRegistered: registration => {
        swRegistration = registration;
        const triggerCheck = () => {
          if (document.visibilityState === "visible" && navigator.onLine) {
            void registration?.update().catch(() => {});
          }
        };
        // Recheck when returning to the app or periodically while open, without interrupting work.
        window.addEventListener("focus", triggerCheck);
        document.addEventListener("visibilitychange", triggerCheck);
        window.setInterval(triggerCheck, UPDATE_CHECK_INTERVAL_MS);
      },
      onRegisterError: () => { /* The online application remains usable. */ },
    });
  }
}
export async function installApp() {
  if (!installEvent) return false;
  const event = installEvent;
  await event.prompt();
  const result = await event.userChoice;
  installEvent = null;
  change({ canInstall: false });
  return result.outcome === "accepted";
}
export const applyAppUpdate = async () => {
  if (!updateWorker || state.updating) return;
  change({ updating: true });
  try {
    await updateWorker(true);
  } catch {
    change({ updating: false });
  }
};
export const isIos = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
