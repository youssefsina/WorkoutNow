"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import toast from "react-hot-toast";
import { Check, ChevronDown, Info, Minus, Plus, Trash2, X } from "lucide-react";
import ExerciseMedia from "@/components/ExerciseMedia";
import ExerciseSheet from "@/components/ExerciseSheet";
import Sheet from "@/components/Sheet";
import Ring from "@/components/Ring";
import { useSession, type ActiveExercise } from "@/store/session";
import { useLog, useAllSessions } from "@/store/log";
import { useAuth } from "@/store/auth";
import { useMounted } from "@/hooks/useMounted";
import { equipmentLabel, muscleLabel } from "@/lib/muscles";
import { formatClock, formatRest, LB_PER_KG } from "@/lib/training";
import { cloudEnabled } from "@/lib/supabase";
import type { PlannedExercise } from "@/lib/types";
import { beep } from "@/lib/sound";
import { strengthKcal } from "@/lib/profile";
import { newRecords } from "@/lib/progress";

function useNow(interval = 1000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), interval);
    return () => clearInterval(t);
  }, [interval]);
  return now;
}

export default function SessionPage() {
  const mounted = useMounted();
  const router = useRouter();
  const active = useSession((s) => s.active);
  const unit = useLog((s) => s.settings.unit);
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [info, setInfo] = useState<PlannedExercise | null>(null);

  if (!mounted) return null;

  if (!active) {
    return (
      <div className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center px-6 text-center">
        <h1 className="font-display text-3xl font-bold">No workout running</h1>
        <p className="mt-2 text-muted">Build one in three steps, then hit start.</p>
        <Link href="/" className="btn-primary mt-6 h-11 px-6 text-sm">
          Build a workout
        </Link>
      </div>
    );
  }

  return (
    <SessionView
      onFinish={() => setSummaryOpen(true)}
      onInfo={setInfo}
      summary={
        <FinishSheet
          open={summaryOpen}
          onClose={() => setSummaryOpen(false)}
          onSaved={() => router.push("/log")}
          onDiscarded={() => router.push("/")}
          unit={unit}
        />
      }
      infoSheet={<ExerciseSheet exercise={info} open={!!info} onClose={() => setInfo(null)} />}
    />
  );
}

function SessionView({
  onFinish,
  onInfo,
  summary,
  infoSheet,
}: {
  onFinish: () => void;
  onInfo: (e: PlannedExercise) => void;
  summary: React.ReactNode;
  infoSheet: React.ReactNode;
}) {
  const active = useSession((s) => s.active)!;
  const { unit } = useLog((s) => s.settings);
  const updateSettings = useLog((s) => s.updateSettings);
  const now = useNow();

  const total = active.exercises.reduce((s, e) => s + e.sets.length, 0);
  const done = active.exercises.reduce((s, e) => s + e.sets.filter((x) => x.done).length, 0);
  const volume = active.exercises.reduce(
    (v, e) => v + e.sets.filter((x) => x.done).reduce((s, x) => s + (parseFloat(x.weight) || 0) * (parseInt(x.reps) || 0), 0),
    0
  );
  const currentIndex = active.exercises.findIndex((e) => e.sets.some((s) => !s.done));

  return (
    <div className="min-h-dvh pb-40">
      <header className="sticky top-0 z-30 border-b bg-bg/70 pt-[env(safe-area-inset-top)] backdrop-blur-2xl">
        <div className="mx-auto flex h-16 max-w-3xl items-center gap-3 px-4">
          <Link href="/" className="icon-btn h-10 w-10" aria-label="Minimise workout">
            <ChevronDown size={18} />
          </Link>
          <div className="min-w-0 flex-1 text-center">
            <div className="truncate text-sm font-medium">{active.title}</div>
            <div className="num font-display text-lg font-semibold leading-tight">{formatClock((now - active.startedAt) / 1000)}</div>
          </div>
          <button onClick={onFinish} className="btn-accent h-10 px-5 text-sm">
            Finish
          </button>
        </div>
        <div className="h-[3px] bg-fg/5">
          <div className="h-full bg-accent transition-all duration-500 ease-out" style={{ width: `${total ? (done / total) * 100 : 0}%` }} />
        </div>
      </header>

      <div className="mx-auto max-w-3xl px-4">
        <div className="mt-5 grid grid-cols-3 gap-2">
          <Stat label="Sets" value={`${done}/${total}`} />
          <Stat label={`Volume · ${unit}`} value={Math.round(volume).toLocaleString()} />
          <button
            onClick={() => updateSettings({ unit: unit === "kg" ? "lb" : "kg" })}
            className="rounded-2xl border bg-surface px-3 py-3 text-left transition hover:bg-raised"
          >
            <div className="font-display text-xl font-semibold">
              <span className={unit === "kg" ? "text-fg" : "text-faint"}>kg</span>
              <span className="mx-1 text-faint">/</span>
              <span className={unit === "lb" ? "text-fg" : "text-faint"}>lb</span>
            </div>
            <div className="eyebrow mt-0.5">Units</div>
          </button>
        </div>

        <ol className="mt-6 space-y-3">
          {active.exercises.map((ae, i) => (
            <ExerciseBlock key={`${ae.ex.id}-${i}`} index={i} ae={ae} current={i === currentIndex} unit={unit} onInfo={() => onInfo(ae.ex)} />
          ))}
        </ol>

        <button onClick={onFinish} className="btn-primary mt-8 h-12 w-full text-sm">
          Finish workout
        </button>
      </div>

      <RestTimer />
      {summary}
      {infoSheet}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border bg-surface px-3 py-3">
      <div className="num font-display text-xl font-semibold">{value}</div>
      <div className="eyebrow mt-0.5">{label}</div>
    </div>
  );
}

