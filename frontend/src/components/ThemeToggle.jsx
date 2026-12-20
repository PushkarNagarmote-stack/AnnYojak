import { Moon, Sun } from "lucide-react";
import { useTheme } from "../context/useTheme";

export function ThemeToggle({ floating = false, className = "" }) {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === "dark";

  if (floating) {
    return (
      <button
        type="button"
        onClick={toggleTheme}
        aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
        title={isDark ? "Switch to light mode" : "Switch to dark mode"}
        className={`fixed bottom-4 right-4 z-[9995] flex h-9 w-9 items-center justify-center rounded-full border border-border bg-frame text-ink shadow-lg opacity-60 transition-opacity duration-300 hover:opacity-100 focus-visible:opacity-100 sm:bottom-5 sm:right-5 sm:h-10 sm:w-10 ${className}`}
      >
        {isDark ? (
          <Sun className="h-4 w-4" aria-hidden="true" />
        ) : (
          <Moon className="h-4 w-4" aria-hidden="true" />
        )}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
      title={isDark ? "Switch to light mode" : "Switch to dark mode"}
      className={`inline-flex h-8 w-8 items-center justify-center rounded-full border border-border bg-canvas text-ink-muted transition-colors hover:bg-muted hover:text-ink ${className}`}
    >
      {isDark ? (
        <Sun className="h-3.5 w-3.5" aria-hidden="true" />
      ) : (
        <Moon className="h-3.5 w-3.5" aria-hidden="true" />
      )}
    </button>
  );
}
