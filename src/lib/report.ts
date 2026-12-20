// PDF report of everything the app knows about you: profile, targets, weight log, personal bests,
// workout and cardio history, saved exercises. Built in the browser; nothing is uploaded.

import type { jsPDF as JsPDF } from "jspdf";
import type { FavoriteExercise, LoggedSession } from "./types";
import type { Settings, WeightEntry } from "@/store/log";
import { ACTIVITY, EXPERIENCE, PROFILE_GOALS, bmi, targets } from "./profile";
import { bests } from "./progress";
import { LB_PER_KG } from "./training";
import { ZONES } from "./cardio";
import { INTL, fmtDate as fmtDateIntl, fmtNumber, translator, type Locale } from "@/i18n";
import { exName } from "@/i18n/exercises";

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
let RTL = false;
const clean = (s: string) =>
  (RTL ? s.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x660)) : s)
    .replace(/[≈~]/g, "approx. ")
    .replace(/[₂²]/g, "2")
    .replace(/≥/g, ">=")
    .replace(/≤/g, "<=")
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/œ/g, "oe")
    .replace(/Œ/g, "OE")
    .replace(RTL ? /[^\x20-\x7E\u00A0-\u00FF\u2013\u2014\u2022\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/g : /[^\x20-\x7E\u00A0-\u00FF\u2013\u2014\u2022]/g, "");

let LOCALE: Locale = "en";
const fmtDate = (iso: string) => fmtDateIntl(iso, { day: "numeric", month: "short", year: "numeric" }, LOCALE);

/** Arabic PDF fonts: IBM Plex Sans Arabic merged with its Latin subset, so numbers and names render too. */
async function loadArabicFonts(doc: JsPDF) {
  for (const [file, style] of [["Regular", "normal"], ["Bold", "bold"]] as const) {
    const buf = await (await fetch(`/fonts/PlexArabic-${file}.ttf`)).arrayBuffer();
    let bin = "";
    const bytes = new Uint8Array(buf);
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    doc.addFileToVFS(`PlexArabic-${file}.ttf`, btoa(bin));
    doc.addFont(`PlexArabic-${file}.ttf`, "PlexArabic", style);
  }
}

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

export async function buildReport(data: ReportData, locale: Locale = "en"): Promise<Blob> {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  LOCALE = locale;
  RTL = locale === "ar";
  if (RTL) await loadArabicFonts(doc);
  const t = translator(locale);
  const exn = (id: string, name: string) => exName(id, name);
  const X = (x: number) => (RTL ? W - x : x);
  const flip = (a?: "left" | "right" | "center") => (RTL ? (a === "right" ? "left" : a === "center" ? "center" : "right") : (a ?? "left"));
  const nf = (n: number, o?: Intl.NumberFormatOptions) => fmtNumber(n, o, locale);
  const { settings: st, weights, favorites } = data;
  const sessions = [...data.sessions].sort((a, b) => +new Date(b.completedAt) - +new Date(a.completedAt));
  const lb = st.unit === "lb";
  const unit = RTL ? (lb ? "رطل" : "كغ") : lb ? "lb" : "kg";
  const mass = (kg: number, digits = 1) =>
    `${nf(lb ? kg * LB_PER_KG : kg, { maximumFractionDigits: digits, minimumFractionDigits: 0 })} ${unit}`;
  const now = new Date();
  let y = 0;

  // ── drawing helpers ──
  const color = (c: RGB) => doc.setTextColor(c[0], c[1], c[2]);
  const fill = (c: RGB) => doc.setFillColor(c[0], c[1], c[2]);
  const stroke = (c: RGB) => doc.setDrawColor(c[0], c[1], c[2]);
  const font = (size: number, style: "normal" | "bold" = "normal", c: RGB = INK) => {
    doc.setFont(RTL ? "PlexArabic" : "helvetica", style);
    doc.setFontSize(size);
    color(c);
  };
  const text = (s: string, x: number, yy: number, opts?: Parameters<JsPDF["text"]>[3]) =>
    doc.text(clean(s), X(x), yy, { ...opts, align: flip(opts?.align as "left" | "right" | undefined), ...(RTL ? { lang: "ar" } : {}) } as never);
  const lines = (l: string[], x: number, yy: number, align?: "left" | "right") =>
    doc.text(l, X(x), yy, { align: flip(align), ...(RTL ? { lang: "ar" } : {}) } as never);
  /** Rectangles mirror in right-to-left layouts. */
  const rect = (x: number, yy: number, w: number, h: number, style: string, r = 0) => {
    const rx = RTL ? W - x - w : x;
    if (r) doc.roundedRect(rx, yy, w, h, r, r, style);
    else doc.rect(rx, yy, w, h, style);
  };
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
    rect(M, y - 4.2, 1.4, 5.4, "F");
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
      rect(M, y, W - 2 * M, 7, "F", 1.2);
      font(8, "bold", [255, 255, 255]);
      cols.forEach((c, i) => text(RTL ? c.label : c.label.toUpperCase(), c.align === "right" ? xs[i] + c.w - pad : xs[i] + pad, y + 4.7, { align: c.align ?? "left" }));
      y += 7;
    };
    header();
    rows.forEach((r, ri) => {
      font(9);
      const cells = r.map((cell, i) => wrap(cell, cols[i].w - 2 * pad));
      const h = Math.max(...cells.map((l) => l.length)) * 4 + 3;
      if (y + h > H - M - 8) {
        newPage();
        header();
        font(9);
      }
      if (ri % 2 === 1) {
        fill(SOFT);
        rect(M, y, W - 2 * M, h, "F");
      }
      cells.forEach((l, i) => {
        color(i === 0 ? INK : [60, 60, 66]);
        lines(l, cols[i].align === "right" ? xs[i] + cols[i].w - pad : xs[i] + pad, y + 4.6, cols[i].align ?? "left");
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
    rect(M, 11, 16, 16, "F", 4);
    doc.addImage(logo, "PNG", RTL ? W - M - 1.4 - 13.2 : M + 1.4, 12.4, 13.2, 13.2);
  }
  const tx = logo ? M + 21 : M;
  font(20, "bold", [255, 255, 255]);
  text("WorkoutNow", tx, 19.5);
  font(10.5, "normal", [190, 190, 196]);
  text(t("report.title"), tx, 26);
  font(9, "normal", [190, 190, 196]);
  text(t("report.generated", { date: fmtDate(now.toISOString()) }), W - M, 19.5, { align: "right" });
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
    [t("report.workouts"), nf(sessions.length)],
    [t("report.last30"), nf(last30)],
    [t("report.trainingTime"), totalMin >= 120 ? `${nf(Math.round(totalMin / 60))} ${t("report.hoursShort")}` : t("report.min", { n: totalMin })],
    [t("report.weightLifted"), volume ? mass(volume, 0) : "–"],
    [t("report.cardio"), t("report.min", { n: cardioMin })],
  ];
  const gap = 3;
  const tw = (W - 2 * M - gap * (tiles.length - 1)) / tiles.length;
  tiles.forEach(([label, value], i) => {
    const x = M + i * (tw + gap);
    fill(SOFT);
    rect(x, y, tw, 20, "F", 2.5);
    font(7.5, "bold", MUTED);
    text(RTL ? label : label.toUpperCase(), x + 3.5, y + 6.5);
    font(14, "bold");
    text(value, x + 3.5, y + 15, { maxWidth: tw - 6 });
  });
  y += 26;

  // ── profile & targets ──
  section(t("report.profileTargets"));
  const goal = PROFILE_GOALS.find((g) => g.key === st.goal);
  const tg = targets(st);
  const b = bmi(st);
  const profileRows: [string, string][] = [
    [t("report.goal"), goal?.label ?? t("report.notSet")],
    [t("report.sexAge"), [st.sex ? t(`me.${st.sex}`) : null, st.age ? t("report.years", { n: st.age }) : null].filter(Boolean).join(RTL ? "، " : ", ") || "–"],
    [t("report.height"), st.heightCm ? `${nf(st.heightCm)} ${t("me.cm")}` : "–"],
    [t("report.currentWeight"), st.weightKg ? mass(st.weightKg) : "–"],
    [t("report.targetWeight"), st.targetWeightKg ? mass(st.targetWeightKg) : "–"],
    [t("report.bmi"), b ? (RTL ? `${nf(b.value, { minimumFractionDigits: 1 })} · ${b.label}` : `${nf(b.value, { minimumFractionDigits: 1 })} (${b.label})`) : "–"],
    [t("report.experience"), EXPERIENCE.find((e) => e.key === st.experience)?.label ?? "–"],
    [t("report.activity"), ACTIVITY.find((a) => a.key === st.activity)?.label ?? "–"],
  ];
  const targetRows: [string, string][] = [
    [t("report.calories"), tg.calories ? t("report.perDay", { n: nf(tg.calories) }) : t("report.addStats")],
    [t("report.maintenance"), tg.maintenance ? t("report.perDay", { n: nf(tg.maintenance) }) : "–"],
    [t("report.protein"), tg.protein ? t("report.gramsDay", { range: `${tg.protein[0]}–${tg.protein[1]}` }) : "–"],
    [t("report.cardioTarget"), t("report.minWeek", { n: tg.cardioMin })],
    [t("report.strengthDays"), t("report.perWeek", { n: tg.strengthDays })],
    [t("report.healthyPace"), tg.pace
        ? (() => {
            const [lo, hi] = tg.pace.map(Math.abs).sort((a, b) => a - b);
            return t(tg.pace[0] < 0 ? "report.paceLose" : "report.paceGain", { lo: mass(lo, 2), hi: mass(hi, 2) });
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
      lines(l, x + 34, yy);
      yy += 4.4 * l.length + 1.6;
    }
    return yy;
  };
  room(50);
  const yl = kv(profileRows, M, y + 2);
  const yr = kv(targetRows, M + colW + 6, y + 2);
  y = Math.max(yl, yr) + 1;
  font(7.5, "normal", MUTED);
  const note = wrap(t("report.targetsNote"), W - 2 * M);
  lines(note, M, y);
  y += note.length * 3.4 + 2;

  // ── weight log ──
  section(t("report.weightLog"), weights.length ? t("report.entries", { n: weights.length }) : undefined);
  if (!weights.length) empty(t("report.noWeighIns"));
  else {
    const sorted = [...weights].sort((a, b) => a.date.localeCompare(b.date));
    const first = sorted[0];
    const last = sorted[sorted.length - 1];
    const diff = last.kg - first.kg;
    font(9.5, "normal", MUTED);
    text(
      t("report.weightRange", { a: mass(first.kg), da: fmtDate(first.date), b: mass(last.kg), db: fmtDate(last.date), diff: `${diff > 0 ? "+" : diff < 0 ? "–" : "±"}${mass(Math.abs(diff))}` }),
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
        { label: t("report.colDate"), w: 70 },
        { label: t("report.colWeight"), w: 54, align: "right" },
        { label: t("report.colChange"), w: W - 2 * M - 124, align: "right" },
      ],
      rows
    );
  }

  // ── personal bests ──
  const pr = [...bests(sessions).values()].sort((a, b) => b.e1rm - a.e1rm);
  section(t("report.bests"), pr.length ? t("report.bestsSub") : undefined);
  if (!pr.length) empty(t("report.noBests"));
  else
    table(
      [
        { label: t("report.colExercise"), w: 78 },
        { label: t("report.colBestSet"), w: 36, align: "right" },
        { label: t("report.colE1rm"), w: 30, align: "right" },
        { label: t("report.colDate"), w: W - 2 * M - 144, align: "right" },
      ],
      pr.map((p) => [exn(p.id, p.name), `${p.reps} × ${mass(p.weightKg)}`, mass(p.e1rm), fmtDate(p.date)])
    );

  // ── history ──
  section(t("report.history"), sessions.length ? t("report.historySub", { strength: strength.length, cardio: cardio.length }) : undefined);
  if (!sessions.length) empty(t("report.noWorkouts"));
  for (const s of sessions) {
    const body: string[][] = [];
    if (s.kind === "cardio" && s.cardio) {
      const zones = s.cardio.zoneMinutes
        .map((m, i) => (m > 0 ? `${t("cardio.zShort", { n: i + 1 })} ${ZONES[i]?.name ?? ""} ${t("report.min", { n: Math.round(m) })}` : null))
        .filter(Boolean)
        .join("   ");
      body.push(wrap(`${s.cardio.modality || t("report.cardio")}${zones ? `   ·   ${zones}` : ""}`, W - 2 * M - 8));
    }
    for (const e of s.exercises) {
      const sets = e.sets.length
        ? e.sets.map((x) => (x.weightKg ? `${x.reps} × ${mass(x.weightKg)}` : t("report.repsOnly", { n: x.reps }))).join("  ·  ")
        : "–";
      body.push(wrap(`${exn(e.id, e.name)}:  ${sets}`, W - 2 * M - 8));
    }
    const bodyH = body.reduce((n, l) => n + l.length * 4, 0);
    room(Math.min(bodyH, 60) + 16);

    // card header
    fill(SOFT);
    rect(M, y, W - 2 * M, 9, "F", 1.6);
    fill(s.kind === "cardio" ? [86, 140, 255] : VOLT_INK);
    doc.circle(X(M + 4), y + 4.5, 1.2, "F");
    font(10, "bold");
    text(s.title || (s.kind === "cardio" ? t("report.cardio") : t("report.workout")), M + 8, y + 5.9, { maxWidth: 110 });
    font(8.5, "normal", MUTED);
    const meta = [
      fmtDate(s.completedAt),
      t("report.min", { n: s.durationMin }),
      s.kind === "strength" && s.volumeKg ? mass(s.volumeKg, 0) : null,
    ]
      .filter(Boolean)
      .join("   ·   ");
    text(meta, W - M - 3, y + 5.9, { align: "right" });
    y += 12;

    font(8.8, "normal", [55, 55, 60]);
    for (const l of body) {
      if (y + l.length * 4 > H - M - 8) newPage();
      lines(l, M + 4, y + 1);
      y += l.length * 4;
    }
    y += 3;
  }

  // ── favorites ──
  if (favorites.length) {
    section(t("report.saved"), nf(favorites.length));
    const half = Math.ceil(favorites.length / 2);
    const rows = Array.from({ length: half }, (_, i) => [favorites[i] ? exn(favorites[i].id, favorites[i].name) : "", favorites[i + half] ? exn(favorites[i + half].id, favorites[i + half].name) : ""]);
    table(
      [
        { label: t("report.colExercise"), w: (W - 2 * M) / 2 },
        { label: t("report.colExercise"), w: (W - 2 * M) / 2 },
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
    text(t("report.footer"), M, H - M + 6.5);
    text(t("report.page", { i, n: pages }), W - M, H - M + 6.5, { align: "right" });
  }

  return doc.output("blob");
}

export async function downloadReport(data: ReportData, locale: Locale = "en") {
  const blob = await buildReport(data, locale);
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `workoutnow-report-${new Date().toISOString().slice(0, 10)}.pdf`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