function ExerciseBlock({
  index,
  ae,
  current,
  unit,
  onInfo,
}: {
  index: number;
  ae: ActiveExercise;
  current: boolean;
  unit: "kg" | "lb";
  onInfo: () => void;
}) {
  const { updateSet, toggleDone, addSet, removeSet, startRest } = useSession.getState();
  const sessions = useAllSessions();
  const ref = useRef<HTMLLIElement>(null);
  const finished = ae.sets.every((s) => s.done);
  const doneCount = ae.sets.filter((s) => s.done).length;

  // Last time this exercise was logged, for the "Previous" column.
  const previous = useMemo(() => {
    for (const s of sessions) {
      const hit = s.exercises.find((e) => e.id === ae.ex.id);
      if (hit && hit.sets.length) return hit.sets;
    }
    return null;
  }, [sessions, ae.ex.id]);

  const fmtWeight = (kg: number) => {
    const v = unit === "lb" ? kg * LB_PER_KG : kg;
    return Number.isInteger(v) ? String(v) : v.toFixed(1);
  };

  return (
    <li
      ref={ref}
      className={`card overflow-hidden transition-all duration-300 ${current ? "ring-1 ring-accent/50 shadow-glow" : ""} ${
        finished ? "opacity-70" : ""
      }`}
    >
      <div className="flex items-center gap-3 p-3">
        <button onClick={onInfo} className="group relative shrink-0">
          <ExerciseMedia id={ae.ex.id} name={ae.ex.name} live={current} className="h-16 w-16 rounded-2xl" />
          {finished && (
            <span className="absolute inset-0 flex items-center justify-center rounded-2xl bg-accent/85 text-on-accent">
              <Check size={22} strokeWidth={3} />
            </span>
          )}
        </button>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="num text-xs text-faint">{String(index + 1).padStart(2, "0")}</span>
            <span className="truncate font-medium">{ae.ex.name}</span>
          </div>
          <div className="mt-0.5 truncate text-xs text-muted">
            {muscleLabel(ae.ex.focus)} · {equipmentLabel(ae.ex.equipment)} · {ae.ex.reps} reps · {formatRest(ae.ex.rest)} rest
          </div>
        </div>
        <span className="num hidden text-xs text-muted sm:block">
          {doneCount}/{ae.sets.length}
        </span>
        <button onClick={onInfo} className="icon-btn h-9 w-9 bg-transparent text-muted hover:bg-raised" aria-label="How to">
          <Info size={16} />
        </button>
      </div>

      <div className="px-3 pb-3">
        <div className="grid grid-cols-[2rem_1fr_1fr_1fr_2.75rem] items-center gap-2 px-1 pb-1.5 text-[10px] font-medium uppercase tracking-[0.12em] text-faint">
          <span>Set</span>
          <span>Previous</span>
          <span className="text-center">{unit}</span>
          <span className="text-center">Reps</span>
          <span />
        </div>
        <div className="space-y-1.5">
          {ae.sets.map((s, j) => {
            const prev = previous?.[j];
            return (
              <div
                key={j}
                className={`grid grid-cols-[2rem_1fr_1fr_1fr_2.75rem] items-center gap-2 rounded-2xl px-1 py-1 transition-colors ${
                  s.done ? "bg-accent/10" : ""
                }`}
              >
                <span className="num text-center text-sm font-semibold text-muted">{j + 1}</span>
                <span className="num truncate text-xs text-faint">{prev ? `${fmtWeight(prev.weightKg)} × ${prev.reps}` : "—"}</span>
                <input
                  inputMode="decimal"
                  value={s.weight}
                  placeholder={prev ? fmtWeight(prev.weightKg) : "0"}
                  onChange={(e) => updateSet(index, j, { weight: e.target.value.replace(/[^0-9.,]/g, "") })}
                  className="num h-10 w-full rounded-xl border bg-sunken text-center text-[15px] font-medium outline-none transition placeholder:text-faint focus:border-accent/60"
                  aria-label={`Set ${j + 1} weight`}
                />
                <input
                  inputMode="numeric"
                  value={s.reps}
                  placeholder={ae.ex.reps.split("–").pop()?.replace(/\D/g, "") || "10"}
                  onChange={(e) => updateSet(index, j, { reps: e.target.value.replace(/\D/g, "") })}
                  className="num h-10 w-full rounded-xl border bg-sunken text-center text-[15px] font-medium outline-none transition placeholder:text-faint focus:border-accent/60"
                  aria-label={`Set ${j + 1} reps`}
                />
                <button
                  onClick={() => {
                    const nowDone = toggleDone(index, j);
                    if (nowDone) {
                      const isLastSetOfWorkout = useSession
                        .getState()
                        .active?.exercises.every((e) => e.sets.every((x) => x.done));
                      if (!isLastSetOfWorkout) startRest(ae.ex.rest);
                      if (navigator.vibrate) navigator.vibrate(15);
                    }
                  }}
                  aria-label={s.done ? `Undo set ${j + 1}` : `Complete set ${j + 1}`}
                  className={`mx-auto flex h-10 w-10 items-center justify-center rounded-xl transition-all duration-200 active:scale-90 ${
                    s.done ? "bg-accent text-on-accent" : "bg-raised text-faint hover:text-fg"
                  }`}
                >
                  <Check size={18} strokeWidth={3} />
                </button>
              </div>
            );
          })}
        </div>
        <div className="mt-2 flex gap-2">
          <button onClick={() => addSet(index)} className="btn-quiet h-9 flex-1 text-xs">
            <Plus size={14} /> Add set
          </button>
          {ae.sets.length > 1 && (
            <button onClick={() => removeSet(index, ae.sets.length - 1)} className="btn-quiet h-9 px-3 text-xs" aria-label="Remove last set">
              <Minus size={14} />
            </button>
          )}
        </div>
      </div>
    </li>
  );
}

