"use client";

import { useMemo, useState } from "react";
import { Plus, Scale, Trash2, TrendingDown, TrendingUp } from "lucide-react";
import { useLog, localDate, type WeightEntry } from "@/store/log";
import { LB_PER_KG } from "@/lib/training";
import { targets } from "@/lib/profile";
import { useI18n } from "@/i18n/I18nProvider";

const DAY = 86_400_000;
const ts = (d: string) => new Date(`${d}T12:00:00`).getTime();

/** Kilograms per week from a least-squares line through the last four weeks. */
function weeklyRate(entries: WeightEntry[]): number | null {
  const recent = entries.filter((e) => ts(e.date) >= Date.now() - 28 * DAY);
  if (recent.length < 3) return null;
  const span = (ts(recent[recent.length - 1].date) - ts(recent[0].date)) / DAY;
  if (span < 7) return null;
  const xs = recent.map((e) => ts(e.date) / DAY);
  const ys = recent.map((e) => e.kg);
  const mx = xs.reduce((a, b) => a + b, 0) / xs.length;
  const my = ys.reduce((a, b) => a + b, 0) / ys.length;
  let num = 0;
  let den = 0;
  xs.forEach((x, i) => {
    num += (x - mx) * (ys[i] - my);
    den += (x - mx) ** 2;
  });
  return den ? (num / den) * 7 : null;
}

/** 7-day trailing average, which smooths day-to-day water swings. */
function trend(entries: WeightEntry[]): { date: string; kg: number }[] {
  return entries.map((e) => {
    const win = entries.filter((x) => ts(x.date) <= ts(e.date) && ts(x.date) > ts(e.date) - 7 * DAY);
    return { date: e.date, kg: win.reduce((s, x) => s + x.kg, 0) / win.length };
  });
}

