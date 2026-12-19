// Cardio science: heart-rate zones, structured sessions and weekly targets.
//
// References
// - HRmax: Tanaka, Monahan & Seals, J Am Coll Cardiol 2001 — HRmax = 208 − 0.7 × age.
//   Individual error is roughly ±10 bpm; a measured max always wins.
// - Heart-rate reserve: Karvonen, Kentala & Mustala, 1957 — target = rest + % × (max − rest).
// - Five-zone model (50–100 % HRmax in 10 % bands): Edwards, "The Heart Rate Monitor Book", 1993;
//   the same bands are used by most sports watches.
// - Intensity classes: ACSM position stand, Garber et al., Med Sci Sports Exerc 2011.
// - Weekly targets: WHO guidelines on physical activity, Bull et al., Br J Sports Med 2020.
// - 4×4 intervals: Helgerud et al., Med Sci Sports Exerc 2007.
// - Sprint intervals: Burgomaster et al., J Appl Physiol 2005.
// - 20 s / 10 s protocol: Tabata et al., Med Sci Sports Exerc 1996.
// - Talk test: CDC, "Measuring Physical Activity Intensity"; Persinger et al., Med Sci Sports Exerc 2004.
// - Cardiovascular drift: Coyle & González-Alonso, Exerc Sport Sci Rev 2001.

export type ZoneIndex = 1 | 2 | 3 | 4 | 5;

export interface Zone {
  z: ZoneIndex;
  name: string;
  pct: [number, number];
  rpe: string;
  talk: string;
  purpose: string;
  /** How the zone feels. Talk-test wording follows CDC guidance on measuring intensity. */
  cues: string[];
  color: string;
}

export const ZONES: Zone[] = [
  {
    z: 1,
    name: "Recovery",
    pct: [0.5, 0.6],
    rpe: "1–2",
    talk: "Full conversation, nose breathing",
    purpose: "Warm-ups, cool-downs and active recovery between hard days.",
    cues: ["Breathing barely raised", "You could chat or even sing", "Feels almost too easy"],
    color: "rgb(var(--z1))",
  },
  {
    z: 2,
    name: "Endurance",
    pct: [0.6, 0.7],
    rpe: "3–4",
    talk: "Full sentences, steady breathing",
    purpose:
      "Aerobic base. Builds mitochondria, capillaries and fat oxidation. Most endurance volume belongs here.",
    cues: ["Breathing a little faster", "You can hold a conversation comfortably", "You could keep going for an hour or more"],
    color: "rgb(var(--z2))",
  },
  {
    z: 3,
    name: "Tempo",
    pct: [0.7, 0.8],
    rpe: "5–6",
    talk: "Short sentences",
    purpose: "Comfortably hard. Improves aerobic power and race-pace economy.",
    cues: ["Breathing deep and rhythmic", "Short sentences only", "Comfortably hard"],
    color: "rgb(var(--z3))",
  },
  {
    z: 4,
    name: "Threshold",
    pct: [0.8, 0.9],
    rpe: "7–8",
    talk: "A few words at a time",
    purpose: "Raises lactate threshold, so you can hold faster paces for longer. Efforts of 5–20 min.",
    cues: ["Breathing hard", "A few words at a time", "Hard but controlled"],
    color: "rgb(var(--z4))",
  },
  {
    z: 5,
    name: "VO₂ max",
    pct: [0.9, 1.0],
    rpe: "9–10",
    talk: "Can't talk",
    purpose: "Maximal aerobic capacity, the strongest single predictor of fitness. Intervals of 30 s–5 min.",
    cues: ["Breathing as hard as you can", "Speaking is not possible", "Sustainable for only a few minutes"],
    color: "rgb(var(--z5))",
  },
];

export function estimateHrMax(age: number): number {
  return Math.round(208 - 0.7 * age);
}

export interface HeartProfile {
  age?: number;
  restingHr?: number;
  maxHr?: number;
}

