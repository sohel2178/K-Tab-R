"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { en, type MessageKey } from "./en";
import { bn } from "./bn";

export type Lang = "en" | "bn";
const DICTS: Record<Lang, Record<MessageKey, string>> = { en, bn };
const STORAGE_KEY = "sultanr.lang";

type Vars = Record<string, string | number>;

interface I18n {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (key: MessageKey, vars?: Vars) => string;
  /** Locale-aware number (Bangla digits when bn). */
  n: (value: number, fractionDigits?: number) => string;
  locale: string;
}

const Ctx = createContext<I18n | null>(null);

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>("en");

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === "bn" || saved === "en") setLangState(saved);
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const setLang = useCallback((l: Lang) => {
    localStorage.setItem(STORAGE_KEY, l);
    setLangState(l);
  }, []);

  const value = useMemo<I18n>(() => {
    const locale = lang === "bn" ? "bn-BD" : "en-GB";
    const formatters = new Map<number, Intl.NumberFormat>();
    const n = (value: number, fd = 0) => {
      let f = formatters.get(fd);
      if (!f) {
        f = new Intl.NumberFormat(locale, { minimumFractionDigits: fd, maximumFractionDigits: fd });
        formatters.set(fd, f);
      }
      return f.format(Number.isFinite(value) ? value : 0);
    };
    const t = (key: MessageKey, vars?: Vars) => {
      let s = DICTS[lang][key] ?? en[key] ?? key;
      if (vars) {
        for (const [k, v] of Object.entries(vars)) {
          s = s.replaceAll(`{${k}}`, typeof v === "number" ? n(v) : v);
        }
      }
      return s;
    };
    return { lang, setLang, t, n, locale };
  }, [lang, setLang]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useI18n(): I18n {
  const v = useContext(Ctx);
  if (!v) throw new Error("useI18n must be used inside I18nProvider");
  return v;
}
