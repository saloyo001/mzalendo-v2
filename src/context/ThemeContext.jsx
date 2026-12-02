import { createContext, useContext, useEffect, useMemo, useState } from "react";

const STORAGE_KEY = "mzalendo.theme.v1";
const ThemeContext = createContext(null);

function getSavedTheme() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved === "dark" ? "dark" : "light";
  } catch {
    return "light";
  }
}

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(getSavedTheme);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
    const themeColor = document.querySelector('meta[name="theme-color"]');
    if (themeColor) themeColor.setAttribute("content", theme === "dark" ? "#1a211c" : "#f7f3e9");
    try { localStorage.setItem(STORAGE_KEY, theme); }
    catch (error) { console.warn("Theme preference could not be saved in this browser:", error); }
  }, [theme]);

  const value = useMemo(() => ({
    theme,
    setTheme: (nextTheme) => setTheme(nextTheme === "dark" ? "dark" : "light"),
    toggleTheme: () => setTheme((current) => current === "dark" ? "light" : "dark")
  }), [theme]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const value = useContext(ThemeContext);
  if (!value) throw new Error("useTheme must be used inside ThemeProvider");
  return value;
}
