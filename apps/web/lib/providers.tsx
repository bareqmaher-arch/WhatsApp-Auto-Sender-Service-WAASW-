"use client";

import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { dictionaries, type Lang } from "./dictionary";

type Theme = "light" | "dark";

interface Ctx {
  lang: Lang;
  setLang: (l: Lang) => void;
  theme: Theme;
  toggleTheme: () => void;
  t: (key: string, params?: Record<string, string | number>) => string;
}

const AppContext = createContext<Ctx | null>(null);

export function AppProviders({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>("ar");
  const [theme, setTheme] = useState<Theme>("light");

  // Load persisted preferences once on mount.
  useEffect(() => {
    const storedLang = (localStorage.getItem("waasw_lang") as Lang) || "ar";
    const storedTheme = (localStorage.getItem("waasw_theme") as Theme) || "light";
    setLangState(storedLang);
    setTheme(storedTheme);
  }, []);

  // Reflect language onto <html dir/lang>.
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
    localStorage.setItem("waasw_lang", lang);
  }, [lang]);

  // Reflect theme onto <html class="dark">.
  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    localStorage.setItem("waasw_theme", theme);
  }, [theme]);

  const setLang = useCallback((l: Lang) => setLangState(l), []);
  const toggleTheme = useCallback(
    () => setTheme((t) => (t === "dark" ? "light" : "dark")),
    [],
  );

  const t = useCallback(
    (key: string, params?: Record<string, string | number>) => {
      let str = dictionaries[lang][key] ?? dictionaries.ar[key] ?? key;
      if (params) {
        for (const [k, v] of Object.entries(params)) {
          str = str.replace(new RegExp(`\\{${k}\\}`, "g"), String(v));
        }
      }
      return str;
    },
    [lang],
  );

  return (
    <AppContext.Provider value={{ lang, setLang, theme, toggleTheme, t }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp(): Ctx {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used within AppProviders");
  return ctx;
}
