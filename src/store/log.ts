"use client";

import { useMemo } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { FavoriteExercise, LoggedSession } from "@/lib/types";
import { PROFILE_GOALS, type Profile } from "@/lib/profile";
import * as cloud from "@/lib/cloud";

export type Unit = "kg" | "lb";

/** App settings and the user's profile (goal, body stats). Age and weight are shared with cardio. */
export interface Settings extends Profile {
  unit: Unit;
  restingHr?: number;
  maxHr?: number;
  /** Cardio machine settings. */
  fitness?: "starter" | "active" | "trained";
  vo2max?: number;
  machine?: "walk" | "run" | "bike" | "row" | "elliptical" | "other";
  /** Followed split (id from src/lib/splits.ts). */
  plan?: string;
  /** Hides the "set your goal" prompt on the home page. */
  onboarded?: boolean;
}

export interface WeightEntry {
  /** Local date, YYYY-MM-DD */
  date: string;
  kg: number;
}

interface LogState {
  sessions: LoggedSession[];
  cloud: LoggedSession[];
  favorites: FavoriteExercise[];
  settings: Settings;
  weights: WeightEntry[];
  syncing: boolean;
  lastSync?: string;

  save: (s: LoggedSession) => Promise<void>;
  remove: (id: string) => void;
  toggleFavorite: (f: FavoriteExercise) => void;
  isFavorite: (id: string) => boolean;
  updateSettings: (p: Partial<Settings>) => void;
  logWeight: (kg: number, date?: string) => void;
  removeWeight: (date: string) => void;
  sync: () => Promise<void>;
  clearCloud: () => void;
}

export const useLog = create<LogState>()(
  persist(
    (set, get) => ({
      sessions: [],
      cloud: [],
      favorites: [],
      settings: { unit: "kg" },
      weights: [],
      syncing: false,

      save: async (s) => {
        set((st) => ({ sessions: [s, ...st.sessions.filter((x) => x.id !== s.id)] }));
        try {
          if (await cloud.pushSession(s)) {
            set((st) => ({
              sessions: st.sessions.map((x) => (x.id === s.id ? { ...x, synced: true } : x)),
              cloud: [{ ...s, synced: true }, ...st.cloud.filter((x) => x.id !== s.id)],
            }));
          }
        } catch {
          // Stays local and unsynced. sync() retries later.
        }
      },

      remove: (id) => {
        const wasCloud = get().cloud.some((x) => x.id === id) || get().sessions.some((x) => x.id === id && x.synced);
        set((st) => ({ sessions: st.sessions.filter((x) => x.id !== id), cloud: st.cloud.filter((x) => x.id !== id) }));
        if (wasCloud) cloud.deleteSession(id).catch(() => {});
      },

      toggleFavorite: (f) => {
        const on = !get().favorites.some((x) => x.id === f.id);
        set((st) => ({ favorites: on ? [f, ...st.favorites] : st.favorites.filter((x) => x.id !== f.id) }));
        cloud.setFavorite(f, on).catch(() => {});
      },

      isFavorite: (id) => get().favorites.some((x) => x.id === id),

      updateSettings: (p) => {
        set((st) => ({ settings: { ...st.settings, ...p } }));
        const keys = ["goal", "weightKg", "heightCm"] as const;
        if (keys.some((k) => k in p)) pushProfile(get().settings);
      },

      logWeight: (kg, date = localDate()) => {
        const entry = { date, kg: Math.round(kg * 10) / 10 };
        set((st) => {
          const weights = [...st.weights.filter((w) => w.date !== date), entry].sort((a, b) => a.date.localeCompare(b.date));
          const latest = weights[weights.length - 1];
          return { weights, settings: { ...st.settings, weightKg: latest.kg } };
        });
        pushProfile(get().settings);
      },

      removeWeight: (date) =>
        set((st) => {
          const weights = st.weights.filter((w) => w.date !== date);
          const latest = weights[weights.length - 1];
          return { weights, settings: { ...st.settings, weightKg: latest?.kg ?? st.settings.weightKg } };
        }),

      sync: async () => {
        if (get().syncing) return;
        set({ syncing: true });
        try {
          if (!(await cloud.ensureUser())) return;
          // 1. Upload anything recorded while signed out (idempotent)
          for (const s of get().sessions.filter((x) => !x.synced)) {
            await cloud.pushSession(s);
            set((st) => ({ sessions: st.sessions.map((x) => (x.id === s.id ? { ...x, synced: true } : x)) }));
          }
          // 2. Favorites: upload local ones, then merge
          const remoteFavs = (await cloud.pullFavorites()) ?? [];
          for (const f of get().favorites.filter((l) => !remoteFavs.some((r) => r.id === l.id))) await cloud.setFavorite(f, true);
          const favorites = [...get().favorites, ...remoteFavs.filter((r) => !get().favorites.some((l) => l.id === r.id))];
          // 3. Profile: fill local gaps from the account, then push what we have
          const prof = await cloud.pullProfile();
          if (prof) {
            const st = get().settings;
            set({
              settings: {
                ...st,
                goal: st.goal ?? PROFILE_GOALS.find((g) => g.db === prof.fitnessGoal)?.key,
                weightKg: st.weightKg ?? prof.weightKg ?? undefined,
                heightCm: st.heightCm ?? prof.heightCm ?? undefined,
              },
            });
          }
          pushProfile(get().settings);
          // 4. History
          const history = (await cloud.pullSessions()) ?? [];
          set({ favorites, cloud: history, lastSync: new Date().toISOString() });
        } catch (e) {
          console.warn("Sync failed; local data is untouched.", e);
        } finally {
          set({ syncing: false });
        }
      },

      clearCloud: () => set({ cloud: [] }),
    }),
    {
      name: "workoutnow-log",
      version: 1,
      partialize: (s) => ({
        sessions: s.sessions,
        favorites: s.favorites,
        settings: s.settings,
        weights: s.weights,
        cloud: s.cloud,
        lastSync: s.lastSync,
      }),
    }
  )
);

/** Local and cloud sessions merged by id, newest first. */
export function useAllSessions(): LoggedSession[] {
  const sessions = useLog((s) => s.sessions);
  const cloud = useLog((s) => s.cloud);
  return useMemo(() => {
    const map = new Map<string, LoggedSession>();
    for (const s of cloud) map.set(s.id, s);
    for (const s of sessions) map.set(s.id, { ...map.get(s.id), ...s });
    return [...map.values()].sort((a, b) => +new Date(b.completedAt) - +new Date(a.completedAt));
  }, [sessions, cloud]);
}

export function localDate(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

let profileTimer: ReturnType<typeof setTimeout> | null = null;
/** Mirrors goal, weight and height to the account when signed in (debounced, best effort). */
function pushProfile(s: Settings) {
  if (profileTimer) clearTimeout(profileTimer);
  profileTimer = setTimeout(() => {
    cloud
      .pushProfile({
        fitnessGoal: PROFILE_GOALS.find((g) => g.key === s.goal)?.db ?? null,
        weightKg: s.weightKg ?? null,
        heightCm: s.heightCm ?? null,
      })
      .catch(() => {});
  }, 800);
}

/** Everything stored locally, for backup. */
export function uid(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}
