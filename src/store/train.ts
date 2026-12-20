"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { PlannedExercise } from "@/lib/types";
import type { Goal } from "@/lib/training";
import { tr } from "@/i18n";

// The API answers in English; show its errors in the active language.
const API_ERRORS: Record<string, string> = {
  "Pick at least one piece of equipment and one muscle.": "train.errors.pick",
  "No exercises match that equipment and those muscles. Try adding equipment.": "train.errors.none",
};

interface TrainState {
  step: 0 | 1 | 2;
  equipment: string[];
  muscles: string[];
  goal: Goal;
  count: number;
  workout: PlannedExercise[];
  missing: string[];
  title: string | null;
  loading: boolean;
  error: string | null;

  setStep: (s: 0 | 1 | 2) => void;
  toggleEquipment: (k: string) => void;
  setEquipment: (k: string[]) => void;
  toggleMuscle: (k: string) => void;
  setMuscles: (k: string[]) => void;
  setGoal: (g: Goal) => void;
  setCount: (n: number) => void;
  generate: () => Promise<boolean>;
  swap: (index: number) => Promise<boolean>;
  replaceAt: (index: number, ex: PlannedExercise) => void;
  removeAt: (index: number) => void;
  move: (index: number, dir: -1 | 1) => void;
  loadPlan: (p: { muscles: string[]; goal: Goal; count: number; title: string }) => void;
}

const toggle = (list: string[], k: string) => (list.includes(k) ? list.filter((x) => x !== k) : [...list, k]);

export const useTrain = create<TrainState>()(
  persist(
    (set, get) => ({
      step: 0,
      equipment: [],
      muscles: [],
      goal: "muscle",
      count: 6,
      workout: [],
      missing: [],
      title: null,
      loading: false,
      error: null,

      setStep: (step) => set({ step }),
      toggleEquipment: (k) => set((s) => ({ equipment: toggle(s.equipment, k) })),
      setEquipment: (equipment) => set({ equipment }),
      toggleMuscle: (k) => set((s) => ({ muscles: toggle(s.muscles, k), title: null })),
      setMuscles: (muscles) => set({ muscles, title: null }),
      setGoal: (goal) => set({ goal }),
      setCount: (count) => set({ count: Math.min(12, Math.max(3, count)) }),

      generate: async () => {
        const { equipment, muscles, goal, count } = get();
        set({ loading: true, error: null });
        try {
          const res = await fetch("/api/v1/workouts/generate", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ equipment, muscles, goal, count }),
          });
          const json = await res.json();
          if (!res.ok) throw new Error(tr(API_ERRORS[json.error] ?? "train.error"));
          set({ workout: json.data.exercises, missing: json.data.missing, loading: false });
          return true;
        } catch (e) {
          set({ loading: false, error: e instanceof TypeError ? tr("train.errors.network") : e instanceof Error ? e.message : tr("train.error") });
          return false;
        }
      },

      swap: async (index) => {
        const { workout, equipment, goal } = get();
        const current = workout[index];
        if (!current) return false;
        try {
          const res = await fetch("/api/v1/workouts/swap", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              muscle: current.focus,
              equipment,
              goal,
              mechanic: current.mechanic,
              exclude: workout.map((w) => w.id),
            }),
          });
          const json = await res.json();
          if (!res.ok || !json.data) return false;
          get().replaceAt(index, json.data);
          return true;
        } catch {
          return false;
        }
      },

      replaceAt: (index, ex) => set((s) => ({ workout: s.workout.map((w, i) => (i === index ? ex : w)) })),
      removeAt: (index) => set((s) => ({ workout: s.workout.filter((_, i) => i !== index) })),
      move: (index, dir) =>
        set((s) => {
          const j = index + dir;
          if (j < 0 || j >= s.workout.length) return s;
          const w = [...s.workout];
          [w[index], w[j]] = [w[j], w[index]];
          return { workout: w };
        }),

      loadPlan: ({ muscles, goal, count, title }) =>
        set((s) => ({ muscles, goal, count, title, step: s.equipment.length ? 2 : 0, workout: [], missing: [], error: null })),
    }),
    {
      name: "workoutnow-train",
      version: 2,
      partialize: (s) => ({
        step: s.step,
        equipment: s.equipment,
        muscles: s.muscles,
        goal: s.goal,
        count: s.count,
        workout: s.workout,
        missing: s.missing,
        title: s.title,
      }),
    }
  )
);