export function resolveHrMax(p: HeartProfile): number | null {
  if (p.maxHr && p.maxHr > 100) return p.maxHr;
  if (p.age && p.age >= 10 && p.age <= 100) return estimateHrMax(p.age);
  return null;
}

/** Uses heart-rate reserve (Karvonen) when a resting HR is known, otherwise % of HRmax. */
export function zoneRange(zone: Zone, hrMax: number, restingHr?: number): [number, number] {
  const [lo, hi] = zone.pct;
  if (restingHr && restingHr > 30 && restingHr < hrMax) {
    const reserve = hrMax - restingHr;
    return [Math.round(restingHr + lo * reserve), Math.round(restingHr + hi * reserve)];
  }
  return [Math.round(lo * hrMax), Math.round(hi * hrMax)];
}

// ── Structured sessions ─────────────────────────────────────

export interface Phase {
  label: string;
  zone: ZoneIndex;
  seconds: number;
  /** Efforts above VO₂max where heart rate lags: "sprint" = all-out, "supramax" = Tabata's ~170 % VO₂max. */
  allOut?: "sprint" | "supramax";
}

export interface CardioSession {
  id: string;
  name: string;
  tag: string;
  summary: string;
  how: string;
  source?: string;
  /** Sessions with an adjustable main block. */
  adjustable?: { options: number[]; default: number };
  build: (mainMinutes?: number) => Phase[];
}

const min = (m: number) => Math.round(m * 60);

function repeat(times: number, work: Phase, rest: Phase): Phase[] {
  const out: Phase[] = [];
  for (let i = 0; i < times; i++) {
    out.push({ ...work, label: `${work.label} ${i + 1}/${times}` });
    if (i < times - 1) out.push(rest);
  }
  return out;
}

export const CARDIO_SESSIONS: CardioSession[] = [
  {
    id: "zone2",
    name: "Zone 2 base",
    tag: "Aerobic base",
    summary: "Long, steady and conversational. The foundation of every endurance plan.",
    how: "Keep heart rate in Zone 2 for the whole main block. If you can't speak in full sentences, slow down.",
    adjustable: { options: [20, 30, 45, 60, 90], default: 45 },
    build: (m = 45) => [
      { label: "Warm-up", zone: 1, seconds: min(5) },
      { label: "Steady", zone: 2, seconds: min(Math.max(10, m - 10)) },
      { label: "Cool-down", zone: 1, seconds: min(5) },
    ],
  },
  {
    id: "norwegian-4x4",
    name: "Norwegian 4×4",
    tag: "VO₂ max",
    summary: "4 × 4 min at 90–95 % HRmax with 3 min easy between. Well-studied for raising VO₂ max.",
    how: "Build into each 4-minute interval; heart rate should reach 90–95 % of max by the final 2 minutes. Recover actively at about 70 %.",
    source: "Helgerud et al., 2007",
    build: () => [
      { label: "Warm-up", zone: 2, seconds: min(10) },
      ...repeat(4, { label: "Interval", zone: 5, seconds: min(4) }, { label: "Active recovery", zone: 2, seconds: min(3) }),
      { label: "Cool-down", zone: 1, seconds: min(5) },
    ],
  },
  {
    id: "threshold",
    name: "Threshold 3×10",
    tag: "Lactate threshold",
    summary: "Three 10-minute blocks just under your threshold. Hard but controlled.",
    how: "Hold Zone 4 evenly. The last block should feel as hard as the first one felt fresh.",
    build: () => [
      { label: "Warm-up", zone: 2, seconds: min(10) },
      ...repeat(3, { label: "Threshold", zone: 4, seconds: min(10) }, { label: "Easy", zone: 1, seconds: min(2) }),
      { label: "Cool-down", zone: 1, seconds: min(8) },
    ],
  },
  {
    id: "tempo",
    name: "Tempo 20",
    tag: "Aerobic power",
    summary: "20 minutes comfortably hard, between easy and threshold.",
    how: "Settle into Zone 3. You should be able to speak in short phrases only.",
    build: () => [
      { label: "Warm-up", zone: 2, seconds: min(10) },
      { label: "Tempo", zone: 3, seconds: min(20) },
      { label: "Cool-down", zone: 1, seconds: min(10) },
    ],
  },
  {
    id: "sprint",
    name: "Sprint intervals",
    tag: "Anaerobic",
    summary: "4–6 all-out 30-second sprints with 4 minutes easy recovery. Very hard, very short.",
    how: "Each sprint is a true all-out effort. Heart rate lags behind, so go by effort, not the zone. Bike or rower recommended.",
    source: "Burgomaster et al., 2005",
    build: () => [
      { label: "Warm-up", zone: 2, seconds: min(8) },
      ...repeat(4, { label: "Sprint", zone: 5, seconds: 30, allOut: "sprint" }, { label: "Recover", zone: 1, seconds: min(4) }),
      { label: "Cool-down", zone: 1, seconds: min(5) },
    ],
  },
  {
    id: "20-10",
    name: "20 / 10 intervals",
    tag: "High intensity",
    summary: "8 rounds of 20 s hard and 10 s rest. Four brutal minutes after a proper warm-up.",
    how: "The original protocol was at 170 % of VO₂ max on a bike, which is beyond a sprint. Most people use it as 8 hard efforts; go by effort.",
    source: "Tabata et al., 1996",
    build: () => [
      { label: "Warm-up", zone: 2, seconds: min(10) },
      ...repeat(8, { label: "Hard", zone: 5, seconds: 20, allOut: "supramax" }, { label: "Rest", zone: 1, seconds: 10 }),
      { label: "Cool-down", zone: 1, seconds: min(5) },
    ],
  },
  {
    id: "recovery",
    name: "Recovery flush",
    tag: "Recovery",
    summary: "Easy movement to promote blood flow the day after hard training.",
    how: "Stay in Zone 1. It should feel almost too easy.",
    adjustable: { options: [15, 20, 30], default: 20 },
    build: (m = 20) => [{ label: "Easy", zone: 1, seconds: min(m) }],
  },
];

