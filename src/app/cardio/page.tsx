"use client";

import { useMemo, useState } from "react";
import { ChevronRight, HeartPulse, Info } from "lucide-react";
import Ring from "@/components/Ring";
import CardioRunner from "@/components/cardio/CardioRunner";
import CardioDetail, { useMachineProfile } from "@/components/cardio/CardioDetail";
import Sheet from "@/components/Sheet";
import { MACHINES, machineSetting } from "@/lib/machines";
import { targets } from "@/lib/profile";
import { useLog, useAllSessions } from "@/store/log";
import { useMounted } from "@/hooks/useMounted";
import {
  CARDIO_SESSIONS,
  WHO_TARGET,
  ZONES,
  moderateEquivalent,
  resolveHrMax,
  totalSeconds,
  zoneRange,
  type CardioSession,
} from "@/lib/cardio";
import { startOfWeek } from "@/lib/dates";

export default function CardioPage() {
  const mounted = useMounted();
  const settings = useLog((s) => s.settings);
  const update = useLog((s) => s.updateSettings);
  const sessions = useAllSessions();
  const [running, setRunning] = useState<{ session: CardioSession; minutes?: number } | null>(null);
  const [durations, setDurations] = useState<Record<string, number>>({});
  const [open, setOpen] = useState<CardioSession | null>(null);
  const { profile, machine } = useMachineProfile();
  const machineLabel = MACHINES.find((m) => m.key === machine)?.label;

  const hrMax = resolveHrMax(settings);
  const plan = targets(settings);
  const weeklyTarget = plan.cardioMin;
  const usesReserve = Boolean(settings.restingHr && hrMax && settings.restingHr < hrMax);

  const week = useMemo(() => {
    const from = startOfWeek(new Date());
    const thisWeek = sessions.filter((s) => new Date(s.completedAt) >= from);
    const moderate = thisWeek
      .filter((s) => s.kind === "cardio" && s.cardio)
      .reduce((sum, s) => sum + moderateEquivalent(s.cardio!.zoneMinutes), 0);
    const strengthDays = new Set(thisWeek.filter((s) => s.kind === "strength").map((s) => new Date(s.completedAt).toDateString())).size;
    return { moderate, strengthDays };
  }, [sessions]);

  if (!mounted) return <div className="mx-auto max-w-6xl px-4 pt-10 sm:px-6" />;

  const num = (v: string) => {
    const n = parseInt(v);
    return Number.isFinite(n) && n > 0 ? n : undefined;
  };

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6">
      <section className="pb-8 pt-10 sm:pt-14">
        <div className="eyebrow mb-4 flex items-center gap-2">
          <span className="h-1.5 w-1.5 rounded-full bg-ember" /> Cardio
        </div>
        <h1 className="font-display text-[34px] font-bold leading-[1.05] tracking-tight sm:text-5xl">Train by heart rate.</h1>
        <p className="mt-2 max-w-xl text-muted sm:text-lg">
          Your zones, structured sessions and weekly targets, all based on published research.
        </p>
      </section>

      {/* Profile + weekly */}
      <div className="grid gap-3 md:grid-cols-[1.2fr_1fr]">
        <div className="card p-5 sm:p-6">
          <div className="flex items-start justify-between">
            <div>
              <div className="flex items-baseline gap-2">
                <span className="num font-display text-6xl font-bold tracking-tight sm:text-7xl">{hrMax ?? "—"}</span>
                <span className="font-display text-2xl text-muted">bpm</span>
              </div>
              <div className="mt-1 text-sm text-muted">
                {settings.maxHr ? "Measured max heart rate" : hrMax ? "Estimated max · 208 − 0.7 × age" : "Enter your age to see your zones"}
              </div>
            </div>
            <HeartPulse className="text-ember" size={22} />
          </div>
          <div className="mt-6 grid grid-cols-3 gap-2">
            <Field label="Age" value={settings.age} onChange={(v) => update({ age: num(v) })} placeholder="30" />
            <Field label="Resting HR" value={settings.restingHr} onChange={(v) => update({ restingHr: num(v) })} placeholder="optional" />
            <Field label="Max HR" value={settings.maxHr} onChange={(v) => update({ maxHr: num(v) })} placeholder="optional" />
          </div>
          <p className="mt-3 flex items-start gap-1.5 text-xs text-muted">
            <Info size={13} className="mt-px shrink-0" />
            Age formulas can be off by about 10 bpm. If you know your real max from a test, enter it. Adding resting HR switches
            to the heart-rate reserve (Karvonen) method.
          </p>
        </div>

        <div className="card flex items-center gap-5 p-5 sm:p-6">
          <Ring value={week.moderate / weeklyTarget} size={116} stroke={7} color="rgb(var(--ember))">
            <div className="text-center">
              <div className="num font-display text-2xl font-bold">{week.moderate}</div>
              <div className="text-[11px] text-muted">/ {weeklyTarget} min</div>
            </div>
          </Ring>
          <div className="min-w-0">
            <div className="font-display text-lg font-semibold">This week</div>
            <p className="mt-1 text-sm text-muted">
              {settings.goal ? plan.cardioNote : "WHO recommends 150–300 min of moderate or 75–150 min of vigorous activity per week. Zone 4–5 minutes count double."}
            </p>
            <div className="mt-3 flex items-center gap-2 text-sm">
              <span className="flex gap-1">
                {Array.from({ length: plan.strengthDays }, (_, i) => (
                  <span key={i} className={`h-2 w-5 rounded-full ${i < week.strengthDays ? "bg-accent" : "bg-fg/10"}`} />
                ))}
              </span>
              <span className="text-muted">
                <span className="num text-fg">{Math.min(week.strengthDays, 9)}</span>/{plan.strengthDays} strength days
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Zones */}
      <section className="mt-12">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
          <h2 className="font-display text-2xl font-semibold">Your zones</h2>
          <span className="text-xs text-muted">{usesReserve ? "Heart-rate reserve (Karvonen)" : "% of max heart rate"}</span>
        </div>

        <div className="mb-3 flex h-2.5 overflow-hidden rounded-full">
          {ZONES.map((z) => (
            <div key={z.z} className="flex-1" style={{ background: z.color, opacity: 0.25 + z.z * 0.15 }} />
          ))}
        </div>

        <div className="grid gap-2">
          {ZONES.map((z) => {
            const range = hrMax ? zoneRange(z, hrMax, settings.restingHr) : null;
            return (
              <div key={z.z} className="card grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-2 p-4 sm:grid-cols-[auto_9rem_1fr_auto] sm:p-5">
                <div
                  className="flex h-12 w-12 items-center justify-center rounded-2xl font-display text-lg font-bold"
                  style={{ background: `color-mix(in srgb, ${z.color} 18%, transparent)`, color: z.color }}
                >
                  Z{z.z}
                </div>
                <div>
                  <div className="font-medium">{z.name}</div>
                  <div className="num text-xs text-muted">
                    {Math.round(z.pct[0] * 100)}–{Math.round(z.pct[1] * 100)}% · RPE {z.rpe}
                  </div>
                </div>
                <div className="col-span-2 text-sm text-muted sm:col-span-1">
                  <span className="text-fg">{z.talk}.</span> {z.purpose}
                </div>
                <div className="col-span-2 sm:col-span-1 sm:text-right">
                  <span className="num font-display text-2xl font-semibold">{range ? `${range[0]}–${range[1]}` : "—"}</span>
                  <span className="ml-1 text-xs text-muted">bpm</span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Sessions */}
      <section className="mt-12">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
          <h2 className="font-display text-2xl font-semibold">Sessions</h2>
          <span className="text-xs text-muted">Settings shown for {machineLabel?.toLowerCase()} · tap a session for the full plan</span>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {CARDIO_SESSIONS.map((s) => {
            const minutes = s.adjustable ? durations[s.id] ?? s.adjustable.default : undefined;
            const phases = s.build(minutes);
            const total = totalSeconds(phases);
            const mainPhase = [...phases].filter((p) => !/warm|cool/i.test(p.label)).sort((a, b) => b.seconds - a.seconds)[0] ?? phases[0];
            const main = machineSetting(machine, mainPhase.zone, profile, { allOut: mainPhase.allOut });
            return (
              <button
                key={s.id}
                onClick={() => setOpen(s)}
                className="card group flex flex-col p-5 text-left transition hover:-translate-y-0.5 hover:bg-raised"
              >
                <div className="flex w-full items-center justify-between">
                  <div className="eyebrow">{s.tag}</div>
                  <ChevronRight size={16} className="text-faint transition group-hover:translate-x-0.5 group-hover:text-fg" />
                </div>
                <div className="mt-2 flex w-full items-baseline justify-between gap-2">
                  <h3 className="font-display text-xl font-semibold">{s.name}</h3>
                  <span className="num shrink-0 text-sm text-muted">{Math.round(total / 60)} min</span>
                </div>
                <div className="mt-4 flex h-8 w-full items-end gap-[2px] overflow-hidden rounded-lg">
                  {phases.map((p, i) => (
                    <div
                      key={i}
                      className="rounded-[3px]"
                      style={{
                        flexGrow: p.seconds,
                        minWidth: 2,
                        height: `${30 + p.zone * 14}%`,
                        background: ZONES[p.zone - 1].color,
                      }}
                    />
                  ))}
                </div>
                <p className="mt-4 flex-1 text-sm text-muted">{s.summary}</p>
                {main && (
                  <div className="mt-4 flex w-full flex-wrap gap-1.5">
                    {main.values.map((v) => (
                      <span key={v.label} className="num rounded-full bg-sunken px-2.5 py-1 text-xs">
                        <span className="text-faint">{v.label} </span>
                        <span className="font-semibold">{v.value}</span>
                      </span>
                    ))}
                  </div>
                )}
                <div className="mt-4 w-full truncate text-[11px] text-faint">{s.source ?? "\u00a0"}</div>
              </button>
            );
          })}
        </div>
      </section>

      <section className="mt-12 border-t pt-6 text-xs leading-relaxed text-faint">
        <div className="eyebrow mb-2">References</div>
        <p>
          Tanaka, Monahan & Seals, J Am Coll Cardiol 2001 (HRmax) · Karvonen et al., 1957 (heart-rate reserve) · Garber et al., ACSM
          position stand, Med Sci Sports Exerc 2011 (intensity) · Bull et al., WHO guidelines, Br J Sports Med 2020 (weekly targets) ·
          ACSM&rsquo;s Guidelines for Exercise Testing and Prescription, 11th ed. 2021 (metabolic equations for speed, incline and watts) ·
          Swain & Leutholtz, Med Sci Sports Exerc 1997 (%HRR ≈ %VO₂R) · Jones & Doust, J Sports Sci 1996 (1 % treadmill grade) ·
          CDC, Measuring Physical Activity Intensity (talk test) · Coyle & González-Alonso, Exerc Sport Sci Rev 2001 (cardiovascular
          drift) · Helgerud et al., Med Sci Sports Exerc 2007 (4×4) · Burgomaster et al., J Appl Physiol 2005 (sprint intervals) · Tabata et
          al., Med Sci Sports Exerc 1996 (20/10). Not medical advice. Check with a doctor before starting vigorous exercise if you
          have a heart condition.
        </p>
      </section>

      <Sheet open={!!open} onClose={() => setOpen(null)} title={open?.name} wide>
        {open && (
          <CardioDetail
            session={open}
            minutes={open.adjustable ? durations[open.id] ?? open.adjustable.default : undefined}
            onMinutes={(m) => setDurations((d) => ({ ...d, [open.id]: m }))}
            onStart={() => {
              setRunning({ session: open, minutes: open.adjustable ? durations[open.id] ?? open.adjustable.default : undefined });
              setOpen(null);
            }}
          />
        )}
      </Sheet>

      {running && (
        <CardioRunner
          session={running.session}
          minutes={running.minutes}
          hrMax={hrMax}
          restingHr={settings.restingHr}
          machine={machine}
          profile={profile}
          onClose={() => setRunning(null)}
        />
      )}
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value?: number;
  onChange: (v: string) => void;
  placeholder: string;
}) {
  return (
    <label className="block">
      <span className="eyebrow">{label}</span>
      <input
        inputMode="numeric"
        value={value ?? ""}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, "").slice(0, 3))}
        className="field num mt-1.5 h-11 py-0 text-[15px] font-medium"
      />
    </label>
  );
}
