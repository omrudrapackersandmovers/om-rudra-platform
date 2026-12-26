import { useEffect, useRef, useState } from "react";
import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from "lucide-react";
import { toast } from "../utils/toast";

const VARIANT_STYLES = {
  success: {
    container:
      "bg-emerald-50 dark:bg-emerald-950/95 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-100",
    iconClass: "text-emerald-600 dark:text-emerald-400",
    Icon: CheckCircle2,
    role: "status",
  },
  error: {
    container:
      "bg-rose-50 dark:bg-rose-950/95 border-rose-200 dark:border-rose-800 text-rose-900 dark:text-rose-100",
    iconClass: "text-rose-600 dark:text-rose-400",
    Icon: AlertCircle,
    role: "alert",
  },
  warning: {
    container:
      "bg-amber-50 dark:bg-amber-950/95 border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-100",
    iconClass: "text-amber-600 dark:text-amber-400",
    Icon: AlertTriangle,
    role: "alert",
  },
  info: {
    container:
      "bg-white dark:bg-slate-900/95 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100",
    iconClass: "text-brand-600 dark:text-brand-400",
    Icon: Info,
    role: "status",
  },
};

const MAX_TOASTS = 4;

const ToastItem = ({ item, onDismiss }) => {
  const timerRef = useRef(null);
  const style = VARIANT_STYLES[item.variant] || VARIANT_STYLES.info;
  const Icon = style.Icon;

  const startTimer = () => {
    if (!item.duration || item.duration <= 0) return;
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => onDismiss(item.id), item.duration);
  };

  const pauseTimer = () => {
    clearTimeout(timerRef.current);
  };

  useEffect(() => {
    startTimer();
    return () => clearTimeout(timerRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item.id, item.duration]);

  return (
    <div
      role={style.role}
      aria-live={style.role === "alert" ? "assertive" : "polite"}
      onMouseEnter={pauseTimer}
      onMouseLeave={startTimer}
      className={`pointer-events-auto flex items-start gap-3 rounded-2xl border px-4 py-3 shadow-lg backdrop-blur-md transition-all animate-in fade-in slide-in-from-bottom-2 duration-200 ${style.container}`}
    >
      <Icon className={`w-4 h-4 mt-0.5 shrink-0 ${style.iconClass}`} />
      <p className="flex-1 text-xs sm:text-sm font-medium leading-snug break-words">
        {item.message}
      </p>
      <button
        type="button"
        onClick={() => onDismiss(item.id)}
        aria-label="Dismiss notification"
        className="shrink-0 rounded-lg p-1 opacity-70 hover:opacity-100 hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
};

const ToastHost = () => {
  const [items, setItems] = useState([]);

  useEffect(() => {
    return toast.subscribe((event) => {
      if (event.type === "add") {
        setItems((prev) => {
          const withoutDup = prev.filter(
            (t) => !(t.message === event.toast.message && t.variant === event.toast.variant)
          );
          return [...withoutDup.slice(-(MAX_TOASTS - 1)), event.toast];
        });
      } else if (event.type === "dismiss") {
        setItems((prev) => prev.filter((t) => t.id !== event.id));
      }
    });
  }, []);

  if (items.length === 0) return null;

  return (
    <div
      aria-label="Notifications"
      className="fixed bottom-4 right-4 left-4 sm:left-auto sm:w-96 z-[95] pointer-events-none flex flex-col gap-2 print:hidden"
    >
      {items.map((item) => (
        <ToastItem key={item.id} item={item} onDismiss={toast.dismiss} />
      ))}
    </div>
  );
};

export default ToastHost;
