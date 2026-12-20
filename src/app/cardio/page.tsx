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
import { useI18n } from "@/i18n/I18nProvider";

export default function CardioPage() {
  const { t } = useI18n();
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

  const toNum = (v: string) => {
    const n = parseInt(v);
    return Number.isFinite(n) && n > 0 ? n : undefined;
  };

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6">
      <section className="pb-8 pt-10 sm:pt-14">
        <div className="eyebrow mb-4 flex items-center gap-2">
          <span className="h-1.5 w-1.5 rounded-full bg-ember" /> {t("nav.cardio")}
        </div>
        <h1 className="font-display text-[34px] font-bold leading-[1.05] tracking-tight sm:text-5xl">{t("cardio.title")}</h1>
        <p className="mt-2 max-w-xl text-muted sm:text-lg">
          {t("cardio.sub")}
        </p>
      </section>

      {/* Profile + weekly */}
      <div className="grid gap-3 md:grid-cols-[1.2fr_1fr]">
        <div className="card p-5 sm:p-6">
          <div className="flex items-start justify-between">
            <div>
              <div className="flex items-baseline gap-2">
                <span className="num font-display text-6xl font-bold tracking-tight sm:text-7xl">{hrMax ?? "—"}</span>
                <span className="font-display text-2xl text-muted">{t("cardio.bpm")}</span>
              </div>
              <div className="mt-1 text-sm text-muted">
                {settings.maxHr ? t("cardio.maxMeasured") : hrMax ? t("cardio.maxEstimated") : t("cardio.enterAge")}
              </div>
            </div>
            <HeartPulse className="text-ember" size={22} />
          </div>
          <div className="mt-6 grid grid-cols-3 gap-2">
            <Field label={t("cardio.age")} value={settings.age} onChange={(v) => update({ age: toNum(v) })} placeholder="30" />
            <Field label={t("cardio.restingHr")} value={settings.restingHr} onChange={(v) => update({ restingHr: toNum(v) })} placeholder={t("common.optional")} />
            <Field label={t("cardio.maxHr")} value={settings.maxHr} onChange={(v) => update({ maxHr: toNum(v) })} placeholder={t("common.optional")} />
          </div>
          <p className="mt-3 flex items-start gap-1.5 text-xs text-muted">
            <Info size={13} className="mt-px shrink-0" />
            {t("cardio.hrNote")}
          </p>
        </div>

        <div className="card flex items-center gap-5 p-5 sm:p-6">
          <Ring value={week.moderate / weeklyTarget} size={116} stroke={7} color="rgb(var(--ember))">
            <div className="text-center">
              <div className="num font-display text-2xl font-bold">{week.moderate}</div>
              <div className="text-[11px] text-muted">/ {weeklyTarget} {t("common.minShort")}</div>
            </div>
          </Ring>
          <div className="min-w-0">
            <div className="font-display text-lg font-semibold">{t("cardio.thisWeek")}</div>
            <p className="mt-1 text-sm text-muted">
              {settings.goal ? plan.cardioNote : t("cardio.whoNote")}
            </p>
            <div className="mt-3 flex items-center gap-2 text-sm">
              <span className="flex gap-1">
                {Array.from({ length: plan.strengthDays }, (_, i) => (
                  <span key={i} className={`h-2 w-5 rounded-full ${i < week.strengthDays ? "bg-accent" : "bg-fg/10"}`} />
                ))}
              </span>
              <span className="text-muted">
                {t("cardio.strengthDays", { done: Math.min(week.strengthDays, 9), total: plan.strengthDays })}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Zones */}
      <section className="mt-12">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
          <h2 className="font-display text-2xl font-semibold">{t("cardio.yourZones")}</h2>
          <span className="text-xs text-muted">{usesReserve ? t("cardio.karvonen") : t("cardio.pctMax")}</span>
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
                  {t("cardio.zShort", { n: z.z })}
                </div>
                <div>
                  <div className="font-medium">{z.name}</div>
                  <div className="num text-xs text-muted">
                    {Math.round(z.pct[0] * 100)}–{Math.round(z.pct[1] * 100)}% · {t("cardio.rpe")} {z.rpe}
                  </div>
                </div>
                <div className="col-span-2 text-sm text-muted sm:col-span-1">
                  <span className="text-fg">{z.talk}.</span> {z.purpose}
                </div>
                <div className="col-span-2 sm:col-span-1 sm:text-end">
                  <span className="num font-display text-2xl font-semibold">{range ? `${range[0]}–${range[1]}` : "—"}</span>
                  <span className="ms-1 text-xs text-muted">{t("cardio.bpm")}</span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Sessions */}
      <section className="mt-12">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
          <h2 className="font-display text-2xl font-semibold">{t("cardio.sessions")}</h2>
          <span className="text-xs text-muted">{t("cardio.settingsFor", { machine: machineLabel ?? "" })}</span>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {CARDIO_SESSIONS.map((s) => {
            const minutes = s.adjustable ? durations[s.id] ?? s.adjustable.default : undefined;
            const phases = s.build(minutes);
            const total = totalSeconds(phases);
            const mainPhase = [...phases].filter((p) => p.key !== "warmup" && p.key !== "cooldown").sort((a, b) => b.seconds - a.seconds)[0] ?? phases[0];
            const main = machineSetting(machine, mainPhase.zone, profile, { allOut: mainPhase.allOut });
            return (
              <button
                key={s.id}
                onClick={() => setOpen(s)}
                className="card group flex flex-col p-5 text-start transition hover:-translate-y-0.5 hover:bg-raised"
              >
                <div className="flex w-full items-center justify-between">
                  <div className="eyebrow">{s.tag}</div>
                  <ChevronRight size={16} className="flip-rtl text-faint transition group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5 group-hover:text-fg" />
                </div>
                <div className="mt-2 flex w-full items-baseline justify-between gap-2">
                  <h3 className="font-display text-xl font-semibold">{s.name}</h3>
                  <span className="num shrink-0 text-sm text-muted">{Math.round(total / 60)} {t("common.minShort")}</span>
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
        <div className="eyebrow mb-2">{t("cardio.references")}</div>
        <p>{t("cardio.refsBody")}</p>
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
