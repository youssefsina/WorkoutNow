"use client";

import { useState } from "react";
import toast from "react-hot-toast";
import { AnimatePresence, motion } from "framer-motion";
import { Loader2, Minus, Plus, RefreshCw, Repeat, X, Heart, AlertCircle } from "lucide-react";
import ExerciseMedia from "../ExerciseMedia";
import ExerciseSheet from "../ExerciseSheet";
import { useTrain } from "@/store/train";
import { useLog } from "@/store/log";
import { GOALS, formatRest } from "@/lib/training";
import { equipmentLabel, muscleLabel } from "@/lib/muscles";
import type { PlannedExercise } from "@/lib/types";
import { useI18n } from "@/i18n/I18nProvider";
import { useExName } from "@/i18n/exercises";

export default function WorkoutStep() {
  const { t } = useI18n();
  const exn = useExName();
  const { workout, goal, count, loading, error, missing, equipment, title } = useTrain();
  const { setGoal, setCount, generate, swap, removeAt, replaceAt } = useTrain.getState();
  const favorites = useLog((s) => s.favorites);
  const [swapping, setSwapping] = useState<number | null>(null);
  const [open, setOpen] = useState<number | null>(null);

  const regen = async (patch?: () => void) => {
    patch?.();
    const ok = await useTrain.getState().generate();
    if (!ok) toast.error(useTrain.getState().error || t("train.error"));
  };

  const doSwap = async (i: number) => {
    setSwapping(i);
    const ok = await swap(i);
    setSwapping(null);
    if (!ok) toast(t("train.noOther"));
  };

  const active = open !== null ? workout[open] : null;

  return (
    <div>
      {/* Controls */}
      <div className="mb-5 flex flex-wrap items-center gap-2 sm:gap-3">
        <div className="inline-flex rounded-full bg-raised p-1">
          {GOALS.map((g) => (
            <button
              key={g.key}
              onClick={() => goal !== g.key && regen(() => setGoal(g.key))}
              title={g.blurb}
              className={`rounded-full px-3.5 py-1.5 text-[13px] font-medium transition sm:px-4 ${
                goal === g.key ? "bg-surface text-fg shadow-card" : "text-muted hover:text-fg"
              }`}
            >
              {g.label}
            </button>
          ))}
        </div>

        <div className="inline-flex items-center rounded-full bg-raised p-1">
          <button
            onClick={() => regen(() => setCount(count - 1))}
            disabled={count <= 3 || loading}
            className="flex h-8 w-8 items-center justify-center rounded-full text-muted transition hover:bg-surface hover:text-fg disabled:opacity-30"
            aria-label={t("train.fewer")}
          >
            <Minus size={14} />
          </button>
          <span className="num min-w-[78px] text-center text-[13px] font-medium">{t("common.exercises", { count })}</span>
          <button
            onClick={() => regen(() => setCount(count + 1))}
            disabled={count >= 12 || loading}
            className="flex h-8 w-8 items-center justify-center rounded-full text-muted transition hover:bg-surface hover:text-fg disabled:opacity-30"
            aria-label={t("train.more")}
          >
            <Plus size={14} />
          </button>
        </div>

        <button onClick={() => regen()} disabled={loading} className="btn-quiet h-10 px-3.5 text-[13px]">
          <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
          {t("train.shuffle")}
        </button>
      </div>

      {missing.length > 0 && (
        <div className="mb-4 flex items-start gap-2.5 rounded-2xl border border-z4/25 bg-z4/10 px-4 py-3 text-sm">
          <AlertCircle size={16} className="mt-0.5 shrink-0 text-z4" />
          <span>
            {t("train.missing", { count: missing.length, muscles: missing.map(muscleLabel).join(", ") })}
          </span>
        </div>
      )}

      {error && !loading && workout.length === 0 && (
        <div className="card flex flex-col items-center px-6 py-14 text-center">
          <p className="text-muted">{error}</p>
          <button onClick={() => regen()} className="btn-primary mt-5 h-11 px-6 text-sm">
            {t("common.tryAgain")}
          </button>
        </div>
      )}

      {loading && workout.length === 0 && (
        <div className="grid gap-2.5 lg:grid-cols-2 lg:gap-3">
          {Array.from({ length: count }).map((_, i) => (
            <div key={i} className="card flex h-[104px] animate-pulse items-center gap-4 p-3">
              <div className="h-20 w-20 rounded-2xl bg-raised" />
              <div className="flex-1 space-y-2">
                <div className="h-4 w-1/2 rounded bg-raised" />
                <div className="h-3 w-1/3 rounded bg-raised" />
              </div>
            </div>
          ))}
        </div>
      )}

      <ol className={`grid gap-2.5 lg:grid-cols-2 lg:gap-3 transition-opacity ${loading ? "opacity-50" : ""}`}>
        <AnimatePresence initial={false}>
          {workout.map((ex, i) => (
            <motion.li
              key={ex.id}
              layout
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            >
              <ExerciseRow
                index={i}
                ex={ex}
                favorite={favorites.some((f) => f.id === ex.id)}
                swapping={swapping === i}
                onOpen={() => setOpen(i)}
                onSwap={() => doSwap(i)}
                onRemove={() => {
                  removeAt(i);
                  toast(t("train.removed", { name: exn(ex.id, ex.name) }));
                }}
              />
            </motion.li>
          ))}
        </AnimatePresence>
      </ol>

      {!loading && workout.length === 0 && !error && (
        <div className="card flex flex-col items-center px-6 py-14 text-center">
          <p className="text-muted">{title ? t("train.readyToBuild", { title }) : t("train.empty")}</p>
          <button onClick={() => generate()} className="btn-primary mt-5 h-11 px-6 text-sm">
            {t("train.generate")}
          </button>
        </div>
      )}

      <ExerciseSheet
        exercise={active}
        open={open !== null}
        onClose={() => setOpen(null)}
        swapContext={
          open !== null
            ? {
                equipment,
                goal,
                exclude: workout.map((w) => w.id),
                onPick: (picked: PlannedExercise) => replaceAt(open, picked),
              }
            : undefined
        }
      />
    </div>
  );
}

