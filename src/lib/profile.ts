// Personal profile: goal, body stats and the daily targets that follow from them.
//
// References
// - Resting energy: Mifflin et al., Am J Clin Nutr 1990 (Mifflin–St Jeor), the most accurate
//   predictive equation in healthy adults (Frankenfield et al., J Am Diet Assoc 2005).
// - Activity factors 1.2 / 1.375 / 1.55 / 1.725 (standard multipliers used with the equation).
// - Weight loss pace 0.5–1 % of body weight per week to keep muscle (Helms et al., J Int Soc Sports Nutr 2014);
//   ~500 kcal/day deficit for ~0.5 kg/week (NIH; ACSM position stand, Donnelly et al., Med Sci Sports Exerc 2009).
//   Floors of 1,200 (women) / 1,500 (men) kcal without medical supervision (NIH/NHLBI guidance).
// - Lean gain: small surplus, ~0.25–0.5 % of body weight per week (Iraki et al., Sports 2019).
// - Protein: ~1.6 g/kg/day maximises muscle gain from training, upper bound 2.2 (Morton et al., Br J Sports Med 2018);
//   1.2–2.0 g/kg for active people (Thomas et al., ACSM/AND/DC position stand, 2016).
// - Weekly activity: WHO 2020 (Bull et al.); > 250 min/week for meaningful weight loss (Donnelly et al., 2009).
// - BMI categories: WHO.
// - Strength-training energy cost: 3.5 MET, Compendium of Physical Activities (Herrmann et al., 2024; code 02054).

import type { Goal } from "./training";

export type ProfileGoal = "lose" | "muscle" | "strength" | "endurance" | "health";
export type Sex = "male" | "female";
export type Experience = "beginner" | "intermediate" | "advanced";
export type Activity = "sedentary" | "light" | "moderate" | "very";

export const PROFILE_GOALS: {
  key: ProfileGoal;
  label: string;
  short: string;
  blurb: string;
  /** Default rep scheme in the workout builder. */
  train: Goal;
  /** Value of the FitnessGoal enum in the database. */
  db: "LOSE_WEIGHT" | "BUILD_MUSCLE" | "INCREASE_STRENGTH" | "IMPROVE_ENDURANCE" | "STAY_FIT";
}[] = [
  {
    key: "lose",
    label: "Lose weight",
    short: "Lose fat",
    blurb: "Lose fat and keep your muscle. Lifting plus a calorie deficit.",
    train: "muscle",
    db: "LOSE_WEIGHT",
  },
  { key: "muscle", label: "Build muscle", short: "Build muscle", blurb: "Grow muscle with 8–15 rep sets and a small surplus.", train: "muscle", db: "BUILD_MUSCLE" },
  { key: "strength", label: "Get stronger", short: "Strength", blurb: "Lift heavier on the big lifts with lower reps.", train: "strength", db: "INCREASE_STRENGTH" },
  { key: "endurance", label: "Improve endurance", short: "Endurance", blurb: "Go longer and recover faster. More cardio, lighter sets.", train: "endurance", db: "IMPROVE_ENDURANCE" },
  { key: "health", label: "Stay fit & healthy", short: "Health", blurb: "Hit the weekly guidelines and feel good.", train: "muscle", db: "STAY_FIT" },
];

export const EXPERIENCE: { key: Experience; label: string; hint: string }[] = [
  { key: "beginner", label: "New", hint: "Under 1 year" },
  { key: "intermediate", label: "Some", hint: "1–3 years" },
  { key: "advanced", label: "Lots", hint: "3+ years" },
];

export const ACTIVITY: { key: Activity; label: string; hint: string; factor: number }[] = [
  { key: "sedentary", label: "Mostly sitting", hint: "Desk job, little walking", factor: 1.2 },
  { key: "light", label: "Lightly active", hint: "Training 1–3 days a week", factor: 1.375 },
  { key: "moderate", label: "Active", hint: "Training 3–5 days a week", factor: 1.55 },
  { key: "very", label: "Very active", hint: "Hard training 6–7 days or a physical job", factor: 1.725 },
];

export interface Profile {
  goal?: ProfileGoal;
  sex?: Sex;
  age?: number;
  heightCm?: number;
  weightKg?: number;
  targetWeightKg?: number;
  experience?: Experience;
  activity?: Activity;
  daysPerWeek?: number;
}

