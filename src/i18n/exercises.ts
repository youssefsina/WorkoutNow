"use client";

// Translated exercise names and instructions, loaded on demand per language.
// English comes from the bundled dataset, so it needs nothing extra.

import { useEffect } from "react";
import { create } from "zustand";
import type { Locale } from "./config";

type Full = Record<string, { name: string; instructions: string[] }>;

interface State {
  locale: Locale;
  names: Record<string, string> | null;
  full: Full | null;
  load: (l: Locale) => Promise<void>;
  loadFull: () => Promise<void>;
}

const namesFor = (l: Exclude<Locale, "en">) =>
  l === "fr" ? import("@/data/i18n/names.fr.json") : import("@/data/i18n/names.ar.json");
const fullFor = (l: Exclude<Locale, "en">) =>
  l === "fr" ? import("@/data/i18n/exercises.fr.json") : import("@/data/i18n/exercises.ar.json");

export const useExerciseText = create<State>((set, get) => ({
  locale: "en",
  names: null,
  full: null,
  load: async (l) => {
    if (get().locale === l && (l === "en" || get().names)) return;
    set({ locale: l, names: null, full: null });
    if (l === "en") return;
    const mod = await namesFor(l);
    if (get().locale === l) set({ names: (mod.default ?? mod) as Record<string, string> });
  },
  loadFull: async () => {
    const l = get().locale;
    if (l === "en" || get().full) return;
    const mod = await fullFor(l);
    if (get().locale === l) set({ full: (mod.default ?? mod) as unknown as Full });
  },
}));

/** Returns a function giving an exercise's name in the current language (falls back to the stored name). */
export function useExName() {
  const names = useExerciseText((s) => s.names);
  return (id: string, fallback: string) => names?.[id] ?? fallback;
}

/** Non-hook version for toasts and the PDF report. */
export function exName(id: string, fallback: string) {
  return useExerciseText.getState().names?.[id] ?? fallback;
}

/** Translated instructions for one exercise (loads the full file the first time). */
export function useExInstructions(id: string | undefined, fallback: string[]): string[] {
  const locale = useExerciseText((s) => s.locale);
  const full = useExerciseText((s) => s.full);
  useEffect(() => {
    if (locale !== "en" && !full) void useExerciseText.getState().loadFull();
  }, [locale, full]);
  return (id && full?.[id]?.instructions?.length ? full[id].instructions : null) ?? fallback;
}