export const MODALITIES = ["Run", "Bike", "Row", "Incline walk", "Elliptical", "Swim", "Jump rope", "Stairs"] as const;

export function totalSeconds(phases: Phase[]): number {
  return phases.reduce((s, p) => s + p.seconds, 0);
}

export function zoneMinutes(phases: Phase[]): number[] {
  const out = [0, 0, 0, 0, 0];
  for (const p of phases) out[p.zone - 1] += p.seconds / 60;
  return out.map((v) => Math.round(v * 10) / 10);
}

/**
 * WHO 2020: 150–300 min/week moderate or 75–150 min vigorous (1 vigorous minute = 2 moderate).
 * We count Zones 2–3 as moderate and Zones 4–5 as vigorous (ACSM: moderate ≈ 64–76 %, vigorous ≈ 77–95 % HRmax).
 * Zone 1 is light activity and not counted.
 */
export function moderateEquivalent(zoneMins: number[]): number {
  const [, z2 = 0, z3 = 0, z4 = 0, z5 = 0] = zoneMins;
  return Math.round(z2 + z3 + 2 * (z4 + z5));
}

export const WHO_TARGET = { min: 150, max: 300 };

export interface Block {
  label: string;
  zone: ZoneIndex;
  seconds: number;
  count: number;
  start: number;
  end: number;
  allOut?: Phase["allOut"];
}

/** Collapses repeated intervals ("Interval 1/4", "Interval 2/4" …) into one row for tables. */
export function groupPhases(phases: Phase[]): Block[] {
  const out: Block[] = [];
  let t = 0;
  for (const p of phases) {
    const base = p.label.replace(/\s+\d+\/\d+$/, "");
    const hit = out.find((b) => b.label === base && b.zone === p.zone && b.seconds === p.seconds && b.allOut === p.allOut);
    if (hit) {
      hit.count++;
      hit.end = t + p.seconds;
    } else {
      out.push({ label: base, zone: p.zone, seconds: p.seconds, count: 1, start: t, end: t + p.seconds, allOut: p.allOut });
    }
    t += p.seconds;
  }
  return out;
}
