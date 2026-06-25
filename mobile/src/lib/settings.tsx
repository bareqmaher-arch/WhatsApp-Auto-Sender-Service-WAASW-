import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { I18nManager, DevSettings } from "react-native";
import * as SecureStore from "expo-secure-store";
import { dict, type Lang } from "./i18n";
import { darkColors, lightColors, type Palette } from "@/ui/theme";

type Theme = "light" | "dark";

interface Ctx {
  ready: boolean;
  lang: Lang;
  theme: Theme;
  colors: Palette;
  t: (key: string, params?: Record<string, string | number>) => string;
  setLang: (l: Lang) => void;
  setTheme: (th: Theme) => void;
}

const SettingsContext = createContext<Ctx | null>(null);

export function SettingsProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [lang, setLangState] = useState<Lang>(I18nManager.isRTL ? "ar" : "en");
  const [theme, setThemeState] = useState<Theme>("dark");

  useEffect(() => {
    (async () => {
      const storedLang = (await SecureStore.getItemAsync("waasw_lang").catch(() => null)) as Lang | null;
      const storedTheme = (await SecureStore.getItemAsync("waasw_theme").catch(() => null)) as Theme | null;
      if (storedLang) setLangState(storedLang);
      else setLangState(I18nManager.isRTL ? "ar" : "en");
      if (storedTheme) setThemeState(storedTheme);
      setReady(true);
    })();
  }, []);

  const setTheme = useCallback((th: Theme) => {
    setThemeState(th);
    SecureStore.setItemAsync("waasw_theme", th).catch(() => {});
  }, []);

  // Changing language flips RTL/LTR, which in React Native requires a reload.
  const setLang = useCallback(
    async (l: Lang) => {
      await SecureStore.setItemAsync("waasw_lang", l).catch(() => {});
      const wantRTL = l === "ar";
      if (I18nManager.isRTL !== wantRTL) {
        I18nManager.allowRTL(wantRTL);
        I18nManager.forceRTL(wantRTL);
        setTimeout(() => {
          try {
            DevSettings.reload();
          } catch {
            /* falls back to manual restart */
          }
        }, 250);
      } else {
        setLangState(l);
      }
    },
    [],
  );

  const t = useCallback(
    (key: string, params?: Record<string, string | number>) => {
      let s = dict[lang][key] ?? dict.ar[key] ?? key;
      if (params) for (const [k, v] of Object.entries(params)) s = s.replace(`{${k}}`, String(v));
      return s;
    },
    [lang],
  );

  const colors = theme === "dark" ? darkColors : lightColors;

  return (
    <SettingsContext.Provider value={{ ready, lang, theme, colors, t, setLang, setTheme }}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings(): Ctx {
  const c = useContext(SettingsContext);
  if (!c) throw new Error("useSettings outside provider");
  return c;
}

export function useColors(): Palette {
  return useSettings().colors;
}

export function useT() {
  return useSettings().t;
}
