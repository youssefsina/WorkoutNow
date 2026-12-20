"use client";

import Link from "next/link";
import { ArrowRight, CalendarCheck, Check, Moon, Sparkles, X } from "lucide-react";
import { useLog, useAllSessions, localDate } from "@/store/log";
import { useTrain } from "@/store/train";
import { SPLITS } from "@/lib/splits";
import { muscleLabel } from "@/lib/muscles";
import { goalInfo } from "@/lib/profile";
import { useI18n } from "@/i18n/I18nProvider";

/** Today's session from the followed split, or a nudge to set a goal. Sits above the three steps. */
export default function TodayCard({ onBuild }: { onBuild: () => void }) {
  const { t } = useI18n();
  const settings = useLog((s) => s.settings);
  const sessions = useAllSessions();
  const plan = SPLITS.find((s) => s.id === settings.plan);
  const goal = goalInfo(settings.goal);

  if (!plan) {
    if (settings.onboarded || goal) return null;
    return (
      <div className="relative mt-4 overflow-hidden rounded-3xl border bg-surface/70 p-4 pe-12 backdrop-blur-xl">
        <div className="pointer-events-none absolute inset-0" style={{ background: "radial-gradient(60% 100% at 0% 0%, rgb(var(--glow) / 0.25), transparent 70%)" }} />
        <div className="relative flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-accent text-on-accent">
            <Sparkles size={18} />
          </span>
          <div className="min-w-0 flex-1">
            <div className="text-sm font-semibold">{t("today.setGoal")}</div>
            <div className="text-xs text-muted">{t("today.setGoalSub")}</div>
          </div>
          <Link href="/me" className="btn-primary h-9 shrink-0 px-4 text-[13px]">
            {t("common.start")}
          </Link>
        </div>
        <button
          onClick={() => useLog.getState().updateSettings({ onboarded: true })}
          className="absolute end-2 top-2 flex h-7 w-7 items-center justify-center rounded-full text-faint hover:text-fg"
          aria-label={t("common.dismiss")}
        >
          <X size={14} />
        </button>
      </div>
    );
  }

  const idx = (new Date().getDay() + 6) % 7; // Monday = 0
  const dayIndex = plan.week[idx];
  const day = dayIndex === null ? null : plan.days[dayIndex];
  const today = localDate();
  const doneToday = sessions.some((s) => s.kind === "strength" && localDate(new Date(s.completedAt)) === today);
  const nextIdx = [1, 2, 3, 4, 5, 6].map((o) => (idx + o) % 7).find((i) => plan.week[i] !== null);
  const nextDay = nextIdx !== undefined ? plan.days[plan.week[nextIdx]!] : null;
  const weekdays = t("common.weekdaysLong").split(",");

  const build = () => {
    if (!day) return;
    useTrain.getState().loadPlan({ muscles: day.muscles, goal: day.goal, count: day.exercises, title: day.name });
    onBuild();
  };

  return (
    <div className="relative mt-4 overflow-hidden rounded-3xl border bg-surface/70 p-4 backdrop-blur-xl sm:p-5">
      <div
        className="pointer-events-none absolute inset-0"
        style={{ background: `radial-gradient(60% 120% at 0% 0%, rgb(var(--${day && !doneToday ? "accent" : "glow"}) / 0.16), transparent 70%)` }}
      />
      <div className="relative flex items-center gap-3.5">
        <span
          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${
            doneToday ? "bg-z2 text-black" : day ? "bg-accent text-on-accent" : "bg-raised text-muted"
          }`}
        >
          {doneToday ? <Check size={20} strokeWidth={3} /> : day ? <CalendarCheck size={20} /> : <Moon size={20} />}
        </span>
        <div className="min-w-0 flex-1">
          <div className="eyebrow truncate">
            {t("today.eyebrow", { plan: plan.short + (goal ? ` · ${goal.short}` : "") })}
          </div>
          {doneToday ? (
            <>
              <div className="mt-0.5 font-display text-lg font-semibold leading-tight">{t("today.done")}</div>
              <div className="truncate text-xs text-muted">
                {nextDay ? t("today.next", { name: nextDay.name, day: weekdays[nextIdx!] }) : t("today.recover")}
              </div>
            </>
          ) : day ? (
            <>
              <div className="mt-0.5 font-display text-lg font-semibold leading-tight">{day.name}</div>
              <div className="truncate text-xs text-muted">
                {day.muscles.map(muscleLabel).join(", ")} · {t("common.exercises", { count: day.exercises })}
              </div>
            </>
          ) : (
            <>
              <div className="mt-0.5 font-display text-lg font-semibold leading-tight">{t("today.restDay")}</div>
              <div className="truncate text-xs text-muted">
                {t("today.restSub")}{nextDay ? ` ${t("today.restNext", { name: nextDay.name })}` : ""}
              </div>
            </>
          )}
        </div>
        {day && !doneToday ? (
          <button onClick={build} className="btn-accent h-10 shrink-0 px-4 text-[13px]">
            {t("today.build")} <ArrowRight size={15} className="flip-rtl" />
          </button>
        ) : !day ? (
          <Link href="/cardio" className="btn-ghost h-10 shrink-0 px-4 text-[13px]">
            {t("nav.cardio")}
          </Link>
        ) : null}
      </div>
    </div>
  );
}