export function goalInfo(g?: ProfileGoal) {
  return PROFILE_GOALS.find((x) => x.key === g);
}

export function bmr(p: Profile): number | null {
  if (!p.sex || !p.age || !p.heightCm || !p.weightKg) return null;
  return Math.round(10 * p.weightKg + 6.25 * p.heightCm - 5 * p.age + (p.sex === "male" ? 5 : -161));
}

export function maintenance(p: Profile): number | null {
  const b = bmr(p);
  if (!b) return null;
  const f = ACTIVITY.find((a) => a.key === (p.activity ?? "light"))!.factor;
  return Math.round(b * f);
}

export interface Targets {
  calories: number | null;
  maintenance: number | null;
  calorieNote: string;
  protein: [number, number] | null;
  cardioMin: number;
  cardioNote: string;
  strengthDays: number;
  /** Healthy weekly change in kg (negative = loss). */
  pace: [number, number] | null;
}

const round10 = (n: number) => Math.round(n / 10) * 10;

export function targets(p: Profile): Targets {
  const tdee = maintenance(p);
  const kg = p.weightKg;
  const goal = p.goal ?? "health";
  let calories = tdee;
  let calorieNote = "Maintenance: what you burn on an average day.";
  let protein: [number, number] | null = kg ? [Math.round(kg * 1.2), Math.round(kg * 1.6)] : null;
  let pace: [number, number] | null = null;

  if (tdee) {
    if (goal === "lose") {
      const floor = p.sex === "female" ? 1200 : 1500;
      calories = Math.max(floor, tdee - 500);
      calorieNote = "About 500 kcal under maintenance, for roughly 0.5 kg a week.";
    } else if (goal === "muscle") {
      calories = tdee + 300;
      calorieNote = "A small surplus. Bigger ones mostly add fat.";
    } else if (goal === "strength") {
      calories = tdee + 200;
      calorieNote = "Maintenance or slightly above to fuel heavy sessions.";
    }
    calories = round10(calories!);
  }

  if (kg) {
    if (goal === "lose" || goal === "muscle" || goal === "strength") protein = [Math.round(kg * 1.6), Math.round(kg * 2.2)];
    if (goal === "lose") pace = [-Math.round(kg * 0.01 * 10) / 10, -Math.round(kg * 0.005 * 10) / 10];
    if (goal === "muscle") pace = [Math.round(kg * 0.0025 * 10) / 10, Math.round(kg * 0.005 * 10) / 10];
  }

  const cardioMin = goal === "lose" ? 250 : goal === "endurance" ? 300 : 150;
  const cardioNote =
    goal === "lose"
      ? "More than 250 min a week is linked to meaningful weight loss."
      : goal === "endurance"
        ? "The top of the WHO range. Keep most of it in Zone 2."
        : "The WHO minimum for health. Zone 4–5 minutes count double.";

  const days = p.daysPerWeek ?? 3;
  const strengthDays = goal === "endurance" ? 2 : Math.max(2, Math.min(days, 6));

  return { calories, maintenance: tdee, calorieNote, protein, cardioMin, cardioNote, strengthDays, pace };
}

export function bmi(p: Profile): { value: number; label: string } | null {
  if (!p.heightCm || !p.weightKg) return null;
  const v = p.weightKg / (p.heightCm / 100) ** 2;
  const label = v < 18.5 ? "Underweight" : v < 25 ? "Healthy range" : v < 30 ? "Overweight" : "Obesity range";
  return { value: Math.round(v * 10) / 10, label };
}

/** Split that fits the training days and experience. Ids match src/lib/splits.ts. */
export function recommendSplit(p: Profile): string {
  const d = p.daysPerWeek ?? 3;
  if (d <= 3 || p.experience === "beginner") return d >= 4 ? "upper-lower" : "full-body";
  if (d === 4) return "upper-lower";
  if (d === 5) return "ppl-ul";
  return p.experience === "advanced" ? "arnold" : "ppl";
}

/** Estimated energy for a strength session (gross kcal). */
export function strengthKcal(minutes: number, kg?: number): number | null {
  if (!kg) return null;
  return Math.round(3.5 * kg * (minutes / 60));
}
