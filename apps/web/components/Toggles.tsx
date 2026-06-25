"use client";

import { useApp } from "@/lib/providers";

export default function Toggles() {
  const { lang, setLang, theme, toggleTheme } = useApp();
  return (
    <div className="flex items-center gap-2">
      <button
        onClick={() => setLang(lang === "ar" ? "en" : "ar")}
        title="Language"
        className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-sm font-bold text-brand-600 shadow-soft hover:bg-brand-50 dark:bg-slate-800 dark:text-brand-100 dark:hover:bg-slate-700"
      >
        {lang === "ar" ? "EN" : "ع"}
      </button>
      <button
        onClick={toggleTheme}
        title="Theme"
        className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-base shadow-soft hover:bg-brand-50 dark:bg-slate-800 dark:hover:bg-slate-700"
      >
        {theme === "dark" ? "☀️" : "🌙"}
      </button>
    </div>
  );
}
