import { useRef } from "react";
import { flushSync } from "react-dom";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "../../../../store/useTheme";

export default function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  const buttonRef = useRef(null);
  const isTransitioning = useRef(false);

  const isDark = theme === "dark";
  const label = `Switch to ${isDark ? "light" : "dark"} mode`;

  const handleToggle = async (event) => {
    if (isTransitioning.current) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!document.startViewTransition || reducedMotion) {
      toggleTheme(true);
      return;
    }

    isTransitioning.current = true;
    const root = document.documentElement;

    // Get exact button center coordinates so the ripple originates directly from the toggle
    const rect = buttonRef.current?.getBoundingClientRect();
    const x = rect ? rect.left + rect.width / 2 : event.clientX || window.innerWidth;
    const y = rect ? rect.top + rect.height / 2 : event.clientY || 0;

    // Calculate maximum radius to fully cover all corners of the screen
    const maxRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );

    root.style.setProperty("--theme-origin-x", `${x}px`);
    root.style.setProperty("--theme-origin-y", `${y}px`);
    root.style.setProperty("--theme-origin-radius", `${maxRadius}px`);
    root.classList.add("theme-view-transition");

    try {
      const transition = document.startViewTransition(() => {
        flushSync(() => {
          toggleTheme(false);
        });
      });
      await transition.finished;
    } catch {
      // In case of transition abort or error, theme change remains active
    } finally {
      root.classList.remove("theme-view-transition");
      isTransitioning.current = false;
    }
  };

  return (
    <button
      ref={buttonRef}
      type="button"
      onClick={handleToggle}
      aria-label={label}
      title={label}
      className="relative inline-flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-brand-600 dark:hover:text-brand-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500 cursor-pointer overflow-hidden transition-all duration-300 ease-in-out shadow-xs group"
    >
      <Sun
        className={`h-4 w-4 text-amber-500 transition-all duration-300 ease-in-out transform ${
          isDark
            ? "rotate-0 scale-100 opacity-100"
            : "-rotate-90 scale-0 opacity-0 absolute pointer-events-none"
        }`}
        aria-hidden="true"
      />
      <Moon
        className={`h-4 w-4 text-slate-600 dark:text-slate-300 transition-all duration-300 ease-in-out transform group-hover:text-brand-600 dark:group-hover:text-brand-300 ${
          isDark
            ? "rotate-90 scale-0 opacity-0 absolute pointer-events-none"
            : "rotate-0 scale-100 opacity-100"
        }`}
        aria-hidden="true"
      />
    </button>
  );
}