export default function WeightCard() {
  const { t, num, date, dir } = useI18n();
  const weights = useLog((s) => s.weights);
  const settings = useLog((s) => s.settings);
  const logWeight = useLog((s) => s.logWeight);
  const removeWeight = useLog((s) => s.removeWeight);
  const lb = settings.unit === "lb";
  const toUnit = (kg: number) => (lb ? kg * LB_PER_KG : kg);
  const fmt = (kg: number) => num(Math.round(toUnit(kg) * 10) / 10, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const [value, setValue] = useState("");
  const [showAll, setShowAll] = useState(false);

  const today = localDate();
  const loggedToday = weights.find((w) => w.date === today);
  const data = useMemo(() => weights.filter((w) => ts(w.date) >= Date.now() - 90 * DAY), [weights]);
  const smooth = useMemo(() => trend(data), [data]);
  const rate = useMemo(() => weeklyRate(weights), [weights]);
  const latest = weights[weights.length - 1];
  const first = data[0];
  const goal = settings.goal;
  const pace = targets(settings).pace;
  const target = settings.targetWeightKg;

  const add = () => {
    const n = parseFloat(value.replace(",", "."));
    if (!Number.isFinite(n) || n <= 0) return;
    const kg = lb ? n / LB_PER_KG : n;
    if (kg < 25 || kg > 350) return;
    logWeight(kg);
    setValue("");
  };

  // Chart geometry
  const W = 320;
  const H = 120;
  const values = [...data.map((d) => d.kg), ...(target ? [target] : [])];
  const lo = values.length ? Math.min(...values) - 0.8 : 0;
  const hi = values.length ? Math.max(...values) + 0.8 : 1;
  const t0 = data.length ? ts(data[0].date) : 0;
  const t1 = data.length ? Math.max(ts(data[data.length - 1].date), t0 + 6 * DAY) : 1;
  const x = (d: string) => ((ts(d) - t0) / (t1 - t0 || 1)) * (W - 16) + 8;
  const y = (kg: number) => H - 10 - ((kg - lo) / (hi - lo || 1)) * (H - 20);

  let paceText: string | null = null;
  let onPace: boolean | null = null;
  if (rate !== null && pace) {
    const [a, b] = pace;
    onPace = rate >= Math.min(a, b) - 0.05 && rate <= Math.max(a, b) + 0.05;
    paceText = t(
      onPace
        ? "me.weight_.onPace"
        : goal === "lose"
          ? rate < Math.min(a, b)
            ? "me.weight_.tooFastLoss"
            : "me.weight_.tooSlowLoss"
          : rate > Math.max(a, b)
            ? "me.weight_.tooFastGain"
            : "me.weight_.tooSlowGain"
    );
  }

  return (
    <div className="card p-5 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="eyebrow flex items-center gap-1.5">
            <Scale size={13} /> {t("me.weight_.title")}
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="num font-display text-5xl font-bold tracking-tight">{latest ? fmt(latest.kg) : "—"}</span>
            <span className="text-lg text-muted">{settings.unit}</span>
          </div>
          {rate !== null && (
            <div className="mt-1 flex items-center gap-1.5 text-sm text-muted">
              {rate < 0 ? <TrendingDown size={15} /> : <TrendingUp size={15} />}
              <span className="num text-fg">
                {rate > 0 ? "+" : ""}
                {num(Math.round(toUnit(rate) * 10) / 10, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} {settings.unit}
              </span>
              {t("me.weight_.perWeek")}
            </div>
          )}
        </div>
        {target && latest && (
          <div className="text-end">
            <div className="text-xs text-muted">{t("me.weight_.target")}</div>
            <div className="num font-display text-xl font-semibold">
              {fmt(target)} <span className="text-sm font-normal text-muted">{settings.unit}</span>
            </div>
            <div className="num text-xs text-muted">
              {Math.abs(latest.kg - target) < 0.1 ? t("me.weight_.reached") : t("me.weight_.toGo", { n: fmt(Math.abs(latest.kg - target)) })}
            </div>
          </div>
        )}
      </div>

      {data.length >= 2 ? (
        <div dir="ltr">
        <svg viewBox={`0 0 ${W} ${H}`} className="mt-4 h-32 w-full" preserveAspectRatio="none" aria-label={t("me.weight_.chart")}>
          <defs>
            <linearGradient id="wfill" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor="rgb(var(--glow))" stopOpacity="0.35" />
              <stop offset="1" stopColor="rgb(var(--glow))" stopOpacity="0" />
            </linearGradient>
          </defs>
          {target && (
            <line x1={0} x2={W} y1={y(target)} y2={y(target)} stroke="rgb(var(--accent))" strokeDasharray="4 4" strokeWidth={1} vectorEffect="non-scaling-stroke" opacity={0.7} />
          )}
          <path
            d={`M${x(smooth[0].date)},${H} ${smooth.map((p) => `L${x(p.date)},${y(p.kg)}`).join(" ")} L${x(smooth[smooth.length - 1].date)},${H} Z`}
            fill="url(#wfill)"
          />
          <path
            d={smooth.map((p, i) => `${i ? "L" : "M"}${x(p.date)},${y(p.kg)}`).join(" ")}
            fill="none"
            stroke="rgb(var(--glow-2))"
            strokeWidth={2.5}
            strokeLinejoin="round"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />
          {data.map((p) => (
            <circle key={p.date} cx={x(p.date)} cy={y(p.kg)} r={1.8} fill="rgb(var(--fg))" opacity={0.45} />
          ))}
        </svg>
      </div>
      ) : (
        <p className="mt-4 rounded-2xl bg-sunken px-4 py-5 text-center text-sm text-muted">
          {t("me.weight_.empty")}
        </p>
      )}
      {data.length >= 2 && first && (
        <div dir="ltr" className="num mt-1 flex justify-between gap-3 text-[11px] text-faint">
          <span>{date(`${first.date}T12:00:00`, { month: "short", day: "numeric" })}</span>
          <span dir={dir}>{t("me.weight_.legend")}</span>
        </div>
      )}

      {paceText && (
        <p className={`mt-3 rounded-2xl px-3.5 py-2.5 text-sm ${onPace ? "bg-z2/15 text-fg" : "bg-z4/15 text-fg"}`}>{paceText}</p>
      )}

      <div className="mt-4 flex gap-2">
        <input
          inputMode="decimal"
          value={value}
          onChange={(e) => setValue(e.target.value.replace(/[^\d.,]/g, "").slice(0, 5))}
          onKeyDown={(e) => e.key === "Enter" && add()}
          placeholder={loggedToday ? t("me.weight_.todayIs", { n: fmt(loggedToday.kg), unit: settings.unit }) : t("me.weight_.todays", { unit: settings.unit })}
          className="field num h-12 flex-1 py-0"
        />
        <button onClick={add} disabled={!value} className="btn-primary h-12 shrink-0 px-5 text-sm">
          <Plus size={16} /> {loggedToday ? t("me.weight_.update") : t("me.weight_.log")}
        </button>
      </div>
      <p className="mt-2 text-xs text-muted">{t("me.weight_.tip")}</p>

      {weights.length > 0 && (
        <div className="mt-4 border-t pt-3">
          <button onClick={() => setShowAll((v) => !v)} className="text-xs font-medium text-muted hover:text-fg">
            {showAll ? t("me.weight_.hide") : t("me.weight_.show", { n: weights.length })}
          </button>
          {showAll && (
            <ul className="mt-2 max-h-56 divide-y overflow-y-auto">
              {[...weights].reverse().map((w) => (
                <li key={w.date} className="flex items-center justify-between py-2 text-sm">
                  <span className="text-muted">
                    {date(`${w.date}T12:00:00`, { weekday: "short", month: "short", day: "numeric" })}
                  </span>
                  <span className="flex items-center gap-3">
                    <span className="num font-medium">
                      {fmt(w.kg)} {settings.unit}
                    </span>
                    <button onClick={() => removeWeight(w.date)} className="text-faint hover:text-z5" aria-label={t("me.weight_.delete")}>
                      <Trash2 size={14} />
                    </button>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
