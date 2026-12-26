import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router";
import {
  Bell,
  CheckCheck,
  Headphones,
  Inbox,
  Settings,
  X,
} from "lucide-react";
import { useGetLeadsQuery } from "../../../../store/apiSlices/leadsApiSlice";
import { useGetSupportQuery } from "../../../../store/apiSlices/supportApiSlice";
import { toast } from "../utils/toast";
import { alertSoundEnabled, playAlertSound } from "../../../../pwa/sound";

const SEEN_STORAGE_KEY = "admin_seen_enquiries_v1";

function loadSeenIds() {
  try {
    const raw = localStorage.getItem(SEEN_STORAGE_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return new Set(Array.isArray(parsed) ? parsed : []);
  } catch {
    return new Set();
  }
}

function saveSeenIds(set) {
  try {
    localStorage.setItem(SEEN_STORAGE_KEY, JSON.stringify([...set].slice(-250)));
  } catch {
    // Ignore storage quota errors
  }
}

function parseTimestamp(value) {
  if (!value) return 0;
  const normalized =
    typeof value === "string" && !value.includes("T") && value.includes(" ")
      ? `${value.replace(" ", "T")}Z`
      : value;
  const ms = new Date(normalized).getTime();
  return Number.isNaN(ms) ? 0 : ms;
}

function formatRelativeTime(value) {
  const ts = parseTimestamp(value);
  if (!ts) return "";
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return "Just now";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay}d ago`;
  return new Date(ts).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    timeZone: "Asia/Kolkata",
  });
}

const POLL_OPTS = {
  pollingInterval: 30000,
  skipPollingIfUnfocused: true,
  refetchOnFocus: true,
  refetchOnReconnect: true,
};

const NotificationCenter = () => {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [seenIds, setSeenIds] = useState(() => loadSeenIds());
  const containerRef = useRef(null);
  const knownKeysRef = useRef(null);

  const { data: leads = [] } = useGetLeadsQuery("all", POLL_OPTS);
  const { data: supportMessages = [] } = useGetSupportQuery(undefined, POLL_OPTS);

  const notifications = useMemo(() => {
    const items = [];

    leads.forEach((lead) => {
      if (lead.deletedAt) return;
      if (lead.status !== "new") return;
      items.push({
        key: `lead:${lead.id}`,
        kind: "lead",
        title: lead.name || `Lead #${lead.id}`,
        subtitle: `${lead.movingFrom || "Local"} → ${lead.movingTo || "Local"}`,
        tag: "Moving Enquiry",
        to: `/leads/${lead.id}`,
        createdAt: lead.createdAt,
        ts: parseTimestamp(lead.createdAt),
      });
    });

    supportMessages.forEach((msg) => {
      if (msg.status === "resolved" || msg.status === "closed") return;
      items.push({
        key: `support:${msg.id}`,
        kind: "support",
        title: msg.name || `Support #${msg.id}`,
        subtitle: msg.subject || msg.message || "Customer support enquiry",
        tag: "Support",
        to: "/support",
        createdAt: msg.createdAt,
        ts: parseTimestamp(msg.createdAt),
      });
    });

    items.sort((a, b) => b.ts - a.ts);
    return items.slice(0, 20);
  }, [leads, supportMessages]);

  // Trigger real-time in-app toast when brand-new enquiries arrive after initial load
  useEffect(() => {
    const currentKeys = new Set(notifications.map((n) => n.key));
    if (knownKeysRef.current === null) {
      if (notifications.length > 0) {
        knownKeysRef.current = currentKeys;
      }
      return;
    }

    const arrived = notifications.filter((n) => !knownKeysRef.current.has(n.key));
    if (arrived.length > 0) {
      arrived.forEach((item) => knownKeysRef.current.add(item.key));
      const latest = arrived[0];
      if (arrived.length === 1) {
        toast.info(
          latest.kind === "lead"
            ? `New moving enquiry: ${latest.title} (${latest.subtitle})`
            : `New support enquiry: ${latest.title}`
        );
      } else {
        toast.info(`${arrived.length} new enquiries received.`);
      }
      if (document.visibilityState === "visible" && alertSoundEnabled()) {
        void playAlertSound().catch(() => {});
      }
    }
  }, [notifications]);

  // Close on Escape or outside click
  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setOpen(false);
      }
    };
    const onPointerDown = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("mousedown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("mousedown", onPointerDown);
    };
  }, [open]);

  const unreadCount = useMemo(
    () => notifications.filter((item) => !seenIds.has(item.key)).length,
    [notifications, seenIds]
  );

  const markSeen = (key) => {
    setSeenIds((prev) => {
      if (prev.has(key)) return prev;
      const next = new Set(prev);
      next.add(key);
      saveSeenIds(next);
      return next;
    });
  };

  const markAllRead = () => {
    setSeenIds((prev) => {
      const next = new Set(prev);
      notifications.forEach((n) => next.add(n.key));
      saveSeenIds(next);
      return next;
    });
  };

  const handleOpenItem = (item) => {
    markSeen(item.key);
    setOpen(false);
    navigate(item.to);
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="admin-app-alert-button relative cursor-pointer"
        aria-label={unreadCount > 0 ? `Notifications (${unreadCount} unread)` : "Notifications"}
        aria-expanded={open}
        aria-haspopup="dialog"
        title="Enquiry notifications"
      >
        <Bell size={19} />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-bold font-mono flex items-center justify-center shadow-xs ring-2 ring-white dark:ring-slate-900">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="In-app enquiry notifications"
          className="fixed sm:absolute right-3 left-3 sm:left-auto sm:right-0 top-16 sm:top-12 sm:w-96 z-[85] bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden flex flex-col max-h-[75vh] animate-in fade-in zoom-in-95 duration-150"
        >
          {/* Header */}
          <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                Enquiry Alerts
              </h3>
              {unreadCount > 0 && (
                <span className="text-[10px] font-bold font-mono px-2 py-0.5 rounded-full bg-rose-50 dark:bg-rose-950 text-rose-600 dark:text-rose-300">
                  {unreadCount} new
                </span>
              )}
            </div>
            <div className="flex items-center gap-1 shrink-0">
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={markAllRead}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold text-brand-600 dark:text-brand-300 hover:bg-brand-50 dark:hover:bg-brand-950 transition-colors cursor-pointer"
                >
                  <CheckCheck className="w-3.5 h-3.5" />
                  <span>Mark read</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close notifications"
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Notification List */}
          <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
            {notifications.length === 0 ? (
              <div className="py-10 px-4 text-center space-y-1.5">
                <Bell className="w-6 h-6 text-slate-300 dark:text-slate-600 mx-auto" />
                <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  All caught up
                </p>
                <p className="text-[11px] text-slate-400">
                  New moving leads and support enquiries will appear here in real time.
                </p>
              </div>
            ) : (
              notifications.map((item) => {
                const isUnread = !seenIds.has(item.key);
                const Icon = item.kind === "lead" ? Inbox : Headphones;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => handleOpenItem(item)}
                    className={`w-full text-left px-4 py-3 flex items-start gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors cursor-pointer ${
                      isUnread ? "bg-brand-50/40 dark:bg-brand-950/20" : ""
                    }`}
                  >
                    <span
                      className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                        item.kind === "lead"
                          ? "bg-brand-50 dark:bg-brand-950 text-brand-600 dark:text-brand-300"
                          : "bg-amber-50 dark:bg-amber-950 text-amber-600 dark:text-amber-300"
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                          {item.title}
                        </span>
                        <span className="text-[10px] text-slate-400 shrink-0">
                          {formatRelativeTime(item.createdAt)}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-300 truncate mt-0.5">
                        {item.subtitle}
                      </p>
                      <span className="inline-block text-[10px] font-semibold uppercase tracking-wider text-slate-400 mt-1">
                        {item.tag}
                      </span>
                    </div>
                    {isUnread && (
                      <span
                        aria-label="Unread"
                        className="w-2 h-2 rounded-full bg-brand-600 dark:bg-brand-400 shrink-0 mt-2"
                      />
                    )}
                  </button>
                );
              })
            )}
          </div>

          {/* Footer */}
          <div className="px-4 py-2.5 border-t border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/70 flex items-center justify-between text-xs">
            <Link
              to="/leads"
              onClick={() => setOpen(false)}
              className="font-semibold text-slate-600 dark:text-slate-300 hover:text-brand-600 dark:hover:text-brand-300"
            >
              View all leads
            </Link>
            <Link
              to="/app"
              onClick={() => setOpen(false)}
              className="inline-flex items-center gap-1 font-semibold text-brand-600 dark:text-brand-300 hover:underline"
            >
              <Settings className="w-3.5 h-3.5" />
              <span>Push & sound settings</span>
            </Link>
          </div>
        </div>
      )}
    </div>
  );
};

export default NotificationCenter;
