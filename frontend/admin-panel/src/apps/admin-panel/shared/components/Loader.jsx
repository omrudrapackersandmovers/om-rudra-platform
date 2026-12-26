import { Loader2, Truck } from "lucide-react";
import { companyConfig } from "../../../../configs/company.config";

const SIZE_CLASSES = {
  sm: {
    inlineIcon: "w-3 h-3",
    inlineText: "text-[11px]",
    cardBox: "w-10 h-10",
    cardIcon: "w-5 h-5",
    logoBox: "w-11 h-11 p-2",
  },
  md: {
    inlineIcon: "w-3.5 h-3.5",
    inlineText: "text-xs",
    cardBox: "w-12 h-12",
    cardIcon: "w-6 h-6",
    logoBox: "w-14 h-14 p-2.5",
  },
  lg: {
    inlineIcon: "w-4 h-4",
    inlineText: "text-sm",
    cardBox: "w-14 h-14",
    cardIcon: "w-7 h-7",
    logoBox: "w-16 h-16 p-3",
  },
};

/**
 * Enterprise Logistics Loader Component
 * Supports multiple presentation variants:
 * - 'fullscreen': Full viewport overlay, ideal for auth checks and initial app bootstrap
 * - 'page': Centered within the main view panel with branded card
 * - 'inline': Compact spinner for buttons, inline rows, or card headers
 * - 'card': Skeleton/card placeholder for data grids
 */
const Loader = ({
  variant = "page",
  message = "Loading operations...",
  subtext,
  size = "md",
  showLogo = true,
  className = "",
}) => {
  const sizes = SIZE_CLASSES[size] || SIZE_CLASSES.md;

  // Inline compact variant
  if (variant === "inline") {
    return (
      <div
        role="status"
        aria-live="polite"
        className={`inline-flex items-center gap-2 text-slate-500 dark:text-slate-400 font-medium ${sizes.inlineText} ${className}`}
      >
        <Loader2 className={`${sizes.inlineIcon} animate-spin text-brand-600 dark:text-brand-300`} />
        {message && <span>{message}</span>}
      </div>
    );
  }

  // Card / Table container variant
  if (variant === "card") {
    return (
      <div
        role="status"
        aria-live="polite"
        className={`bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 p-8 sm:p-12 text-center flex flex-col items-center justify-center space-y-3 shadow-2xs ${className}`}
      >
        <div className="relative">
          <div className={`${sizes.cardBox} rounded-2xl bg-brand-50 dark:bg-brand-950 border border-brand-100 dark:border-brand-800 flex items-center justify-center text-brand-600 dark:text-brand-300`}>
            <Loader2 className={`${sizes.cardIcon} animate-spin text-brand-600 dark:text-brand-300`} />
          </div>
          <div className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-brand-600 text-white flex items-center justify-center shadow-xs">
            <Truck className="w-2.5 h-2.5" />
          </div>
        </div>
        <div>
          <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">{message}</p>
          {subtext && <p className="text-xs text-slate-400 mt-0.5">{subtext}</p>}
        </div>
      </div>
    );
  }

  // Fullscreen / Page centered variant
  const isFullscreen = variant === "fullscreen";

  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex flex-col items-center justify-center ${
        isFullscreen
          ? "fixed inset-0 z-50 bg-slate-50/90 dark:bg-slate-950/90 backdrop-blur-xs p-6"
          : "min-h-[50vh] w-full p-8"
      } ${className}`}
    >
      <div className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-md p-8 sm:p-10 rounded-3xl border border-slate-200/80 dark:border-slate-700/80 shadow-xl max-w-sm w-full text-center flex flex-col items-center space-y-4">
        {/* Animated Brand / Logo badge */}
        {showLogo && (
          <div className="relative flex items-center justify-center">
            {/* Spinning decorative ring */}
            <div className="absolute inset-0 -m-3 border-2 border-brand-100 dark:border-brand-800 border-t-brand-600 rounded-full animate-spin" />
            
            {/* Inner Brand Avatar / Icon */}
            <div className={`${sizes.logoBox} rounded-2xl bg-gradient-to-br from-brand-900 to-slate-900 flex items-center justify-center shadow-md relative z-10`}>
              <img
                src={companyConfig.logo.primary}
                alt={companyConfig.name}
                className="w-full h-full object-contain filter brightness-110"
                onError={(e) => {
                  e.currentTarget.style.display = "none";
                  const fallback = e.currentTarget.parentElement?.querySelector(".logo-fallback");
                  if (fallback) fallback.classList.remove("hidden");
                }}
              />
              <div className="logo-fallback hidden font-black text-amber-400 text-base tracking-tighter">
                1OM
              </div>
            </div>
          </div>
        )}

        {/* Status text */}
        <div className="space-y-1">
          <h3 className="text-sm sm:text-base font-bold text-slate-800 dark:text-slate-100 tracking-tight">
            {message}
          </h3>
          <p className="text-xs text-slate-400 max-w-xs">
            {subtext || "Please wait while we synchronize your operations workspace."}
          </p>
        </div>

        {/* Animated Progress Dots Bar */}
        <div className="flex items-center gap-1.5 pt-1">
          <span className="w-2 h-2 rounded-full bg-brand-600 animate-bounce [animation-delay:-0.3s]"></span>
          <span className="w-2 h-2 rounded-full bg-brand-600 animate-bounce [animation-delay:-0.15s]"></span>
          <span className="w-2 h-2 rounded-full bg-brand-600 animate-bounce"></span>
        </div>
      </div>
    </div>
  );
};

export default Loader;
