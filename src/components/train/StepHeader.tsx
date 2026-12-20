"use client";

import { Check, Dumbbell, ListChecks, PersonStanding } from "lucide-react";
import { useI18n } from "@/i18n/I18nProvider";

const STEPS = [
  { label: "equipment", icon: Dumbbell },
  { label: "muscles", icon: PersonStanding },
  { label: "workout", icon: ListChecks },
];

export default function StepHeader({
  step,
  summaries,
  canReach,
  onStep,
}: {
  step: number;
  summaries: string[];
  canReach: (i: number) => boolean;
  onStep: (i: 0 | 1 | 2) => void;
}) {
  const { t, num } = useI18n();
  return (
    <ol className="relative grid grid-cols-3">
      {/* Track */}
      <div className="absolute left-[16.66%] right-[16.66%] top-5 h-[2px] rounded-full bg-fg/10 sm:top-6">
        <div
          className="h-full rounded-full bg-accent transition-all duration-500 ease-out"
          style={{ width: `${(step / 2) * 100}%` }}
        />
      </div>

      {STEPS.map(({ label, icon: Icon }, i) => {
        const state = i < step ? "done" : i === step ? "active" : "todo";
        const reachable = canReach(i);
        return (
          <li key={label} className="relative">
            <button
              type="button"
              disabled={!reachable}
              onClick={() => onStep(i as 0 | 1 | 2)}
              className="group flex w-full flex-col items-center text-center disabled:cursor-default"
              aria-current={state === "active" ? "step" : undefined}
            >
              <span
                className={`relative flex h-10 w-10 items-center justify-center rounded-full transition-all duration-300 sm:h-12 sm:w-12 ${
                  state === "active"
                    ? "bg-accent text-on-accent shadow-glow"
                    : state === "done"
                      ? "bg-ink text-on-ink"
                      : "border bg-surface text-faint"
                } ${reachable && state !== "active" ? "group-hover:scale-105" : ""}`}
              >
                {state === "active" && <span className="pulse-ring absolute inset-0 rounded-full bg-accent/40" />}
                {state === "done" ? <Check size={18} strokeWidth={2.6} className="relative" /> : <Icon size={19} className="relative" />}
              </span>
              <span className={`mt-2.5 text-[13px] font-semibold sm:text-sm ${state === "todo" ? "text-faint" : "text-fg"}`}>
                <span className="num me-1 text-faint">0{i + 1}</span>
                {t(`train.steps.${label}`)}
              </span>
              <span className="mt-0.5 block w-full truncate px-2 text-[11px] text-muted sm:text-xs">{summaries[i] || "\u00a0"}</span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}
