import { useEffect, useState } from "react";
import { Link } from "react-router";
import { RefreshCw, WifiOff, X } from "lucide-react";
import { useDispatch } from "react-redux";
import { baseApiSlice } from "../store/apiSlices/baseApiSlice";
import { applyAppUpdate, usePwa } from "./runtime";
import { alertSoundEnabled, playAlertSound, prepareAlertSound } from "./sound";

export default function AppExperience() {
  const { online, updateAvailable, updating } = usePwa();
  const [dismissedUpdate, setDismissedUpdate] = useState(false);
  const dispatch = useDispatch();
  useEffect(() => {
    const refresh = () => dispatch(baseApiSlice.util.invalidateTags(["Leads", "Support", "Customers"]));
    const receive = event => {
      if (event.data?.type !== "ADMIN_PUSH_RECEIVED") return;
      refresh();
      if (document.visibilityState === "visible" && event.data.playSound !== false) void playAlertSound().catch(() => {});
    };
    const unlockSound = () => { if (alertSoundEnabled()) void prepareAlertSound(); };
    window.addEventListener("pointerdown", unlockSound, { once: true });
    window.addEventListener("keydown", unlockSound, { once: true });
    navigator.serviceWorker?.addEventListener("message", receive);
    window.addEventListener("online", refresh);
    window.addEventListener("focus", refresh);
    navigator.clearAppBadge?.().catch(() => {});
    return () => { navigator.serviceWorker?.removeEventListener("message", receive); window.removeEventListener("online", refresh); window.removeEventListener("focus", refresh); window.removeEventListener("pointerdown", unlockSound); window.removeEventListener("keydown", unlockSound); };
  }, [dispatch]);

  const showUpdate = updateAvailable && !dismissedUpdate;
  if (online && !showUpdate) return null;

  return <div className="app-status-strip" role="status" aria-live="polite">
    {!online ? (
      <>
        <WifiOff size={16} />
        <span>You’re offline. Changes need a connection; displayed information may be out of date.</span>
        <Link to="/app">App status</Link>
      </>
    ) : (
      <>
        <RefreshCw size={16} className={updating ? "animate-spin" : ""} />
        <span>A new version of the admin panel is ready.</span>
        <div className="flex items-center gap-1.5 ml-auto">
          <button type="button" onClick={applyAppUpdate} disabled={updating}>
            {updating ? "Updating…" : "Update app"}
          </button>
          {!updating && (
            <button
              type="button"
              onClick={() => setDismissedUpdate(true)}
              aria-label="Dismiss update prompt"
              className="!bg-transparent !text-current opacity-70 hover:opacity-100 !px-1.5"
              title="Remind me later"
            >
              <X size={14} />
            </button>
          )}
        </div>
      </>
    )}
  </div>;
}
