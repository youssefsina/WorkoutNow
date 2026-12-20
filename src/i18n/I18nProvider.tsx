"use client";

import { createContext, Fragment, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { LOCALE_COOKIE, dirOf, fmtDate, fmtNumber, setActiveLocale, translator, type Locale, type TFunction } from "./index";
import { useExerciseText } from "./exercises";

interface I18n {
  locale: Locale;
  dir: "rtl" | "ltr";
  t: TFunction;
  setLocale: (l: Locale) => void;
  num: (n: number, opts?: Intl.NumberFormatOptions) => string;
  date: (d: Date | string | number, opts: Intl.DateTimeFormatOptions) => string;
}

const Ctx = createContext<I18n | null>(null);

export function I18nProvider({ initial, children }: { initial: Locale; children: React.ReactNode }) {
  const router = useRouter();
  const [locale, setLocaleState] = useState<Locale>(initial);
  setActiveLocale(locale);

  useEffect(() => {
    useExerciseText.getState().load(locale);
  }, [locale]);

  const setLocale = useCallback(
    (l: Locale) => {
      if (l === locale) return;
      document.cookie = `${LOCALE_COOKIE}=${l}; path=/; max-age=31536000; samesite=lax`;
      document.documentElement.lang = l;
      document.documentElement.dir = dirOf(l);
      setActiveLocale(l);
      setLocaleState(l);
      router.refresh(); // server-rendered bits (metadata) follow
    },
    [locale, router]
  );

  const value = useMemo<I18n>(
    () => ({
      locale,
      dir: dirOf(locale),
      t: translator(locale),
      setLocale,
      num: (n, opts) => fmtNumber(n, opts, locale),
      date: (d, opts) => fmtDate(d, opts, locale),
    }),
    [locale, setLocale]
  );

  // Remount the tree on a language change so every label, including lib-generated ones, is re-read.
  return (
    <Ctx.Provider value={value}>
      <Fragment key={locale}>{children}</Fragment>
    </Ctx.Provider>
  );
}

export function useI18n(): I18n {
  const v = useContext(Ctx);
  if (!v) throw new Error("useI18n must be used inside <I18nProvider>");
  return v;
}
