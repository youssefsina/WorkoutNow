"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowUpRight, Check, Sparkles } from "lucide-react";
import { SPLITS, type Split, type SplitDay } from "@/lib/splits";
import { useI18n } from "@/i18n/I18nProvider";
import { muscleLabel } from "@/lib/muscles";
import { GOALS } from "@/lib/training";
import { useTrain } from "@/store/train";
import { useLog } from "@/store/log";
import { useMounted } from "@/hooks/useMounted";
import { recommendSplit } from "@/lib/profile";

const FILTERS = [0, 3, 4, 5, 6];

export default function SplitsPage() {
  const { t, num } = useI18n();
  const weekdays = t("common.weekdaysMin").split(",");
  const router = useRouter();
  const [days, setDays] = useState(0);
  const mounted = useMounted();
  const settings = useLog((s) => s.settings);
  const update = useLog((s) => s.updateSettings);
  const recommended = mounted && (settings.daysPerWeek || settings.experience) ? recommendSplit(settings) : null;
  const plan = mounted ? settings.plan : undefined;
  const list = SPLITS.filter((s) => !days || s.daysPerWeek === days).sort(
    (a, b) => Number(b.id === plan) - Number(a.id === plan) || Number(b.id === recommended) - Number(a.id === recommended)
  );

  const train = (split: Split, day: SplitDay) => {
    useTrain.getState().loadPlan({
      muscles: day.muscles,
      goal: day.goal,
      count: day.exercises,
      title: day.name,
    });
    router.push("/");
  };

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6">
      <section className="pb-8 pt-10 sm:pt-14">
        <div className="eyebrow mb-4 flex items-center gap-2">
          <span className="h-1.5 w-1.5 rounded-full bg-z2" /> {t("nav.splits")}
        </div>
        <h1 className="font-display text-[34px] font-bold leading-[1.05] tracking-tight sm:text-5xl">{t("splits.title")}</h1>
        <p className="mt-2 max-w-xl text-muted sm:text-lg">
          {t("splits.sub")}
        </p>
      </section>

      <div className="no-scrollbar -mx-4 mb-5 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        {FILTERS.map((d) => (
          <button
            key={d}
            onClick={() => setDays(d)}
            className={`chip shrink-0 py-2 text-[13px] ${days === d ? "border-transparent bg-ink text-on-ink hover:text-on-ink" : ""}`}
          >
            {d ? t("splits.daysWeek", { count: d }) : t("splits.all")}
          </button>
        ))}
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        {list.map((split) => (
          <article key={split.id} className={`card min-w-0 p-5 sm:p-6 ${plan === split.id ? "ring-2 ring-accent" : ""}`}>
            <div className="flex items-start gap-4">
              <div className="flex h-14 min-w-14 items-center justify-center rounded-2xl bg-raised px-3 font-display text-lg font-bold tracking-tight">
                {split.short}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <h2 className="font-display text-xl font-semibold">{split.name}</h2>
                  {plan === split.id ? (
                    <span className="rounded-full bg-accent px-2 py-0.5 text-[11px] font-semibold text-on-accent">{t("splits.yourPlan")}</span>
                  ) : recommended === split.id ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-glow/20 px-2 py-0.5 text-[11px] font-semibold text-glow-2">
                      <Sparkles size={11} /> {t("splits.recommended")}
                    </span>
                  ) : null}
                </div>
                <div className="mt-0.5 text-sm text-muted">
                  {t("splits.days", { count: split.daysPerWeek })} · {split.frequency} · {split.level}
                </div>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-7 gap-1">
              {split.week.map((d, i) => {
                const day = d === null ? null : split.days[d];
                return (
                  <button
                    key={i}
                    disabled={!day}
                    onClick={() => day && train(split, day)}
                    title={day ? t("splits.train", { name: day.name }) : t("splits.rest")}
                    className={`group flex h-16 flex-col justify-between rounded-xl p-1.5 text-start transition ${
                      day ? "bg-raised hover:bg-accent hover:text-on-accent" : "border border-dashed"
                    }`}
                  >
                    <span className={`text-[10px] font-medium uppercase tracking-wider ${day ? "text-muted group-hover:text-on-accent/70" : "text-faint"}`}>
                      {weekdays[i]}
                    </span>
                    <span className={`line-clamp-2 text-[11px] font-semibold leading-tight ${day ? "" : "text-faint"}`}>
                      {day ? day.name.split(" · ")[0] : t("splits.rest")}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="mt-4 flex items-center justify-between gap-3">
              <p className="min-w-0 text-sm text-muted">{split.best}</p>
              <button
                onClick={() => update({ plan: plan === split.id ? undefined : split.id })}
                className={`btn h-9 shrink-0 px-3.5 text-[13px] ${plan === split.id ? "btn-ghost" : "btn-primary"}`}
              >
                {plan === split.id ? (
                  <>
                    <Check size={14} strokeWidth={3} /> {t("splits.following")}
                  </>
                ) : (
                  t("splits.follow")
                )}
              </button>
            </div>

            <ul className="mt-4 divide-y border-t">
              {split.days.map((day) => (
                <li key={day.name}>
                  <button onClick={() => train(split, day)} className="group flex w-full items-center gap-3 py-3 text-start">
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-medium">{day.name}</div>
                      <div className="truncate text-xs text-muted">
                        {day.muscles.map(muscleLabel).join(", ")} · {GOALS.find((g) => g.key === day.goal)?.label} · {t("common.exercises", { count: day.exercises })}
                      </div>
                    </div>
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-raised text-muted transition group-hover:bg-accent group-hover:text-on-accent">
                      <ArrowUpRight size={15} className="flip-rtl" />
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </article>
        ))}
      </div>

      <section className="mt-12 border-t pt-6 text-xs leading-relaxed text-faint">
        <div className="eyebrow mb-2">{t("splits.research")}</div>
        <p>{t("splits.researchBody")}</p>
      </section>
    </div>
  );
}