function ExerciseRow({
  index,
  ex,
  favorite,
  swapping,
  onOpen,
  onSwap,
  onRemove,
}: {
  index: number;
  ex: PlannedExercise;
  favorite: boolean;
  swapping: boolean;
  onOpen: () => void;
  onSwap: () => void;
  onRemove: () => void;
}) {
  const { t } = useI18n();
  const exn = useExName();
  const name = exn(ex.id, ex.name);
  return (
    <div className="group card flex items-center gap-3 p-2.5 pe-3 transition hover:bg-raised/60 sm:gap-4 sm:p-3">
      <button onClick={onOpen} className="relative shrink-0" aria-label={t("train.open", { name })}>
        <ExerciseMedia id={ex.id} name={name} className="h-[76px] w-[76px] rounded-2xl sm:h-20 sm:w-20" />
        <span className="num absolute start-1.5 top-1.5 rounded-full bg-black/60 px-1.5 py-0.5 text-[10px] font-semibold text-white backdrop-blur">
          {String(index + 1).padStart(2, "0")}
        </span>
      </button>

      <button onClick={onOpen} className="min-w-0 flex-1 text-start">
        <div className="flex items-center gap-1.5">
          <span className="truncate font-medium sm:text-[17px]">{name}</span>
          {favorite && <Heart size={12} className="shrink-0 fill-ember text-ember" />}
        </div>
        <div className="mt-0.5 truncate text-xs text-muted">
          {muscleLabel(ex.focus)} · {equipmentLabel(ex.equipment)}
          <span className="hidden sm:inline"> · <span>{t(`mechanic.${ex.mechanic}`)}</span></span>
        </div>
        <div className="num mt-2 flex items-center gap-2 text-[13px]">
          <span className="font-semibold">
            {ex.sets} × {ex.reps}
          </span>
          <span className="h-1 w-1 rounded-full bg-faint" />
          <span className="text-muted">{t("train.restAfter", { rest: formatRest(ex.rest) })}</span>
        </div>
      </button>

      <div className="flex shrink-0 flex-col gap-1 sm:flex-row">
        <button onClick={onSwap} disabled={swapping} className="icon-btn h-9 w-9 bg-transparent text-muted hover:bg-surface hover:text-fg" aria-label={t("train.swapExercise")} title={t("train.swap")}>
          {swapping ? <Loader2 size={16} className="animate-spin" /> : <Repeat size={16} />}
        </button>
        <button onClick={onRemove} className="icon-btn h-9 w-9 bg-transparent text-muted hover:bg-surface hover:text-fg" aria-label={t("train.removeExercise")} title={t("common.remove")}>
          <X size={16} />
        </button>
      </div>
    </div>
  );
}
