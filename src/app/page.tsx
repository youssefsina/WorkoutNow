"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Loader2, Play } from "lucide-react";
import StepHeader from "@/components/train/StepHeader";
import TodayCard from "@/components/train/TodayCard";
import EquipmentStep from "@/components/train/EquipmentStep";
import MuscleStep from "@/components/train/MuscleStep";
import WorkoutStep from "@/components/train/WorkoutStep";
import { useTrain } from "@/store/train";
import { useSession } from "@/store/session";
import { useLog } from "@/store/log";
import { useCatalog } from "@/hooks/useCatalog";
import { useMounted } from "@/hooks/useMounted";
import { EQUIPMENT, MUSCLE_PRESETS, muscleLabel } from "@/lib/muscles";
import { estimateMinutes } from "@/lib/training";
import { scrollToTop } from "@/lib/ui";
import { useI18n } from "@/i18n/I18nProvider";

function autoTitle(muscles: string[]) {
  const preset = MUSCLE_PRESETS.find((p) => p.items.length === muscles.length && p.items.every((m) => muscles.includes(m)));
  if (preset) return preset.label;
  const labels = muscles.map(muscleLabel);
  return labels.length > 3 ? `${labels.slice(0, 3).join(" + ")} +${labels.length - 3}` : labels.join(" + ");
}

