"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Cloud, CloudOff, Dumbbell, HeartPulse, Heart, Trash2, ChevronDown, Loader2 } from "lucide-react";
import Ring from "@/components/Ring";
import ExerciseMedia from "@/components/ExerciseMedia";
import { useAllSessions, useLog } from "@/store/log";
import { useAuth } from "@/store/auth";
import { useMounted } from "@/hooks/useMounted";
import { cloudEnabled } from "@/lib/supabase";
import { dayKey, relativeDay, startOfWeek } from "@/lib/dates";
import { LB_PER_KG } from "@/lib/training";
import { ZONES, moderateEquivalent } from "@/lib/cardio";
import { muscleLabel } from "@/lib/muscles";
import type { LoggedSession } from "@/lib/types";
import { useI18n } from "@/i18n/I18nProvider";
import { useExName } from "@/i18n/exercises";

export default function LogPage() {
  const { t, num } = useI18n();
  const exn = useExName();
  const mounted = useMounted();
  const sessions = useAllSessions();
  const favorites = useLog((s) => s.favorites);
  const unit = useLog((s) => s.settings.unit);
  const syncing = useLog((s) => s.syncing);
  const user = useAuth((s) => s.user);

  const stats = useMemo(() => {
    const now = new Date();
    const weekStart = startOfWeek(now);
    const weekAgo = new Date(now.getTime() - 7 * 86400000);
    const thisWeek = sessions.filter((s) => new Date(s.completedAt) >= weekStart);
    const volume7 = sessions.filter((s) => new Date(s.completedAt) >= weekAgo).reduce((v, s) => v + s.volumeKg, 0);
    const cardioWeek = thisWeek.filter((s) => s.kind === "cardio").reduce((m, s) => m + s.durationMin, 0);
    const moderate = thisWeek.filter((s) => s.cardio).reduce((m, s) => m + moderateEquivalent(s.cardio!.zoneMinutes), 0);
    // Weekly streak: consecutive weeks (ending this week or last) with at least one session.
    const weeks = new Set(sessions.map((s) => startOfWeek(new Date(s.completedAt)).getTime()));
    let streak = 0;
    const cursor = new Date(weekStart);
    if (!weeks.has(cursor.getTime())) cursor.setDate(cursor.getDate() - 7);
    while (weeks.has(cursor.getTime())) {
      streak++;
      cursor.setDate(cursor.getDate() - 7);
    }
    return { thisWeek: thisWeek.length, volume7, cardioWeek, moderate, streak };
  }, [sessions]);

  if (!mounted) return <div className="mx-auto max-w-6xl px-4 pt-10 sm:px-6" />;

  const vol = unit === "lb" ? stats.volume7 * LB_PER_KG : stats.volume7;

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6">
      <section className="flex flex-wrap items-end justify-between gap-4 pb-8 pt-10 sm:pt-14">
        <div>
          <div className="eyebrow mb-4 flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-accent" /> {t("nav.log")}
          </div>
          <h1 className="font-display text-[34px] font-bold leading-[1.05] tracking-tight sm:text-5xl">{t("log.title")}</h1>
        </div>
        <SyncBadge signedIn={!!user} syncing={syncing} />
      </section>

      {cloudEnabled && !user && sessions.length > 0 && (
        <Link
          href="/me#account"
          className="mb-4 flex items-center gap-3 rounded-2xl border bg-surface px-4 py-3 text-sm transition hover:bg-raised"
        >
          <CloudOff size={16} className="shrink-0 text-muted" />
          <span className="text-muted">
            {t("log.localNote")} <span className="text-fg">{t("log.createAccount")}</span> {t("log.localNote2")}
          </span>
        </Link>
      )}

      <div className="grid gap-3 md:grid-cols-3">
        <div className="card flex flex-col justify-between p-5 md:col-span-2 md:row-span-2 sm:p-6">
          <Consistency sessions={sessions} />
          <div className="mt-6 flex items-center gap-4 border-t pt-5">
            <Ring value={Math.min(1, stats.thisWeek / 4)} size={60} stroke={4}>
              <span className="num font-display text-xl font-semibold">{stats.thisWeek}</span>
            </Ring>
            <div>
              <div className="font-display text-lg font-semibold">{t("log.sessionsWeek")}</div>
              <div className="text-sm text-muted">
                {stats.streak > 0 ? (
                  <>
                    {t("log.streak", { count: stats.streak })}
                  </>
                ) : (
                  t("log.startStreak")
                )}
              </div>
            </div>
          </div>
        </div>

        <Tile label={t("log.volumeLifted")} sub={t("log.last7")} value={num(Math.round(vol))} unit={unit} />
        <Tile
          label={t("nav.cardio")}
          sub={t("log.cardioSub", { done: stats.moderate, target: 150 })}
          value={num(stats.cardioWeek)}
          unit={t("common.minShort")}
          accent="ember"
        />
      </div>

      <section className="mt-12">
        <h2 className="mb-4 font-display text-2xl font-semibold">{t("log.history")}</h2>
        {sessions.length === 0 ? (
          <div className="card flex flex-col items-center px-6 py-16 text-center">
            <p className="text-muted">{t("log.empty")}</p>
            <div className="mt-5 flex gap-2">
              <Link href="/" className="btn-primary h-11 px-5 text-sm">
                {t("session.build")}
              </Link>
              <Link href="/cardio" className="btn-ghost h-11 px-5 text-sm">
                {t("nav.cardio")}
              </Link>
            </div>
          </div>
        ) : (
          <ul className="grid gap-2">
            {sessions.map((s) => (
              <SessionRow key={s.id} s={s} unit={unit} />
            ))}
          </ul>
        )}
      </section>

      {favorites.length > 0 && (
        <section className="mt-12">
          <h2 className="mb-4 font-display text-2xl font-semibold">{t("log.saved")}</h2>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-6">
            {favorites.map((f) => (
              <div key={f.id} className="group card overflow-hidden">
                <ExerciseMedia id={f.id} name={exn(f.id, f.name)} className="aspect-square w-full" />
                <div className="flex items-start gap-2 p-3">
                  <div className="min-w-0 flex-1">
                    <div className="line-clamp-2 text-sm font-medium leading-snug">{exn(f.id, f.name)}</div>
                    {f.focus && <div className="mt-0.5 text-xs text-muted">{muscleLabel(f.focus)}</div>}
                  </div>
                  <button
                    onClick={() => useLog.getState().toggleFavorite(f)}
                    className="text-ember"
                    aria-label={t("log.removeSaved", { name: exn(f.id, f.name) })}
                  >
                    <Heart size={15} className="fill-current" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function SyncBadge({ signedIn, syncing }: { signedIn: boolean; syncing: boolean }) {
  const { t } = useI18n();
  if (!cloudEnabled) return <span className="chip">{t("log.savedBrowser")}</span>;
  if (!signedIn) return null;
  return (
    <button onClick={() => useLog.getState().sync()} className="chip" title={t("log.syncNow")}>
      {syncing ? <Loader2 size={13} className="animate-spin" /> : <Cloud size={13} />}
      {syncing ? t("log.syncing") : t("log.synced")}
    </button>
  );
}

function Tile({ label, sub, value, unit, accent }: { label: string; sub: string; value: string; unit: string; accent?: "ember" }) {
  return (
    <div className="card flex flex-col justify-between p-5 sm:p-6">
      <div>
        <div className="font-display text-lg font-semibold">{label}</div>
        <div className="text-sm text-muted">{sub}</div>
      </div>
      <div className="mt-6 flex items-baseline gap-1.5">
        <span className={`num font-display text-5xl font-bold tracking-tight ${accent === "ember" ? "text-ember" : ""}`}>{value}</span>
        <span className="font-display text-xl text-muted">{unit}</span>
      </div>
    </div>
  );
}

/** Three months of dots, one per day; bright dots are training days. */
function Consistency({ sessions }: { sessions: LoggedSession[] }) {
  const { date } = useI18n();
  const trained = useMemo(() => new Set(sessions.map((s) => dayKey(new Date(s.completedAt)))), [sessions]);
  const today = new Date();
  const months = [2, 1, 0].map((back) => new Date(today.getFullYear(), today.getMonth() - back, 1));

  return (
    <div className="grid grid-cols-3 gap-4 sm:gap-8">
      {months.map((m) => {
        const daysIn = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate();
        const lead = (m.getDay() + 6) % 7;
        const cells = [...Array(lead).fill(null), ...Array.from({ length: daysIn }, (_, i) => i + 1)];
        return (
          <div key={m.toISOString()}>
            <div className="mb-3 text-center text-sm font-medium">{date(m, { month: "short" })}</div>
            <div className="grid grid-cols-7 gap-x-1 gap-y-1.5 sm:gap-x-2 sm:gap-y-2.5">
              {cells.map((d, i) => {
                if (d === null) return <span key={i} />;
                const date = new Date(m.getFullYear(), m.getMonth(), d);
                const on = trained.has(dayKey(date));
                const isToday = dayKey(date) === dayKey(today);
                const future = date > today;
                return (
                  <span key={i} className="flex justify-center">
                    <span
                      title={date.toDateString()}
                      className={`block rounded-full transition ${
                        on
                          ? "h-2 w-2 bg-fg shadow-[0_0_10px_rgb(var(--fg)/0.4)]"
                          : future
                            ? "h-1 w-1 bg-fg/10"
                            : "h-1.5 w-1.5 bg-fg/20"
                      } ${isToday ? "ring-2 ring-accent ring-offset-2 ring-offset-surface" : ""}`}
                    />
                  </span>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function SessionRow({ s, unit }: { s: LoggedSession; unit: "kg" | "lb" }) {
  const { t, num } = useI18n();
  const exn = useExName();
  const [open, setOpen] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const local = useLog((st) => st.sessions.some((x) => x.id === s.id));
  const w = (kg: number) => {
    const v = unit === "lb" ? kg * LB_PER_KG : kg;
    return Number.isInteger(v) ? v : Math.round(v * 10) / 10;
  };
  const sets = s.exercises.reduce((n, e) => n + e.sets.length, 0);

  return (
    <li className="card overflow-hidden">
      <button onClick={() => setOpen(!open)} className="flex w-full items-center gap-4 p-4 text-start">
        <span
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${
            s.kind === "cardio" ? "bg-ember/15 text-ember" : "bg-raised text-fg"
          }`}
        >
          {s.kind === "cardio" ? <HeartPulse size={18} /> : <Dumbbell size={18} />}
        </span>
        <div className="min-w-0 flex-1">
          <div className="truncate font-medium">{s.title}</div>
          <div className="text-xs text-muted">
            {relativeDay(s.completedAt)} · {t("common.minutes", { count: s.durationMin })}
            {s.kind === "strength" && sets > 0 && <> · {t("common.sets", { count: sets })}</>}
          </div>
        </div>
        {s.kind === "cardio" && s.cardio ? (
          <div className="hidden h-6 w-28 items-end gap-[2px] sm:flex">
            {s.cardio.zoneMinutes.map((m, i) => (
              <div
                key={i}
                className="flex-1 rounded-sm"
                style={{
                  height: `${Math.max(8, (m / Math.max(...s.cardio!.zoneMinutes, 1)) * 100)}%`,
                  background: ZONES[i].color,
                  opacity: m ? 1 : 0.2,
                }}
              />
            ))}
          </div>
        ) : (
          s.volumeKg > 0 && (
            <div className="num hidden text-end text-sm sm:block">
              <span className="font-semibold">{num(w(s.volumeKg))}</span> <span className="text-muted">{unit}</span>
            </div>
          )
        )}
        <ChevronDown size={16} className={`shrink-0 text-faint transition ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div className="border-t px-4 pb-4 pt-3">
          {s.kind === "cardio" && s.cardio ? (
            <div className="grid grid-cols-5 gap-1.5">
              {s.cardio.zoneMinutes.map((m, i) => (
                <div key={i} className="rounded-xl bg-sunken p-2 text-center">
                  <div className="num font-semibold">{Math.round(m)}′</div>
                  <div className="text-[10px] font-semibold" style={{ color: ZONES[i].color }}>
                    {t("cardio.zShort", { n: i + 1 })}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <ul className="space-y-2.5">
              {s.exercises.map((e) => (
                <li key={e.id} className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-sm">
                  <span className="font-medium">{exn(e.id, e.name)}</span>
                  <span className="num text-muted">
                    {e.sets.length
                      ? e.sets.map((x) => (x.weightKg ? `${w(x.weightKg)}×${x.reps}` : `${x.reps}`)).join("  ·  ")
                      : "—"}
                  </span>
                </li>
              ))}
            </ul>
          )}
          {local && (
            <button
              onClick={() => (confirm ? useLog.getState().remove(s.id) : setConfirm(true))}
              className={`btn mt-4 h-8 px-3 text-xs ${confirm ? "bg-z5 text-white" : "btn-quiet"}`}
            >
              <Trash2 size={13} /> {confirm ? t("log.confirmRemove") : t("common.remove")}
            </button>
          )}
        </div>
      )}
    </li>
  );
}
