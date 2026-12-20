"use client";

import { useEffect, useState } from "react";
import { Heart, Loader2, Repeat } from "lucide-react";
import Sheet from "./Sheet";
import ExerciseMedia from "./ExerciseMedia";
import type { PlannedExercise } from "@/lib/types";
import { equipmentLabel, muscleLabel } from "@/lib/muscles";
import { formatRest, type Goal } from "@/lib/training";
import { useLog } from "@/store/log";
import { useI18n } from "@/i18n/I18nProvider";
import { useExName, useExInstructions } from "@/i18n/exercises";

interface Props {
  exercise: PlannedExercise | null;
  open: boolean;
  onClose: () => void;
  /** When provided, shows alternatives that can replace this exercise. */
  swapContext?: { equipment: string[]; goal: Goal; exclude: string[]; onPick: (ex: PlannedExercise) => void };
}

export default function ExerciseSheet({ exercise, open, onClose, swapContext }: Props) {
  const { t } = useI18n();
  const exn = useExName();
  const steps = useExInstructions(exercise?.id, exercise?.instructions ?? []);
  const [tab, setTab] = useState<"how" | "swap">("how");
  const [alts, setAlts] = useState<PlannedExercise[] | null>(null);
  const [loading, setLoading] = useState(false);
  const favorite = useLog((s) => (exercise ? s.favorites.some((f) => f.id === exercise.id) : false));
  const toggleFavorite = useLog((s) => s.toggleFavorite);

  useEffect(() => {
    if (open) {
      setTab("how");
      setAlts(null);
    }
  }, [open, exercise?.id]);

  useEffect(() => {
    if (tab !== "swap" || !swapContext || !exercise || alts || loading) return;
    setLoading(true);
    fetch("/api/v1/workouts/swap", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        mode: "list",
        muscle: exercise.focus,
        equipment: swapContext.equipment,
        goal: swapContext.goal,
        exclude: swapContext.exclude,
      }),
    })
      .then((r) => r.json())
      .then((j) => setAlts(j.data || []))
      .catch(() => setAlts([]))
      .finally(() => setLoading(false));
  }, [tab, swapContext, exercise, alts, loading]);

  if (!exercise) return null;

  return (
    <Sheet open={open} onClose={onClose} title={exn(exercise.id, exercise.name)} wide>
      <ExerciseMedia id={exercise.id} name={exn(exercise.id, exercise.name)} live className="aspect-[16/10] w-full rounded-2xl" />

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <span className="chip">{equipmentLabel(exercise.equipment)}</span>
        <span className="chip">{t(`mechanic.${exercise.mechanic}`)}</span>
        <span className="chip">{t(`level.${exercise.level}`)}</span>
        <button
          onClick={() => toggleFavorite({ id: exercise.id, name: exercise.name, focus: exercise.focus })}
          className={`chip ms-auto ${favorite ? "border-transparent bg-ember/15 text-ember" : ""}`}
        >
          <Heart size={13} className={favorite ? "fill-current" : ""} />
          {favorite ? t("exercise.saved") : t("exercise.save")}
        </button>
      </div>

      <div className="mt-4 grid grid-cols-3 divide-x rtl:divide-x-reverse overflow-hidden rounded-2xl border bg-sunken text-center">
        {[
          [t("exercise.sets"), String(exercise.sets)],
          [t("exercise.reps"), exercise.reps],
          [t("exercise.rest"), formatRest(exercise.rest)],
        ].map(([k, v]) => (
          <div key={k} className="px-2 py-3">
            <div className="font-display text-xl font-semibold num">{v}</div>
            <div className="eyebrow mt-0.5">{k}</div>
          </div>
        ))}
      </div>
      <p className="mt-2 text-xs text-muted">
        {t("exercise.rir", { rir: exercise.rir })}
      </p>

      {swapContext && (
        <div className="mt-5 inline-flex rounded-full bg-raised p-1 text-sm">
          {(["how", "swap"] as const).map((k) => (
            <button
              key={k}
              onClick={() => setTab(k)}
              className={`rounded-full px-4 py-1.5 font-medium transition ${tab === k ? "bg-surface text-fg shadow-card" : "text-muted"}`}
            >
              {k === "how" ? t("exercise.how") : t("exercise.alternatives")}
            </button>
          ))}
        </div>
      )}

      {tab === "how" ? (
        <>
          <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-sm">
            <div>
              <span className="eyebrow me-2">{t("exercise.primary")}</span>
              {exercise.primary.map(muscleLabel).join(", ")}
            </div>
            {exercise.secondary.length > 0 && (
              <div>
                <span className="eyebrow me-2">{t("exercise.secondary")}</span>
                <span className="text-muted">{exercise.secondary.map(muscleLabel).join(", ")}</span>
              </div>
            )}
          </div>
          <ol className="mt-5 space-y-3">
            {steps.map((step, i) => (
              <li key={i} className="flex gap-3 text-[15px] leading-relaxed">
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-raised text-xs font-semibold num text-muted">
                  {i + 1}
                </span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
        </>
      ) : (
        <div className="mt-5">
          {loading && (
            <div className="flex justify-center py-10 text-muted">
              <Loader2 className="animate-spin" />
            </div>
          )}
          {alts && alts.length === 0 && <p className="py-8 text-center text-sm text-muted">{t("exercise.noAlternatives")}</p>}
          <div className="grid gap-2">
            {alts?.map((a) => (
              <button
                key={a.id}
                onClick={() => {
                  swapContext?.onPick(a);
                  onClose();
                }}
                className="group flex items-center gap-3 rounded-2xl border p-2 pe-4 text-start transition hover:bg-raised"
              >
                <ExerciseMedia id={a.id} name={exn(a.id, a.name)} animate={false} className="h-14 w-14 shrink-0 rounded-xl" />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium">{exn(a.id, a.name)}</div>
                  <div className="text-xs text-muted">
                    {equipmentLabel(a.equipment)} · <span>{t(`mechanic.${a.mechanic}`)}</span>
                  </div>
                </div>
                <Repeat size={15} className="text-faint transition group-hover:text-fg" />
              </button>
            ))}
          </div>
        </div>
      )}
    </Sheet>
  );
}