export default function TrainPage() {
  const { t, dir: textDir } = useI18n();
  const sign = textDir === "rtl" ? -1 : 1;
  const mounted = useMounted();
  const router = useRouter();
  const { step, equipment, muscles, workout, loading, title, goal } = useTrain();
  const { setStep, generate } = useTrain.getState();
  const active = useSession((s) => s.active);
  const planned = useLog((s) => Boolean(s.settings.plan));
  const catalog = useCatalog(equipment);
  const [confirmReplace, setConfirmReplace] = useState(false);
  const [dir, setDir] = useState(1);

  // Arriving from a split with no workout yet: build it.
  useEffect(() => {
    if (mounted && step === 2 && workout.length === 0 && muscles.length > 0 && equipment.length > 0 && !loading) {
      generate();
    }
  }, [mounted]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => setConfirmReplace(false), [step]);

  if (!mounted) return <div className="mx-auto max-w-6xl px-4 pt-10 sm:px-6" />;

  const go = (s: 0 | 1 | 2) => {
    setDir(s > step ? 1 : -1);
    setStep(s);
    scrollToTop();
  };

  const next = async () => {
    if (step === 0) return go(1);
    if (step === 1) {
      const ok = await generate();
      if (ok) go(2);
      else toast.error(useTrain.getState().error || t("train.error"));
      return;
    }
    // Start
    const hasProgress = active?.exercises.some((e) => e.sets.some((s) => s.done));
    if (hasProgress && !confirmReplace) {
      setConfirmReplace(true);
      return;
    }
    useSession.getState().start(title || autoTitle(muscles), goal, workout);
    router.push("/session");
  };

  const buildToday = async () => {
    scrollToTop();
    const st = useTrain.getState();
    if (!st.equipment.length) return; // loadPlan sent us to the equipment step first
    setDir(1);
    const ok = await st.generate();
    if (!ok) toast.error(useTrain.getState().error || t("train.error"));
  };

  const canNext = step === 0 ? equipment.length > 0 : step === 1 ? muscles.length > 0 && !loading : workout.length > 0;
  const minutes = estimateMinutes(workout);
  const totalSets = workout.reduce((s, e) => s + e.sets, 0);

  const summaries = [
    equipment.length ? EQUIPMENT.filter((e) => equipment.includes(e.key)).map((e) => e.label).join(", ") : "",
    muscles.length ? muscles.map(muscleLabel).join(", ") : "",
    workout.length ? t("train.summary", { exercises: t("common.exercises", { count: workout.length }), minutes }) : "",
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6">
      {active && (
        <Link
          href="/session"
          className="mt-4 flex items-center gap-3 rounded-2xl bg-accent px-4 py-3 text-on-accent transition hover:brightness-105"
        >
          <span className="relative flex h-2.5 w-2.5">
            <span className="pulse-ring absolute inset-0 rounded-full bg-on-accent" />
            <span className="relative h-2.5 w-2.5 rounded-full bg-on-accent" />
          </span>
          <span className="text-sm font-medium">{t("train.inProgress", { title: active.title })}</span>
          <span className="ms-auto flex items-center gap-1 text-sm font-semibold">
            {t("train.resume")} <ArrowRight size={15} className="flip-rtl" />
          </span>
        </Link>
      )}

      <TodayCard onBuild={buildToday} />

      <section className="pb-8 pt-6 sm:pt-10">
        <div className={`mb-6 flex justify-center ${planned ? "hidden" : ""}`}>
          <span className="glass inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-medium text-muted">
            <span className="h-1.5 w-1.5 rounded-full bg-accent shadow-[0_0_8px_rgb(var(--accent))]" />
            {title ? t("train.splitDay", { title }) : t("train.pill")}
          </span>
        </div>
        <div className="mx-auto max-w-2xl">
          <StepHeader
            step={step}
            summaries={summaries}
            canReach={(i) => i <= step || (i === 1 && equipment.length > 0) || (i === 2 && workout.length > 0)}
            onStep={(i) => (i === 2 && step === 1 ? next() : go(i))}
          />
        </div>
      </section>

      <AnimatePresence mode="wait" initial={false} custom={dir}>
        <motion.section
          key={step}
          custom={dir}
          initial={{ opacity: 0, x: dir * 24 * sign }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: dir * -24 * sign }}
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="mb-6 sm:mb-8">
            <h1 className="font-display text-[32px] font-bold leading-[1.05] tracking-tight sm:text-5xl">
              {t(`train.titles.${(["equipment", "muscles", "workout"] as const)[step]}`)}
            </h1>
            <p className="mt-2 text-muted sm:text-lg">
              {step === 0 && title ? t("train.titles.thenBuild", { title }) : t(`train.titles.${(["equipment", "muscles", "workout"] as const)[step]}Sub`)}
            </p>
          </div>

          {step === 0 && <EquipmentStep counts={catalog.byEquipment} />}
          {step === 1 && <MuscleStep counts={catalog.byMuscle} />}
          {step === 2 && <WorkoutStep />}
        </motion.section>
      </AnimatePresence>

      {/* Action bar */}
      <div className="pointer-events-none sticky bottom-[calc(5.75rem+env(safe-area-inset-bottom))] z-30 mt-8 flex justify-center md:bottom-6">
        <div className="pointer-events-auto flex w-full max-w-xl items-center gap-2 rounded-full border bg-surface/75 p-1.5 shadow-lift backdrop-blur-2xl">
          <button
            onClick={() => step > 0 && go((step - 1) as 0 | 1)}
            disabled={step === 0}
            className="icon-btn h-11 w-11 shrink-0 bg-transparent hover:bg-raised"
            aria-label={t("common.back")}
          >
            <ArrowLeft size={18} className="flip-rtl" />
          </button>
          <div className="min-w-0 flex-1 truncate px-1 text-sm text-muted">
            {step === 0 ? (
              <span className="num">{equipment.length ? t("train.bar.selected", { count: equipment.length }) : t("train.bar.selectEquipment")}</span>
            ) : step === 1 ? (
              <span className="num">{muscles.length ? t("train.bar.muscles", { count: muscles.length }) : t("train.bar.selectMuscles")}</span>
            ) : (
              <span className="num">
                <span className="font-medium text-fg">{t("train.bar.minutes", { count: minutes })}</span> · {t("common.sets", { count: totalSets })}
              </span>
            )}
          </div>
          <button
              onClick={next}
              disabled={!canNext}
              className={`${step === 2 ? "btn-accent" : "btn-primary"} h-11 shrink-0 px-5 text-sm sm:px-6`}
            >
              {step === 1 && loading ? (
                <>
                  <Loader2 size={16} className="animate-spin" /> {t("train.bar.building")}
                </>
              ) : step === 2 ? (
                <>
                  <Play size={15} className="fill-current" /> {confirmReplace ? t("train.bar.replace") : t("train.bar.start")}
                </>
              ) : (
                <>
                  {step === 1 ? t("train.bar.build") : t("common.continue")} <ArrowRight size={16} className="flip-rtl" />
                </>
              )}
            </button>
        </div>
      </div>
    </div>
  );
}
