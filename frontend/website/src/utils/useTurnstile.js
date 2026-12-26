import { useCallback, useEffect, useRef, useState } from "react";

// Render the configured security check only when the contact step is visible.
export function useTurnstile(enabled) {
  const siteKey = import.meta.env.VITE_TURNSTILE_SITE_KEY;
  const containerRef = useRef(null);
  const widgetRef = useRef(null);
  const [token, setToken] = useState("");
  const [error, setError] = useState("");
  const reset = useCallback(() => {
    setToken("");
    if (widgetRef.current !== null) window.turnstile?.reset(widgetRef.current);
  }, []);
  useEffect(() => {
    if (!siteKey || !enabled) return;
    let disposed = false;
    const fail = () => { if (!disposed) { setToken(""); setError("Could not load the security check. Refresh this page or call our team."); } };
    const render = () => {
      if (disposed || !window.turnstile || !containerRef.current || widgetRef.current !== null) return;
      widgetRef.current = window.turnstile.render(containerRef.current, {
        sitekey: siteKey,
        callback: value => { if (!disposed) { setToken(value); setError(""); } },
        "expired-callback": () => { if (!disposed) setToken(""); },
        "error-callback": fail,
      });
    };
    let script = document.querySelector('script[src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"]');
    const created = !script;
    if (created) {
      script = document.createElement("script");
      script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
      script.async = true;
    }
    script.addEventListener("load", render);
    script.addEventListener("error", fail);
    if (created) document.head.appendChild(script);
    render();
    return () => {
      disposed = true;
      script.removeEventListener("load", render);
      script.removeEventListener("error", fail);
      if (widgetRef.current !== null) { window.turnstile?.remove(widgetRef.current); widgetRef.current = null; }
      setToken("");
    };
  }, [siteKey, enabled]);
  return { siteKey, containerRef, token, error, reset };
}