function RestTimer() {
  const restUntil = useSession((s) => s.restUntil);
  const restTotal = useSession((s) => s.restTotal);
  const { addRest, stopRest } = useSession.getState();
  const now = useNow(250);
  const left = restUntil ? Math.max(0, Math.ceil((restUntil - now) / 1000)) : 0;
  const fired = useRef<number | null>(null);

  useEffect(() => {
    if (!restUntil) return;
    if (left <= 3 && left > 0 && fired.current !== left) {
      fired.current = left;
      beep(660, 0.08);
    }
    if (left === 0) {
      beep(990, 0.25);
      if (navigator.vibrate) navigator.vibrate([120, 60, 120]);
      toast("Rest over. Next set.");
      stopRest();
      fired.current = null;
    }
  }, [left, restUntil, stopRest]);

  if (!restUntil) return null;

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 flex justify-center px-4 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
      <div className="flex w-full max-w-md items-center gap-3 rounded-full border bg-surface/90 p-2 pr-3 shadow-lift backdrop-blur-xl">
        <Ring value={restTotal ? left / restTotal : 0} size={52} stroke={4} color="rgb(var(--accent))">
          <span className="num text-[13px] font-semibold">{formatClock(left)}</span>
        </Ring>
        <div className="flex-1">
          <div className="text-sm font-medium">Rest</div>
          <div className="text-xs text-muted">Breathe. Next set is coming.</div>
        </div>
        <button onClick={() => addRest(-15)} className="icon-btn h-10 w-10 text-xs font-semibold num" aria-label="Remove 15 seconds">
          −15
        </button>
        <button onClick={() => addRest(15)} className="icon-btn h-10 w-10 text-xs font-semibold num" aria-label="Add 15 seconds">
          +15
        </button>
        <button onClick={stopRest} className="btn-primary h-10 px-4 text-xs">
          Skip
        </button>
      </div>
    </div>
  );
}

