"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import {
  Activity as ActivityIcon,
  Beef,
  Check,
  Download,
  Dumbbell,
  FileText,
  Flame,
  HeartPulse,
  Info,
  Leaf,
  Medal,
  Timer,
  Trophy,
  Loader2,
} from "lucide-react";
import WeightCard from "@/components/me/WeightCard";
import AccountCard from "@/components/me/AccountCard";
import { useLog, useAllSessions, type Settings } from "@/store/log";
import { useTrain } from "@/store/train";
import { useMounted } from "@/hooks/useMounted";
import { ACTIVITY, EXPERIENCE, PROFILE_GOALS, bmi, recommendSplit, targets, type ProfileGoal } from "@/lib/profile";
import { SPLITS } from "@/lib/splits";
import { bests } from "@/lib/progress";
import { LB_PER_KG } from "@/lib/training";

const GOAL_ICONS: Record<ProfileGoal, typeof Flame> = {
  lose: Flame,
  muscle: Dumbbell,
  strength: Trophy,
  endurance: HeartPulse,
  health: Leaf,
};

export default function MePage() {
  const mounted = useMounted();
  const settings = useLog((s) => s.settings);
  const update = useLog((s) => s.updateSettings);
  const sessions = useAllSessions();

  // Links like /me#account arrive before this client-rendered page exists; scroll once it does.
  useEffect(() => {
    if (!mounted || !window.location.hash) return;
    const el = document.getElementById(window.location.hash.slice(1));
    if (el) setTimeout(() => el.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
  }, [mounted]);

  if (!mounted) return <div className="mx-auto max-w-5xl px-4 pt-10 sm:px-6" />;

  const setGoal = (g: ProfileGoal) => {
    update({ goal: g, onboarded: true });
    useTrain.getState().setGoal(PROFILE_GOALS.find((x) => x.key === g)!.train);
  };

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6">
      <section className="pb-6 pt-8 sm:pt-12">
        <div className="eyebrow mb-4 flex items-center gap-2">
          <span className="h-1.5 w-1.5 rounded-full bg-glow-2" /> You
        </div>
        <h1 className="font-display text-[32px] font-bold leading-[1.05] tracking-tight sm:text-5xl">Your goal, your numbers.</h1>
        <p className="mt-2 max-w-xl text-muted sm:text-lg">
          Optional, stored on this device. It tunes your workouts, cardio and daily targets.
        </p>
      </section>

      {/* Goal */}
      <section>
        <h2 className="mb-3 font-display text-xl font-semibold">What&apos;s your goal?</h2>
        <div className="no-scrollbar -mx-4 flex snap-x scroll-px-4 gap-2.5 overflow-x-auto px-4 pb-1 sm:mx-0 sm:grid sm:grid-cols-5 sm:overflow-visible sm:px-0">
          {PROFILE_GOALS.map((g) => {
            const Icon = GOAL_ICONS[g.key];
            const on = settings.goal === g.key;
            return (
              <button
                key={g.key}
                onClick={() => setGoal(g.key)}
                aria-pressed={on}
                className={`relative flex w-[44vw] max-w-[190px] shrink-0 snap-start flex-col justify-between overflow-hidden rounded-[24px] border p-4 text-left transition active:scale-[0.98] sm:w-auto sm:max-w-none ${
                  on ? "border-transparent bg-ink text-on-ink shadow-lift" : "bg-surface/80 hover:bg-raised"
                }`}
              >
                <div className="flex items-start justify-between">
                  <span className={`flex h-10 w-10 items-center justify-center rounded-2xl ${on ? "bg-accent text-on-accent" : "bg-raised"}`}>
                    <Icon size={19} />
                  </span>
                  {on && <Check size={16} strokeWidth={3} />}
                </div>
                <div className="mt-6">
                  <div className="font-display text-[15px] font-semibold leading-tight">{g.label}</div>
                  <div className={`mt-1 text-xs leading-snug ${on ? "opacity-60" : "text-muted"}`}>{g.blurb}</div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      <div className="mt-6 grid gap-4 lg:grid-cols-[1.1fr_1fr]">
        <AboutYou settings={settings} update={update} />
        <div className="grid content-start gap-4">
          <TargetsCard settings={settings} />
          <PlanCard settings={settings} />
        </div>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[1.1fr_1fr]">
        <WeightCard />
        <RecordsCard sessions={sessions} unit={settings.unit} />
      </div>

      <section id="account" className="mt-10 scroll-mt-24">
        <h2 className="mb-3 font-display text-xl font-semibold">Account & data</h2>
        <div className="grid gap-4 lg:grid-cols-2">
          <AccountCard />
          <DataCard />
        </div>
      </section>

      <p className="mt-10 border-t pt-6 text-xs leading-relaxed text-faint">
        Calories: Mifflin–St Jeor equation (Mifflin et al., 1990) × activity factor. Deficit and pace: Helms et al., 2014; ACSM
        position stand, Donnelly et al., 2009. Protein: Morton et al., Br J Sports Med 2018; ACSM/AND/DC 2016. Weekly activity:
        WHO 2020. Strength estimates: Epley formula. These are population estimates, not medical advice. Speak to a doctor or a
        registered dietitian for personal guidance, especially if you are pregnant, have a medical condition, or a history of
        disordered eating.
      </p>
    </div>
  );
}

// ── About you ──────────────────────────────────────────────

function AboutYou({ settings, update }: { settings: Settings; update: (p: Partial<Settings>) => void }) {
  const lb = settings.unit === "lb";
  const showTarget = settings.goal === "lose" || settings.goal === "muscle";
  const num = (v: string, max: number) => {
    const n = parseFloat(v.replace(",", "."));
    return Number.isFinite(n) && n > 0 && n <= max ? n : undefined;
  };
  const kgFrom = (v: string) => {
    const n = num(v, 800);
    return n === undefined ? undefined : Math.round((lb ? n / LB_PER_KG : n) * 10) / 10;
  };
  const show = (kg?: number) => (kg === undefined ? undefined : Math.round((lb ? kg * LB_PER_KG : kg) * 10) / 10);

  return (
    <div className="card p-5 sm:p-6">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-lg font-semibold">About you</h2>
        <Segmented
          value={settings.unit}
          options={[
            { value: "kg", label: "kg" },
            { value: "lb", label: "lb" },
          ]}
          onChange={(v) => update({ unit: v as "kg" | "lb" })}
          small
        />
      </div>

      <div className="mt-4">
        <Label>Sex</Label>
        <Segmented
          value={settings.sex}
          options={[
            { value: "female", label: "Female" },
            { value: "male", label: "Male" },
          ]}
          onChange={(v) => update({ sex: v as "male" | "female" })}
        />
        <p className="mt-1.5 text-[11px] text-faint">Used only for the energy equation.</p>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-2">
        <NumField label="Age" suffix="yrs" value={settings.age} onChange={(v) => update({ age: num(v, 100) && Math.round(num(v, 100)!) })} />
        <NumField label="Height" suffix="cm" value={settings.heightCm} onChange={(v) => update({ heightCm: num(v, 250) })} />
        <NumField label="Weight" suffix={settings.unit} value={show(settings.weightKg)} decimal onChange={(v) => update({ weightKg: kgFrom(v) })} />
      </div>
      {showTarget && (
        <div className="mt-2 grid grid-cols-3 gap-2">
          <NumField
            label="Target weight"
            suffix={settings.unit}
            value={show(settings.targetWeightKg)}
            decimal
            onChange={(v) => update({ targetWeightKg: kgFrom(v) })}
          />
        </div>
      )}

      <div className="mt-5">
        <Label>Training experience</Label>
        <Segmented
          value={settings.experience}
          options={EXPERIENCE.map((e) => ({ value: e.key, label: e.label, hint: e.hint }))}
          onChange={(v) => update({ experience: v as Settings["experience"] })}
        />
      </div>

      <div className="mt-5">
        <Label>Days you can train each week</Label>
        <div className="grid grid-cols-5 gap-1.5">
          {[2, 3, 4, 5, 6].map((d) => (
            <button
              key={d}
              onClick={() => update({ daysPerWeek: d })}
              className={`num h-11 rounded-2xl border text-sm font-semibold transition ${
                settings.daysPerWeek === d ? "border-transparent bg-ink text-on-ink" : "bg-sunken hover:bg-raised"
              }`}
            >
              {d}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-5">
        <Label>Daily activity</Label>
        <div className="grid grid-cols-2 gap-1.5">
          {ACTIVITY.map((a) => {
            const on = settings.activity === a.key;
            return (
              <button
                key={a.key}
                onClick={() => update({ activity: a.key })}
                className={`rounded-2xl border px-3 py-2.5 text-left transition ${on ? "border-transparent bg-ink text-on-ink" : "bg-sunken hover:bg-raised"}`}
              >
                <div className="text-[13px] font-medium">{a.label}</div>
                <div className={`text-[11px] leading-snug ${on ? "opacity-60" : "text-muted"}`}>{a.hint}</div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ── Targets ────────────────────────────────────────────────

function TargetsCard({ settings }: { settings: Settings }) {
  const t = targets(settings);
  const b = bmi(settings);
  const lb = settings.unit === "lb";
  const w = (kg: number) => `${Math.abs(Math.round((lb ? kg * LB_PER_KG : kg) * 10) / 10)}`;
  const missing = [!settings.sex && "sex", !settings.age && "age", !settings.heightCm && "height", !settings.weightKg && "weight"].filter(
    Boolean
  ) as string[];

  return (
    <div className="relative overflow-hidden rounded-3xl border bg-surface/80 p-5 sm:p-6">
      <div
        className="pointer-events-none absolute inset-0"
        style={{ background: "radial-gradient(80% 70% at 100% 0%, rgb(var(--glow) / 0.22), transparent 70%)" }}
      />
      <div className="relative">
        <h2 className="font-display text-lg font-semibold">Daily targets</h2>
        {missing.length > 0 && (
          <p className="mt-1 text-sm text-muted">Add your {missing.join(", ")} to calculate calories{settings.weightKg ? "" : " and protein"}.</p>
        )}
        <div className="mt-4 grid grid-cols-2 gap-2">
          <Tile icon={<Flame size={15} />} label="Calories" value={t.calories ? t.calories.toLocaleString() : "—"} unit="kcal" />
          <Tile icon={<Beef size={15} />} label="Protein" value={t.protein ? `${t.protein[0]}–${t.protein[1]}` : "—"} unit="g" />
          <Tile icon={<Timer size={15} />} label="Cardio / week" value={String(t.cardioMin)} unit="min" />
          <Tile icon={<Dumbbell size={15} />} label="Strength / week" value={String(t.strengthDays)} unit="days" />
        </div>
        <ul className="mt-4 space-y-1.5 text-xs text-muted">
          {t.calories && (
            <li className="flex gap-1.5">
              <Info size={12} className="mt-0.5 shrink-0" />
              <span>{t.calorieNote} Maintenance ≈{" "}
              <span className="num text-fg">{t.maintenance?.toLocaleString()}</span> kcal.</span>
            </li>
          )}
          {t.pace && (
            <li className="flex gap-1.5">
              <Info size={12} className="mt-0.5 shrink-0" />
              <span>Healthy pace: {t.pace[0] < 0 ? "lose" : "gain"}{" "}
              <span className="num text-fg">
                {w(Math.min(Math.abs(t.pace[0]), Math.abs(t.pace[1])))}–{w(Math.max(Math.abs(t.pace[0]), Math.abs(t.pace[1])))}
              </span>{" "}
              {settings.unit} a week.</span>
            </li>
          )}
          <li className="flex gap-1.5">
            <Info size={12} className="mt-0.5 shrink-0" />
              <span>{t.cardioNote}</span>
            </li>
          {b && (
            <li className="flex gap-1.5">
              <Info size={12} className="mt-0.5 shrink-0" />
              <span>BMI <span className="num text-fg">{b.value}</span> ({b.label}). BMI can&apos;t tell muscle from fat, so treat it as a rough
              guide.</span>
            </li>
          )}
        </ul>
      </div>
    </div>
  );
}

function Tile({ icon, label, value, unit }: { icon: React.ReactNode; label: string; value: string; unit: string }) {
  return (
    <div className="rounded-2xl border bg-sunken/70 p-3.5">
      <div className="flex items-center gap-1.5 text-xs text-muted">
        {icon} {label}
      </div>
      <div className="mt-1.5 flex items-baseline gap-1">
        <span className="num font-display text-2xl font-bold tracking-tight">{value}</span>
        <span className="text-xs text-muted">{unit}</span>
      </div>
    </div>
  );
}

// ── Plan ───────────────────────────────────────────────────

function PlanCard({ settings }: { settings: Settings }) {
  const recId = recommendSplit(settings);
  const rec = SPLITS.find((s) => s.id === recId)!;
  const current = SPLITS.find((s) => s.id === settings.plan);
  return (
    <div className="card p-5 sm:p-6">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-lg font-semibold">Weekly plan</h2>
        <Link href="/splits" className="text-sm text-muted hover:text-fg">
          All splits
        </Link>
      </div>
      {current ? (
        <p className="mt-2 text-sm text-muted">
          You follow <span className="font-medium text-fg">{current.name}</span>, {current.daysPerWeek} days a week. Today&apos;s session shows on the Train
          tab.
        </p>
      ) : (
        <p className="mt-2 text-sm text-muted">
          For {settings.daysPerWeek ?? 3} days a week{settings.experience ? ` and ${EXPERIENCE.find((e) => e.key === settings.experience)!.hint.toLowerCase()} of training` : ""},{" "}
          <span className="font-medium text-fg">{rec.name}</span> is a good fit.
        </p>
      )}
      {(!current || current.id !== rec.id) && (
        <button onClick={() => useLog.getState().updateSettings({ plan: rec.id })} className="btn-primary mt-4 h-11 w-full text-sm">
          <ActivityIcon size={15} /> Follow {rec.name}
        </button>
      )}
      {current && (
        <button onClick={() => useLog.getState().updateSettings({ plan: undefined })} className="btn-quiet mt-2 h-10 w-full text-sm">
          Stop following a plan
        </button>
      )}
    </div>
  );
}

// ── Records ────────────────────────────────────────────────

function RecordsCard({ sessions, unit }: { sessions: ReturnType<typeof useAllSessions>; unit: "kg" | "lb" }) {
  const list = useMemo(
    () =>
      [...bests(sessions).values()]
        .sort((a, b) => b.e1rm - a.e1rm)
        .slice(0, 8),
    [sessions]
  );
  const f = (kg: number) => Math.round(unit === "lb" ? kg * LB_PER_KG : kg);
  return (
    <div className="card p-5 sm:p-6">
      <div className="eyebrow flex items-center gap-1.5">
        <Medal size={13} /> Personal records
      </div>
      {list.length === 0 ? (
        <p className="mt-4 rounded-2xl bg-sunken px-4 py-5 text-center text-sm text-muted">
          Log weighted sets and your best lifts show up here, with an estimated one-rep max.
        </p>
      ) : (
        <ul className="mt-3 divide-y">
          {list.map((b) => (
            <li key={b.id} className="flex items-center gap-3 py-2.5">
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-medium">{b.name}</div>
                <div className="num text-xs text-muted">
                  {f(b.weightKg)} {unit} × {b.reps} ·{" "}
                  {new Date(b.date).toLocaleDateString(undefined, { month: "short", day: "numeric" })}
                </div>
              </div>
              <div className="text-right">
                <div className="num font-display text-lg font-semibold">{f(b.e1rm)}</div>
                <div className="text-[10px] uppercase tracking-wider text-faint">est. 1RM</div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// ── Data ───────────────────────────────────────────────────

function DataCard() {
  const [busy, setBusy] = useState(false);
  const sessions = useAllSessions();
  const exportPdf = async () => {
    setBusy(true);
    try {
      const { downloadReport } = await import("@/lib/report");
      const { settings, weights, favorites } = useLog.getState();
      await downloadReport({ settings, sessions, weights, favorites });
      toast.success("Report downloaded");
    } catch (e) {
      console.error(e);
      toast.error("Could not create the PDF");
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="card p-5 sm:p-6">
      <div className="flex items-center gap-2 font-display text-lg font-semibold">
        <FileText size={18} /> Your report
      </div>
      <p className="mt-1 text-sm text-muted">
        Download a PDF with your profile, daily targets, weight log, personal bests and every workout. Made on your device.
      </p>
      <button onClick={exportPdf} disabled={busy} className="btn-ghost mt-4 h-11 w-full text-sm">
        {busy ? <Loader2 size={15} className="animate-spin" /> : <Download size={15} />} Export PDF
      </button>
    </div>
  );
}

// ── Small inputs ───────────────────────────────────────────

function Label({ children }: { children: React.ReactNode }) {
  return <div className="eyebrow mb-2">{children}</div>;
}

function Segmented({
  value,
  options,
  onChange,
  small = false,
}: {
  value?: string;
  options: { value: string; label: string; hint?: string }[];
  onChange: (v: string) => void;
  small?: boolean;
}) {
  return (
    <div className={`grid gap-1 rounded-2xl bg-sunken p-1 ${small ? "w-28" : ""}`} style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}>
      {options.map((o) => (
        <button
          key={o.value}
          onClick={() => onChange(o.value)}
          aria-pressed={value === o.value}
          className={`rounded-xl px-2 text-center font-medium transition ${small ? "py-1 text-xs" : "py-2 text-[13px]"} ${
            value === o.value ? "bg-surface text-fg shadow-card" : "text-muted hover:text-fg"
          }`}
        >
          {o.label}
          {o.hint && <span className="block text-[10.5px] font-normal text-muted">{o.hint}</span>}
        </button>
      ))}
    </div>
  );
}

function NumField({
  label,
  suffix,
  value,
  onChange,
  decimal = false,
}: {
  label: string;
  suffix: string;
  value?: number;
  onChange: (v: string) => void;
  decimal?: boolean;
}) {
  return (
    <label className="block rounded-2xl border bg-sunken px-3 py-2 transition focus-within:border-accent/60">
      <span className="block text-[11px] text-muted">{label}</span>
      <span className="flex items-baseline gap-1">
        <input
          inputMode={decimal ? "decimal" : "numeric"}
          defaultValue={value ?? ""}
          key={String(value)}
          onBlur={(e) => onChange(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
          placeholder="—"
          className="num w-full min-w-0 bg-transparent text-base font-semibold outline-none placeholder:text-faint"
        />
        <span className="text-xs text-faint">{suffix}</span>
      </span>
    </label>
  );
}
