// PDF report of everything the app knows about you: profile, targets, weight log, personal bests,
// workout and cardio history, saved exercises. Built in the browser; nothing is uploaded.

import type { jsPDF as JsPDF } from "jspdf";
import type { FavoriteExercise, LoggedSession } from "./types";
import type { Settings, WeightEntry } from "@/store/log";
import { ACTIVITY, EXPERIENCE, PROFILE_GOALS, bmi, targets } from "./profile";
import { bests } from "./progress";
import { LB_PER_KG } from "./training";
import { ZONES } from "./cardio";

export interface ReportData {
  settings: Settings;
  sessions: LoggedSession[];
  weights: WeightEntry[];
  favorites: FavoriteExercise[];
}

// A4 in millimetres
const W = 210;
const H = 297;
const M = 16;
const INK: RGB = [17, 17, 19];
const MUTED: RGB = [110, 110, 116];
const LINE: RGB = [228, 228, 224];
const SOFT: RGB = [246, 246, 243];
const VOLT: RGB = [196, 240, 50];
const VOLT_INK: RGB = [98, 128, 0];
type RGB = [number, number, number];

/** The standard PDF fonts only cover Latin-1; swap the few symbols we use for safe ones. */
const clean = (s: string) =>
  s
    .replace(/[≈~]/g, "approx. ")
    .replace(/[₂²]/g, "2")
    .replace(/≥/g, ">=")
    .replace(/≤/g, "<=")
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/[^\x20-\x7E\u00A0-\u00FF\u2013\u2014\u2022]/g, "");

const fmtDate = (iso: string) =>
  new Date(iso.length === 10 ? `${iso}T12:00:00` : iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

async function logoDataUrl(): Promise<string | null> {
  try {
    const img = new Image();
    img.src = "/logo.png";
    await img.decode();
    const size = 256;
    const c = document.createElement("canvas");
    c.width = c.height = size;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, size, size);
    // Same crop as the in-app LogoMark: mark centred at (234, 153), 292 px wide, filling 82% of the tile.
    const scale = (size * 0.82) / 292;
    ctx.drawImage(img, size / 2 - 234 * scale, size / 2 - 153 * scale, img.width * scale, img.height * scale);
    return c.toDataURL("image/png");
  } catch {
    return null;
  }
}