function FinishSheet({
  open,
  onClose,
  onSaved,
  onDiscarded,
  unit,
}: {
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
  onDiscarded: () => void;
  unit: "kg" | "lb";
}) {
  const active = useSession((s) => s.active);
  const user = useAuth((s) => s.user);
  const weightKg = useLog((s) => s.settings.weightKg);
  const allSessions = useAllSessions();
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  useEffect(() => setConfirmDiscard(false), [open]);
  if (!active) return null;

  const total = active.exercises.reduce((s, e) => s + e.sets.length, 0);
  const done = active.exercises.reduce((s, e) => s + e.sets.filter((x) => x.done).length, 0);
  const volume = active.exercises.reduce(
    (v, e) => v + e.sets.filter((x) => x.done).reduce((s, x) => s + (parseFloat(x.weight) || 0) * (parseInt(x.reps) || 0), 0),
    0
  );
  const minutes = Math.max(1, Math.round((Date.now() - active.startedAt) / 60000));
  const kcal = strengthKcal(minutes, weightKg);

  const save = async () => {
    const history = [...allSessions];
    const session = useSession.getState().finish(unit);
    if (!session) return;
    await useLog.getState().save(session);
    const synced = useLog.getState().sessions.find((s) => s.id === session.id)?.synced;
    toast.success(synced ? "Saved and synced" : "Saved on this device");
    const prs = newRecords(session, history);
    if (prs.length) {
      const f = (kg: number) => Math.round(unit === "lb" ? kg * LB_PER_KG : kg);
      toast(
        `New personal record${prs.length > 1 ? "s" : ""}: ${prs
          .slice(0, 3)
          .map((p) => `${p.name} ${f(p.weightKg)} ${unit} × ${p.reps}`)
          .join(", ")}`,
        { icon: "🏆", duration: 6000 }
      );
    }
    onSaved();
  };

  return (
    <Sheet open={open} onClose={onClose} title="Finish workout">
      <div className="flex flex-col items-center pt-2 text-center">
        <Ring value={total ? done / total : 0} size={132} stroke={8} color="rgb(var(--accent))">
          <div>
            <div className="num font-display text-3xl font-bold">{Math.round((total ? done / total : 0) * 100)}%</div>
            <div className="eyebrow">complete</div>
          </div>
        </Ring>
        <div className="mt-6 grid w-full grid-cols-3 gap-2">
          <Stat label="Minutes" value={String(minutes)} />
          <Stat label="Sets" value={`${done}`} />
          <Stat label={unit} value={Math.round(volume).toLocaleString()} />
        </div>
        {kcal && done > 0 && (
          <p className="mt-3 text-xs text-muted">
            ≈ <span className="num text-fg">{kcal}</span> kcal burned (estimate for {Math.round(weightKg!)} kg)
          </p>
        )}
        {done === 0 && <p className="mt-4 text-sm text-muted">No sets completed yet. Tick sets off as you go.</p>}
        {!user && cloudEnabled && done > 0 && (
          <p className="mt-4 text-xs text-muted">
            Saved on this device.{" "}
            <Link href="/me#account" className="text-fg underline underline-offset-4">
              Sign in
            </Link>{" "}
            (optional) to sync across devices.
          </p>
        )}
        <div className="mt-6 grid w-full gap-2">
          <button onClick={save} disabled={done === 0} className="btn-accent h-12 text-sm">
            <Check size={16} strokeWidth={3} /> Save workout
          </button>
          <div className="grid grid-cols-2 gap-2">
            <button onClick={onClose} className="btn-ghost h-11 text-sm">
              <X size={15} /> Keep going
            </button>
            <button
              onClick={() => {
                if (!confirmDiscard) return setConfirmDiscard(true);
                useSession.getState().discard();
                onDiscarded();
              }}
              className={`btn h-11 text-sm ${confirmDiscard ? "bg-z5 text-white" : "btn-ghost text-muted"}`}
            >
              <Trash2 size={15} /> {confirmDiscard ? "Tap to confirm" : "Discard"}
            </button>
          </div>
        </div>
      </div>
    </Sheet>
  );
}
