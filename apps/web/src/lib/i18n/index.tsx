"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { en } from "./en";
import { type Dict, es } from "./es";

export type Lang = "es" | "en";
export const DICTS: Record<Lang, Dict> = { es, en };
const KEY = "separa:lang";

type Ctx = { lang: Lang; t: Dict; setLang: (l: Lang) => void };
const LangCtx = createContext<Ctx>({ lang: "es", t: es, setLang: () => {} });

export function LangProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>("es");

  useEffect(() => {
    let initial: Lang | null = null;
    const q = new URLSearchParams(location.search).get("lang");
    if (q === "en" || q === "es") {
      initial = q;
      try {
        localStorage.setItem(KEY, q);
      } catch {}
    } else {
      try {
        const saved = localStorage.getItem(KEY);
        if (saved === "en" || saved === "es") initial = saved;
      } catch {}
    }
    if (initial && initial !== "es") {
      const id = setTimeout(() => setLangState(initial), 0);
      return () => clearTimeout(id);
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    try {
      localStorage.setItem(KEY, l);
    } catch {}
  }, []);

  return <LangCtx.Provider value={{ lang, t: DICTS[lang], setLang }}>{children}</LangCtx.Provider>;
}

export const useLang = () => useContext(LangCtx);
export const useT = () => useContext(LangCtx).t;
export type { Dict };

export function apiMessage(body: { code?: string; error?: string } | null | undefined, t: Dict): string {
  return (body?.code && t.api[body.code]) || body?.error || t.api.INVALID_BODY;
}
