// Shared taxonomy for equipment and muscles.
// Keys match the free-exercise-db dataset (src/data/exercises.json).

export type EquipmentKey =
  | "body only"
  | "dumbbell"
  | "barbell"
  | "kettlebells"
  | "cable"
  | "machine"
  | "bands"
  | "e-z curl bar"
  | "exercise ball"
  | "other";

/** `photo` is an exercise id whose picture shows the equipment in use. */
export const EQUIPMENT: { key: EquipmentKey; label: string; hint: string; photo: string }[] = [
  { key: "body only", label: "Bodyweight", hint: "No gear needed", photo: "Pushups" },
  { key: "dumbbell", label: "Dumbbells", hint: "Free weights", photo: "Dumbbell_Bench_Press" },
  { key: "barbell", label: "Barbell", hint: "Bar & plates", photo: "Barbell_Squat" },
  { key: "kettlebells", label: "Kettlebell", hint: "Swings, presses", photo: "One-Arm_Kettlebell_Swings" },
  { key: "cable", label: "Cable", hint: "Pulley station", photo: "Cable_Crossover" },
  { key: "machine", label: "Machines", hint: "Selectorized", photo: "Leg_Press" },
  { key: "bands", label: "Bands", hint: "Resistance bands", photo: "Band_Pull_Apart" },
  { key: "e-z curl bar", label: "EZ bar", hint: "Curls, extensions", photo: "EZ-Bar_Curl" },
  { key: "exercise ball", label: "Stability ball", hint: "Core & balance", photo: "Exercise_Ball_Crunch" },
  { key: "other", label: "Bars & rings", hint: "Pull-up, dip, rings", photo: "Parallel_Bar_Dip" },
];

export const EQUIPMENT_PRESETS: { label: string; items: EquipmentKey[] }[] = [
  { label: "No equipment", items: ["body only"] },
  { label: "Home gym", items: ["body only", "dumbbell", "bands", "kettlebells"] },
  {
    label: "Full gym",
    items: ["body only", "dumbbell", "barbell", "cable", "machine", "e-z curl bar", "other"],
  },
];

export type MuscleKey =
  | "chest"
  | "shoulders"
  | "biceps"
  | "triceps"
  | "forearms"
  | "abdominals"
  | "lats"
  | "middle back"
  | "traps"
  | "lower back"
  | "glutes"
  | "quadriceps"
  | "hamstrings"
  | "calves"
  | "adductors"
  | "abductors";

export interface MuscleInfo {
  key: MuscleKey;
  label: string;
  group: "Upper body" | "Arms" | "Core" | "Lower body";
  /** Larger muscles get compound movements and earlier slots. */
  size: 1 | 2 | 3;
  /** Body map regions (see src/components/body/paths.ts). */
  front: string[];
  back: string[];
}

export const MUSCLES: MuscleInfo[] = [
  { key: "chest", label: "Chest", group: "Upper body", size: 3, front: ["chest"], back: [] },
  { key: "shoulders", label: "Shoulders", group: "Upper body", size: 2, front: ["front-shoulders"], back: ["rear-shoulders"] },
  { key: "lats", label: "Lats", group: "Upper body", size: 3, front: [], back: ["lats"] },
  { key: "middle back", label: "Upper back", group: "Upper body", size: 3, front: [], back: ["traps-middle"] },
  { key: "traps", label: "Traps", group: "Upper body", size: 1, front: ["traps"], back: ["traps"] },
  { key: "biceps", label: "Biceps", group: "Arms", size: 1, front: ["biceps"], back: [] },
  { key: "triceps", label: "Triceps", group: "Arms", size: 1, front: [], back: ["triceps"] },
  { key: "forearms", label: "Forearms", group: "Arms", size: 1, front: ["forearms"], back: ["forearms"] },
  { key: "abdominals", label: "Abs", group: "Core", size: 1, front: ["abdominals", "obliques"], back: [] },
  { key: "lower back", label: "Lower back", group: "Core", size: 2, front: [], back: ["lowerback"] },
  { key: "quadriceps", label: "Quads", group: "Lower body", size: 3, front: ["quads"], back: [] },
  { key: "hamstrings", label: "Hamstrings", group: "Lower body", size: 3, front: [], back: ["hamstrings"] },
  { key: "glutes", label: "Glutes", group: "Lower body", size: 3, front: [], back: ["glutes"] },
  { key: "calves", label: "Calves", group: "Lower body", size: 1, front: ["calves"], back: ["calves"] },
  { key: "adductors", label: "Adductors", group: "Lower body", size: 1, front: [], back: [] },
  { key: "abductors", label: "Abductors", group: "Lower body", size: 1, front: [], back: [] },
];

export const MUSCLE_BY_KEY = Object.fromEntries(MUSCLES.map((m) => [m.key, m])) as Record<
  MuscleKey,
  MuscleInfo
>;

export function muscleLabel(key: string): string {
  return MUSCLE_BY_KEY[key as MuscleKey]?.label ?? key.replace(/\b\w/g, (c) => c.toUpperCase());
}

export function equipmentLabel(key: string): string {
  return EQUIPMENT.find((e) => e.key === key)?.label ?? key;
}

/** Region id on the body map → muscle key. */
export function regionToMuscle(side: "front" | "back", region: string): MuscleKey | undefined {
  return MUSCLES.find((m) => (side === "front" ? m.front : m.back).includes(region))?.key;
}

export const MUSCLE_PRESETS: { label: string; items: MuscleKey[] }[] = [
  { label: "Push", items: ["chest", "shoulders", "triceps"] },
  { label: "Pull", items: ["lats", "middle back", "biceps", "traps"] },
  { label: "Legs", items: ["quadriceps", "hamstrings", "glutes", "calves"] },
  { label: "Upper", items: ["chest", "lats", "middle back", "shoulders", "biceps", "triceps"] },
  { label: "Lower", items: ["quadriceps", "hamstrings", "glutes", "calves", "abdominals"] },
  {
    label: "Full body",
    items: ["chest", "lats", "middle back", "shoulders", "quadriceps", "hamstrings", "glutes", "abdominals"],
  },
];

export function imageUrl(exerciseId: string, frame: 0 | 1 = 0): string {
  return `https://cdn.jsdelivr.net/gh/yuhonas/free-exercise-db@main/exercises/${exerciseId}/${frame}.jpg`;
}
