import { Moon, Sun } from "lucide-react";
import { useTheme } from "../context/ThemeContext.jsx";

/** A single, persistent appearance control available on every route. */
export default function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === "dark";
  const actionLabel = isDark ? "Switch to light mode" : "Switch to dark mode";

  return (
    <button
      className="theme-toggle"
      type="button"
      onClick={toggleTheme}
      aria-label={actionLabel}
      aria-pressed={isDark}
      title={actionLabel}
    >
      {isDark ? <Sun size={18} aria-hidden="true" focusable="false" /> : <Moon size={18} aria-hidden="true" focusable="false" />}
      <span className="sr-only">{actionLabel}</span>
    </button>
  );
}
