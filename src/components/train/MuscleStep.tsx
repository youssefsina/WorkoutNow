"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import BodyMap from "../body/BodyMap";
import { MUSCLES, MUSCLE_PRESETS } from "@/lib/muscles";
import { useTrain } from "@/store/train";
import { useI18n } from "@/i18n/I18nProvider";

const GROUPS = ["upper", "arms", "core", "lower"] as const;

export default function MuscleStep({ counts }: { counts: Record<string, number> }) {
  const { t } = useI18n();
  const muscles = useTrain((s) => s.muscles);
  const toggle = useTrain((s) => s.toggleMuscle);
  const setMuscles = useTrain((s) => s.setMuscles);
  const [hovered, setHovered] = useState<string | null>(null);

  const available = (k: string) => (counts[k] ?? 0) > 0;
  const same = (a: string[], b: string[]) => a.length === b.length && a.every((x) => b.includes(x));

  return (
    <div className="grid gap-4 lg:grid-cols-[1.35fr_1fr] lg:gap-6">
      <div className="card relative overflow-hidden px-3 pb-5 pt-6 sm:px-8 sm:pt-8">
        <div
          className="pointer-events-none absolute inset-0 opacity-60"
          style={{
            background:
              "radial-gradient(60% 50% at 50% 40%, rgb(var(--accent) / 0.06), transparent 70%)",
          }}
        />
        <BodyMap
          className="relative h-[360px] sm:h-[480px]"
          selected={muscles}
          counts={counts}
          hovered={hovered}
          onHover={setHovered}
          onToggle={toggle}
        />
        <p className="relative mt-4 text-center text-xs text-muted">{t("train.muscleHint")}</p>
      </div>

      <div className="flex flex-col gap-5">
        <div>
          <div className="eyebrow mb-2.5">{t("train.quickPicks")}</div>
          <div className="flex flex-wrap gap-2">
            {MUSCLE_PRESETS.map((p) => {
              const items = p.items.filter(available);
              const on = items.length > 0 && same(muscles, items);
              return (
                <button
                  key={p.id}
                  onClick={() => setMuscles(on ? [] : items)}
                  className={`chip py-2 text-[13px] ${on ? "border-transparent bg-ink text-on-ink hover:text-on-ink" : ""}`}
                >
                  {p.label}
                </button>
              );
            })}
            {muscles.length > 0 && (
              <button onClick={() => setMuscles([])} className="chip border-transparent py-2 text-[13px]">
                {t("common.clear")}
              </button>
            )}
          </div>
        </div>

        {GROUPS.map((g) => (
          <div key={g}>
            <div className="eyebrow mb-2">{t(`muscleGroups.${g}`)}</div>
            <div className="grid grid-cols-2 gap-1.5">
              {MUSCLES.filter((m) => m.group === g).map((m) => {
                const on = muscles.includes(m.key);
                const n = counts[m.key] ?? 0;
                const ok = n > 0;
                return (
                  <button
                    key={m.key}
                    disabled={!ok && !on}
                    onClick={() => toggle(m.key)}
                    onPointerEnter={() => setHovered(m.key)}
                    onPointerLeave={() => setHovered(null)}
                    aria-pressed={on}
                    className={`flex items-center gap-2.5 rounded-2xl border px-3 py-2.5 text-start text-sm transition-all duration-200 disabled:opacity-35 ${
                      on
                        ? "border-transparent bg-accent text-on-accent"
                        : hovered === m.key
                          ? "bg-raised"
                          : "bg-surface hover:bg-raised"
                    }`}
                  >
                    <span
                      className={`flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-md border transition ${
                        on ? "border-on-accent/30 bg-on-accent text-accent" : ""
                      }`}
                    >
                      {on && <Check size={12} strokeWidth={3} />}
                    </span>
                    <span className="flex-1 truncate font-medium">{m.label}</span>
                    <span className={`num text-xs ${on ? "opacity-60" : "text-faint"}`}>{n}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