export async function buildReport(data: ReportData): Promise<Blob> {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const { settings: st, weights, favorites } = data;
  const sessions = [...data.sessions].sort((a, b) => +new Date(b.completedAt) - +new Date(a.completedAt));
  const lb = st.unit === "lb";
  const unit = lb ? "lb" : "kg";
  const mass = (kg: number, digits = 1) =>
    `${(lb ? kg * LB_PER_KG : kg).toLocaleString("en-US", { maximumFractionDigits: digits, minimumFractionDigits: 0 })} ${unit}`;
  const now = new Date();
  let y = 0;

  // ── drawing helpers ──
  const color = (c: RGB) => doc.setTextColor(c[0], c[1], c[2]);
  const fill = (c: RGB) => doc.setFillColor(c[0], c[1], c[2]);
  const stroke = (c: RGB) => doc.setDrawColor(c[0], c[1], c[2]);
  const font = (size: number, style: "normal" | "bold" = "normal", c: RGB = INK) => {
    doc.setFont("helvetica", style);
    doc.setFontSize(size);
    color(c);
  };
  const text = (s: string, x: number, yy: number, opts?: Parameters<JsPDF["text"]>[3]) => doc.text(clean(s), x, yy, opts);
  const wrap = (s: string, width: number) => doc.splitTextToSize(clean(s), width) as string[];

  const newPage = () => {
    doc.addPage();
    y = M + 4;
  };
  const room = (h: number) => {
    if (y + h > H - M - 8) newPage();
  };
  const section = (title: string, sub?: string) => {
    room(22);
    y += 6;
    fill(VOLT);
    doc.rect(M, y - 4.2, 1.4, 5.4, "F");
    font(14, "bold");
    text(title, M + 4, y);
    if (sub) {
      font(9, "normal", MUTED);
      text(sub, W - M, y, { align: "right" });
    }
    y += 6;
  };

  /** Simple table with a header row, zebra rows and page breaks that repeat the header. */
  const table = (cols: { label: string; w: number; align?: "left" | "right" }[], rows: string[][]) => {
    const pad = 2.5;
    const xs: number[] = [];
    let x = M;
    for (const c of cols) {
      xs.push(x);
      x += c.w;
    }
    const header = () => {
      fill(INK);
      doc.roundedRect(M, y, W - 2 * M, 7, 1.2, 1.2, "F");
      font(8, "bold", [255, 255, 255]);
      cols.forEach((c, i) => text(c.label.toUpperCase(), c.align === "right" ? xs[i] + c.w - pad : xs[i] + pad, y + 4.7, { align: c.align ?? "left" }));
      y += 7;
    };
    header();
    rows.forEach((r, ri) => {
      font(9);
      const lines = r.map((cell, i) => wrap(cell, cols[i].w - 2 * pad));
      const h = Math.max(...lines.map((l) => l.length)) * 4 + 3;
      if (y + h > H - M - 8) {
        newPage();
        header();
        font(9);
      }
      if (ri % 2 === 1) {
        fill(SOFT);
        doc.rect(M, y, W - 2 * M, h, "F");
      }
      lines.forEach((l, i) => {
        color(i === 0 ? INK : [60, 60, 66]);
        doc.text(l, cols[i].align === "right" ? xs[i] + cols[i].w - pad : xs[i] + pad, y + 4.6, { align: cols[i].align ?? "left" });
      });
      y += h;
    });
    stroke(LINE);
    doc.line(M, y, W - M, y);
    y += 4;
  };

  const empty = (msg: string) => {
    font(9.5, "normal", MUTED);
    text(msg, M, y + 2);
    y += 8;
  };

  // ── cover band ──
  fill(INK);
  doc.rect(0, 0, W, 38, "F");
  fill(VOLT);
  doc.rect(0, 38, W, 1.2, "F");
  const logo = await logoDataUrl();
  if (logo) {
    fill([255, 255, 255]);
    doc.roundedRect(M, 11, 16, 16, 4, 4, "F");
    doc.addImage(logo, "PNG", M + 1.4, 12.4, 13.2, 13.2);
  }
  const tx = logo ? M + 21 : M;
  font(20, "bold", [255, 255, 255]);
  text("WorkoutNow", tx, 19.5);
  font(10.5, "normal", [190, 190, 196]);
  text("Training report", tx, 26);
  font(9, "normal", [190, 190, 196]);
  text(`Generated ${fmtDate(now.toISOString())}`, W - M, 19.5, { align: "right" });
  if (sessions.length) {
    const first = sessions[sessions.length - 1].completedAt;
    text(`${fmtDate(first)} – ${fmtDate(sessions[0].completedAt)}`, W - M, 26, { align: "right" });
  }
  y = 50;

  // ── summary tiles ──
  const strength = sessions.filter((s) => s.kind === "strength");
  const cardio = sessions.filter((s) => s.kind === "cardio");
  const last30 = sessions.filter((s) => +now - +new Date(s.completedAt) < 30 * 864e5).length;
  const totalMin = sessions.reduce((n, s) => n + (s.durationMin || 0), 0);
  const volume = strength.reduce((n, s) => n + (s.volumeKg || 0), 0);
  const cardioMin = cardio.reduce((n, s) => n + (s.durationMin || 0), 0);
  const tiles: [string, string][] = [
    ["Workouts", String(sessions.length)],
    ["Last 30 days", String(last30)],
    ["Training time", totalMin >= 120 ? `${Math.round(totalMin / 60)} h` : `${totalMin} min`],
    ["Weight lifted", volume ? mass(volume, 0) : "–"],
    ["Cardio", `${cardioMin} min`],
  ];
  const gap = 3;
  const tw = (W - 2 * M - gap * (tiles.length - 1)) / tiles.length;
  tiles.forEach(([label, value], i) => {
    const x = M + i * (tw + gap);
    fill(SOFT);
    doc.roundedRect(x, y, tw, 20, 2.5, 2.5, "F");
    font(7.5, "bold", MUTED);
    text(label.toUpperCase(), x + 3.5, y + 6.5);
    font(14, "bold");
    text(value, x + 3.5, y + 15, { maxWidth: tw - 6 });
  });
  y += 26;

  // ── profile & targets ──
  section("Profile and daily targets");
  const goal = PROFILE_GOALS.find((g) => g.key === st.goal);
  const t = targets(st);
  const b = bmi(st);
  const profileRows: [string, string][] = [
    ["Goal", goal?.label ?? "Not set"],
    ["Sex / age", [st.sex ? st.sex[0].toUpperCase() + st.sex.slice(1) : null, st.age ? `${st.age} years` : null].filter(Boolean).join(", ") || "–"],
    ["Height", st.heightCm ? `${st.heightCm} cm` : "–"],
    ["Current weight", st.weightKg ? mass(st.weightKg) : "–"],
    ["Target weight", st.targetWeightKg ? mass(st.targetWeightKg) : "–"],
    ["BMI", b ? `${b.value.toFixed(1)} (${b.label})` : "–"],
    ["Experience", EXPERIENCE.find((e) => e.key === st.experience)?.label ?? "–"],
    ["Activity", ACTIVITY.find((a) => a.key === st.activity)?.label ?? "–"],
  ];
  const targetRows: [string, string][] = [
    ["Calories", t.calories ? `${t.calories.toLocaleString("en-US")} kcal/day` : "Add sex, age, height and weight"],
    ["Maintenance", t.maintenance ? `${t.maintenance.toLocaleString("en-US")} kcal/day` : "–"],
    ["Protein", t.protein ? `${t.protein[0]}–${t.protein[1]} g/day` : "–"],
    ["Cardio", `${t.cardioMin} min/week`],
    ["Strength days", `${t.strengthDays} per week`],
    ["Healthy pace", t.pace
        ? (() => {
            const [lo, hi] = t.pace.map(Math.abs).sort((a, b) => a - b);
            return `${t.pace[0] < 0 ? "Lose" : "Gain"} ${mass(lo, 2)}–${mass(hi, 2)} per week`;
          })()
        : "–"],
  ];
  const colW = (W - 2 * M - 6) / 2;
  const kv = (rows: [string, string][], x: number, y0: number) => {
    let yy = y0;
    for (const [k, v] of rows) {
      font(8.5, "normal", MUTED);
      text(k, x, yy);
      font(9.5, "bold");
      const l = wrap(v, colW - 34);
      doc.text(l, x + 34, yy);
      yy += 4.4 * l.length + 1.6;
    }
    return yy;
  };
  room(50);
  const yl = kv(profileRows, M, y + 2);
  const yr = kv(targetRows, M + colW + 6, y + 2);
  y = Math.max(yl, yr) + 1;
  font(7.5, "normal", MUTED);
  const note = wrap(
    "Targets: Mifflin–St Jeor × activity factor; deficit and pace per Helms et al. 2014 and ACSM; protein per Morton et al. 2018; activity per WHO 2020. Population estimates, not medical advice.",
    W - 2 * M
  );
  doc.text(note, M, y);
  y += note.length * 3.4 + 2;

  // ── weight log ──
  section("Weight log", weights.length ? `${weights.length} entries` : undefined);
  if (!weights.length) empty("No weigh-ins logged yet.");
  else {
    const sorted = [...weights].sort((a, b) => a.date.localeCompare(b.date));
    const first = sorted[0];
    const last = sorted[sorted.length - 1];
    const diff = last.kg - first.kg;
    font(9.5, "normal", MUTED);
    text(
      `${mass(first.kg)} on ${fmtDate(first.date)}  to  ${mass(last.kg)} on ${fmtDate(last.date)}   (${diff > 0 ? "+" : diff < 0 ? "–" : "±"}${mass(Math.abs(diff))})`,
      M,
      y + 1
    );
    y += 6;
    const rows = [...sorted].reverse().map((w, i, arr) => {
      const prev = arr[i + 1];
      const d = prev ? w.kg - prev.kg : 0;
      return [fmtDate(w.date), mass(w.kg), prev ? `${d > 0 ? "+" : d < 0 ? "–" : "±"}${mass(Math.abs(d))}` : "–"];
    });
    table(
      [
        { label: "Date", w: 70 },
        { label: "Weight", w: 54, align: "right" },
        { label: "Change", w: W - 2 * M - 124, align: "right" },
      ],
      rows
    );
  }

  // ── personal bests ──
  const pr = [...bests(sessions).values()].sort((a, b) => b.e1rm - a.e1rm);
  section("Personal bests", pr.length ? "Estimated 1-rep max (Epley)" : undefined);
  if (!pr.length) empty("Log weights on your sets to see personal bests.");
  else
    table(
      [
        { label: "Exercise", w: 78 },
        { label: "Best set", w: 36, align: "right" },
        { label: "Est. 1RM", w: 30, align: "right" },
        { label: "Date", w: W - 2 * M - 144, align: "right" },
      ],
      pr.map((p) => [p.name, `${p.reps} × ${mass(p.weightKg)}`, mass(p.e1rm), fmtDate(p.date)])
    );

  // ── history ──
  section("Workout history", sessions.length ? `${strength.length} strength · ${cardio.length} cardio` : undefined);
  if (!sessions.length) empty("No workouts logged yet.");
  for (const s of sessions) {
    const lines: string[][] = [];
    if (s.kind === "cardio" && s.cardio) {
      const zones = s.cardio.zoneMinutes
        .map((m, i) => (m > 0 ? `Z${i + 1} ${ZONES[i]?.name ?? ""} ${Math.round(m)} min` : null))
        .filter(Boolean)
        .join("   ");
      lines.push(wrap(`${s.cardio.modality ? s.cardio.modality[0].toUpperCase() + s.cardio.modality.slice(1) : "Cardio"}${zones ? `   ·   ${zones}` : ""}`, W - 2 * M - 8));
    }
    for (const e of s.exercises) {
      const sets = e.sets.length
        ? e.sets.map((x) => (x.weightKg ? `${x.reps} × ${mass(x.weightKg)}` : `${x.reps} reps`)).join("  ·  ")
        : "–";
      lines.push(wrap(`${e.name}:  ${sets}`, W - 2 * M - 8));
    }
    const bodyH = lines.reduce((n, l) => n + l.length * 4, 0);
    room(Math.min(bodyH, 60) + 16);

    // card header
    fill(SOFT);
    doc.roundedRect(M, y, W - 2 * M, 9, 1.6, 1.6, "F");
    fill(s.kind === "cardio" ? [86, 140, 255] : VOLT_INK);
    doc.circle(M + 4, y + 4.5, 1.2, "F");
    font(10, "bold");
    text(s.title || (s.kind === "cardio" ? "Cardio" : "Workout"), M + 8, y + 5.9, { maxWidth: 110 });
    font(8.5, "normal", MUTED);
    const meta = [
      fmtDate(s.completedAt),
      `${s.durationMin} min`,
      s.kind === "strength" && s.volumeKg ? mass(s.volumeKg, 0) : null,
    ]
      .filter(Boolean)
      .join("   ·   ");
    text(meta, W - M - 3, y + 5.9, { align: "right" });
    y += 12;

    font(8.8, "normal", [55, 55, 60]);
    for (const l of lines) {
      if (y + l.length * 4 > H - M - 8) newPage();
      doc.text(l, M + 4, y + 1);
      y += l.length * 4;
    }
    y += 3;
  }

  // ── favorites ──
  if (favorites.length) {
    section("Saved exercises", `${favorites.length}`);
    const half = Math.ceil(favorites.length / 2);
    const rows = Array.from({ length: half }, (_, i) => [favorites[i]?.name ?? "", favorites[i + half]?.name ?? ""]);
    table(
      [
        { label: "Exercise", w: (W - 2 * M) / 2 },
        { label: "Exercise", w: (W - 2 * M) / 2 },
      ],
      rows
    );
  }

  // ── footer on every page ──
  const pages = doc.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i);
    stroke(LINE);
    doc.line(M, H - M + 2, W - M, H - M + 2);
    font(7.5, "normal", MUTED);
    text("WorkoutNow · free and open source · estimates, not medical advice", M, H - M + 6.5);
    text(`Page ${i} of ${pages}`, W - M, H - M + 6.5, { align: "right" });
  }

  return doc.output("blob");
}

export async function downloadReport(data: ReportData) {
  const blob = await buildReport(data);
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `workoutnow-report-${new Date().toISOString().slice(0, 10)}.pdf`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
