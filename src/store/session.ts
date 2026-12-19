"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { LoggedSession, PlannedExercise } from "@/lib/types";
import type { Goal } from "@/lib/training";
import { LB_PER_KG } from "@/lib/training";
import { uid } from "./log";

export interface ActiveSet {
  reps: string;
  weight: string;
  done: boolean;
}

export interface ActiveExercise {
  ex: PlannedExercise;
  sets: ActiveSet[];
}

export interface ActiveSession {
  id: string;
  title: string;
  goal: Goal;
  startedAt: number;
  exercises: ActiveExercise[];
}

interface SessionState {
  active: ActiveSession | null;
  restUntil: number | null;
  restTotal: number;

  start: (title: string, goal: Goal, workout: PlannedExercise[]) => void;
  updateSet: (e: number, s: number, patch: Partial<ActiveSet>) => void;
  toggleDone: (e: number, s: number) => boolean;
  addSet: (e: number) => void;
  removeSet: (e: number, s: number) => void;
  startRest: (seconds: number) => void;
  addRest: (seconds: number) => void;
  stopRest: () => void;
  finish: (unit: "kg" | "lb") => LoggedSession | null;
  discard: () => void;
}

export const useSession = create<SessionState>()(
  persist(
    (set, get) => ({
      active: null,
      restUntil: null,
      restTotal: 0,

      start: (title, goal, workout) =>
        set({
          active: {
            id: uid(),
            title,
            goal,
            startedAt: Date.now(),
            exercises: workout.map((ex) => ({
              ex,
              sets: Array.from({ length: ex.sets }, () => ({ reps: "", weight: "", done: false })),
            })),
          },
          restUntil: null,
        }),

      updateSet: (e, s, patch) =>
        set((st) => {
          if (!st.active) return st;
          const exercises = st.active.exercises.map((ae, i) =>
            i !== e
              ? ae
              : {
                  ...ae,
                  sets: ae.sets.map((x, j) => {
                    if (j === s) return { ...x, ...patch };
                    // Typing a weight on set 1 pre-fills empty later sets
                    if (j > s && patch.weight !== undefined && !x.weight && !x.done) return { ...x, weight: patch.weight };
                    return x;
                  }),
                }
          );
          return { active: { ...st.active, exercises } };
        }),

      toggleDone: (e, s) => {
        const st = get();
        const set0 = st.active?.exercises[e]?.sets[s];
        if (!set0) return false;
        const done = !set0.done;
        const reps = set0.reps || (done ? st.active!.exercises[e].ex.reps.split("–").pop() || "" : set0.reps);
        get().updateSet(e, s, { done, reps });
        return done;
      },

      addSet: (e) =>
        set((st) => {
          if (!st.active) return st;
          const exercises = st.active.exercises.map((ae, i) => {
            if (i !== e) return ae;
            const last = ae.sets[ae.sets.length - 1];
            return { ...ae, sets: [...ae.sets, { reps: "", weight: last?.weight ?? "", done: false }] };
          });
          return { active: { ...st.active, exercises } };
        }),

      removeSet: (e, s) =>
        set((st) => {
          if (!st.active) return st;
          const exercises = st.active.exercises.map((ae, i) =>
            i === e && ae.sets.length > 1 ? { ...ae, sets: ae.sets.filter((_, j) => j !== s) } : ae
          );
          return { active: { ...st.active, exercises } };
        }),

      startRest: (seconds) => set({ restUntil: Date.now() + seconds * 1000, restTotal: seconds }),
      addRest: (seconds) =>
        set((st) =>
          st.restUntil ? { restUntil: st.restUntil + seconds * 1000, restTotal: st.restTotal + seconds } : st
        ),
      stopRest: () => set({ restUntil: null }),

      finish: (unit) => {
        const a = get().active;
        if (!a) return null;
        const toKg = (w: string) => {
          const n = parseFloat(w.replace(",", "."));
          if (!isFinite(n) || n < 0) return 0;
          return unit === "lb" ? Math.round((n / LB_PER_KG) * 10) / 10 : n;
        };
        const exercises = a.exercises
          .map((ae) => ({
            id: ae.ex.id,
            name: ae.ex.name,
            focus: ae.ex.focus,
            sets: ae.sets
              .filter((x) => x.done)
              .map((x) => ({ reps: parseInt(x.reps) || 0, weightKg: toKg(x.weight) })),
          }))
          .filter((e) => e.sets.length > 0);
        const volumeKg = Math.round(
          exercises.reduce((v, e) => v + e.sets.reduce((s, x) => s + x.reps * x.weightKg, 0), 0)
        );
        const session: LoggedSession = {
          id: a.id,
          kind: "strength",
          title: a.title,
          goal: a.goal,
          completedAt: new Date().toISOString(),
          durationMin: Math.max(1, Math.round((Date.now() - a.startedAt) / 60000)),
          exercises,
          volumeKg,
        };
        set({ active: null, restUntil: null });
        return session;
      },

      discard: () => set({ active: null, restUntil: null }),
    }),
    { name: "workoutnow-session", version: 1 }
  )
);
