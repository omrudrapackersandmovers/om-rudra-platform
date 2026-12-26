import { useEffect, useState } from "react";
import { Bell, BellOff, Check, Download, Smartphone, ShieldCheck, Send, RefreshCw, Volume2 } from "lucide-react";
import { api } from "../util/api";
import { currentPushSubscription, disablePush, enablePush, supportsPush } from "./pushClient";
import { installApp, isIos, usePwa, applyAppUpdate, checkForAppUpdate } from "./runtime";
import { alertSoundEnabled, setAlertSoundEnabled, playAlertSound, prepareAlertSound } from "./sound";

export default function AppSettings() {
  const pwa = usePwa();
  const [config, setConfig] = useState(null);
  const [subscribed, setSubscribed] = useState(false);
  const [preferences, setPreferences] = useState({ leads: true, support: true });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [sound, setSound] = useState(alertSoundEnabled);
  const supported = supportsPush();
  const needsInstall = isIos() && !pwa.installed;
  const blocked = supported && Notification.permission === "denied";
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const settings = await api.get("/push/config");
        if (!active) return;
        setConfig(settings);
        const subscription = await currentPushSubscription();
        if (subscription) {
          const result = await api.post("/push/status", { endpoint: subscription.endpoint });
          if (active) {
            setSubscribed(result.subscribed);
            if (result.device) setPreferences({ leads: Boolean(result.device.wants_leads), support: Boolean(result.device.wants_support) });
          }
        }
      } catch (failure) { if (active) setError(failure.message || "Could not check notification settings. Try again when connected."); }
    })();
    return () => { active = false; };
  }, []);
  const run = async action => {
    setBusy(true); setError(""); setMessage("");
    try { await action(); } catch (failure) { setError(failure.message || "Could not update this device. Try again."); } finally { setBusy(false); }
  };
  const enable = () => run(async () => { await enablePush(config.publicKey, preferences); setSubscribed(true); setMessage("Notifications enabled on this device."); });
  const save = () => run(async () => {
    const subscription = await currentPushSubscription();
    if (!subscription) { setSubscribed(false); throw new Error("Enable notifications again to reconnect this device."); }
    await api.put("/push/subscriptions", { subscription: subscription.toJSON(), ...preferences }); setMessage("Alert preferences saved for this device.");
  });
  return <div className="app-settings-page space-y-6 pb-6">
    <div><p className="text-xs font-semibold uppercase tracking-widest text-brand-600 dark:text-brand-300">Your mobile workspace</p><h1 className="text-2xl sm:text-3xl font-bold tracking-tight mt-2">Om Rudra, on hand.</h1><p className="text-sm text-slate-500 dark:text-slate-400 mt-3 max-w-xl">Install the app for quick access. Choose which enquiries reach this device, even when the app is closed.</p></div>
    <section className="app-setting-card"><div className="app-card-heading"><div className="app-feature-icon"><Smartphone size={24} /></div><div><h2>Install Om Rudra Admin</h2><p>{pwa.installed ? "You’re using the installed app." : "A place on your home screen. One tap to get to work."}</p></div><span className={`app-state-pill ${pwa.installed ? "is-on" : ""}`}>{pwa.installed ? "Installed" : "Ready to install"}</span></div>
      <div className="app-install-preview"><img src="/brand/app-maskable-192.png" alt="Om Rudra app icon" width="64" height="64" /><div><strong>Om Rudra Admin</strong><p>Leads · quotes · daily operations</p></div><span aria-hidden="true" className="app-install-arrow">↗</span></div>
      {pwa.installed ? <p className="app-help"><Check size={16} />The app opens in its own window, with your session protected by sign-in.</p> : pwa.canInstall ? <button className="app-primary-button" onClick={() => run(async () => { await installApp(); })} disabled={busy}><Download size={17} />Install app</button> : <div className="app-install-instructions"><strong>{isIos() ? "On iPhone or iPad" : "Install from your browser"}</strong><p>{isIos() ? "Open this page in Safari, tap Share, then Add to Home Screen. Open Om Rudra Admin from that icon." : "Open your browser menu and choose Install app or Add to Home screen. The install option also appears in the address bar on supported desktop browsers."}</p></div>}
      <div className="flex flex-wrap items-center gap-2.5 mt-4">
        {pwa.updateAvailable ? (
          <button type="button" className="app-primary-button" onClick={applyAppUpdate} disabled={pwa.updating}>
            <RefreshCw size={16} className={pwa.updating ? "animate-spin" : ""} />
            {pwa.updating ? "Updating app…" : "Update app"}
          </button>
        ) : (
          <button
            type="button"
            className="app-secondary-button"
            disabled={pwa.checkingUpdate || !pwa.online}
            onClick={() => run(async () => {
              const found = await checkForAppUpdate();
              setMessage(found ? "A new version is ready. Tap Update app to reload." : "You’re on the latest version.");
            })}
          >
            <RefreshCw size={16} className={pwa.checkingUpdate ? "animate-spin" : ""} />
            {pwa.checkingUpdate ? "Checking…" : "Check for updates"}
          </button>
        )}
      </div>
    </section>
    <section className="app-setting-card"><div className="app-card-heading"><div className="app-feature-icon"><Bell size={24} /></div><div><h2>Enquiry notifications</h2><p>Decide what reaches this phone or computer.</p></div><span className={`app-state-pill ${subscribed ? "is-on" : ""}`}>{subscribed ? "On this device" : "Off"}</span></div>
      <div className="app-alert-preview"><span className="app-alert-logo"><img src="/brand/symbol-red-32.png" alt="" width="24" height="24" /></span><div><p className="app-alert-source">OM RUDRA ADMIN <span>now</span></p><strong>New moving enquiry</strong><p>Open the app to review and follow up.</p></div></div>
      <div className="divide-y divide-slate-100 dark:divide-slate-800">{[["leads", "New moving enquiries", "New quote requests and leads."], ["support", "Contact & support", "New messages from the website or support inbox."]].map(([key, title, description]) => <label key={key} className="app-preference-row"><span><strong>{title}</strong><small>{description}</small></span><input type="checkbox" checked={preferences[key]} disabled={busy} onChange={event => setPreferences(value => ({ ...value, [key]: event.target.checked }))} /></label>)}</div>
      <p className="app-help"><ShieldCheck size={17} />Customer names, phone numbers and addresses stay out of lock-screen alerts.</p>
      <div className="border-t border-slate-100 dark:border-slate-800 mt-5 pt-2"><label className="app-preference-row"><span><strong>Sound while the app is open</strong><small>A short ping for incoming alerts on this device.</small></span><input type="checkbox" checked={sound} onChange={event => { setSound(event.target.checked); setAlertSoundEnabled(event.target.checked); if (event.target.checked) void prepareAlertSound(); }} /></label><button className="app-secondary-button" disabled={!sound} onClick={() => run(async () => { if (!await playAlertSound()) throw new Error("Sound could not play. Check this browser's sound settings and try again."); setMessage("Test sound played on this device."); })}><Volume2 size={16} />Test sound</button><p className="text-xs text-slate-500 dark:text-slate-400 mt-3 leading-relaxed">When the app is closed or in the background, your phone or computer chooses the notification sound. Silent mode, Focus and device notification settings still apply.</p></div>
      {!supported ? <p className="app-notice">Push notifications aren’t available in this browser. Try a supported browser or install the app on your phone.</p> : needsInstall ? <p className="app-notice">On iPhone or iPad, add the app to your Home Screen and open it there before enabling notifications.</p> : blocked ? <p className="app-notice">Notifications are blocked for this site. Allow them in your browser’s site settings, then reload this page.</p> : !config?.configured ? <p className="app-notice">{config ? "Notifications are being set up. You can still use every part of the admin panel." : "Checking notification availability…"}</p> : <div className="flex flex-wrap gap-3 mt-5">{subscribed ? <><button onClick={save} disabled={busy || !pwa.online} className="app-primary-button"><Check size={17} />Save preferences</button><button className="app-secondary-button" disabled={busy || !pwa.online} onClick={() => run(async () => { const subscription = await currentPushSubscription(); if (!subscription) throw new Error("Reconnect notifications first."); await api.post("/push/test", { endpoint: subscription.endpoint }); setMessage("Test queued. Look for a notification on this device."); })}><Send size={16} />Send test</button><button className="app-text-button" disabled={busy || !pwa.online} onClick={() => run(async () => { await disablePush(); setSubscribed(false); setMessage("Notifications turned off on this device."); })}><BellOff size={16} />Turn off</button></> : <button className="app-primary-button" disabled={busy || !pwa.online} onClick={enable}><Bell size={17} />{busy ? "Connecting…" : "Enable on this device"}</button>}</div>}
      <p className="text-xs text-slate-500 dark:text-slate-400 mt-4 leading-relaxed">Your device and browser control notification delivery. Alerts stop when you sign out or your session expires. Sign in and enable them again to reconnect.</p>
    </section>
    {message && <p className="app-success" role="status">{message}</p>}{error && <p className="app-error" role="alert">{error}</p>}
    <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-2"><span className={`h-2 w-2 rounded-full ${pwa.online ? "bg-emerald-500" : "bg-amber-500"}`} />{pwa.online ? "Connected. Changes sync with the office." : "Offline. Reconnect to load or change business records."}</p>
  </div>;
}
