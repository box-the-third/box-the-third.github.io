"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { ar } from "@/content/i18n/ar";

export type Locale = "en" | "ar";
export type Dir = "ltr" | "rtl";

interface I18nCtx {
  locale: Locale;
  dir: Dir;
  setLocale: (l: Locale) => void;
  toggle: () => void;
  /** Translate an English source string; falls back to English when the
   *  Arabic value is missing, so nothing ever renders blank. */
  t: (en: string) => string;
}

const noop = () => {};
const I18nContext = createContext<I18nCtx>({
  locale: "en",
  dir: "ltr",
  setLocale: noop,
  toggle: noop,
  t: (s) => s,
});

export const useI18n = () => useContext(I18nContext);

function applyToDocument(l: Locale) {
  const el = document.documentElement;
  el.setAttribute("lang", l);
  el.setAttribute("dir", l === "ar" ? "rtl" : "ltr");
}

/**
 * Language is English-first and NOT persisted: every fresh page load starts in
 * English (LTR). Arabic is a per-session toggle — it lasts across in-app
 * navigation (the provider stays mounted) but any full reload resets to
 * English. So we never read storage, and the toggle only touches memory + the
 * live document.
 */
export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>("en");

  // Guarantee a clean English/LTR start on each load, regardless of any
  // attributes a previous client-side state may have left on <html>.
  useEffect(() => {
    applyToDocument("en");
  }, []);

  const setLocale = useCallback((l: Locale) => {
    applyToDocument(l);
    setLocaleState(l);
    // let non-React parts of the page (static widgets, canvases) react
    window.dispatchEvent(new CustomEvent("locale:changed", { detail: { locale: l } }));
  }, []);

  const toggle = useCallback(() => {
    setLocale(document.documentElement.getAttribute("lang") === "ar" ? "en" : "ar");
  }, [setLocale]);

  const t = useCallback(
    (en: string) => (locale === "ar" ? ar[en] || en : en),
    [locale]
  );

  const dir: Dir = locale === "ar" ? "rtl" : "ltr";

  return (
    <I18nContext.Provider value={{ locale, dir, setLocale, toggle, t }}>
      {children}
    </I18nContext.Provider>
  );
}
