"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import toast from "react-hot-toast";
import { Pause, Play, SkipForward, X, Check } from "lucide-react";
import { ZONES, totalSeconds, zoneRange, type CardioSession } from "@/lib/cardio";
import { MACHINES, cardioKcal, machineSetting, type Machine, type MachineProfile } from "@/lib/machines";
import { formatClock } from "@/lib/training";
import { beep } from "@/lib/sound";
import { useLog, uid } from "@/store/log";
import { useI18n } from "@/i18n/I18nProvider";

interface Props {
  session: CardioSession;
  minutes?: number;
  hrMax: number | null;
  restingHr?: number;
  machine: Machine;
  profile: MachineProfile;
  onClose: () => void;
}

/** Full-screen interval timer. Time is derived from timestamps, so it stays accurate in background tabs. */
export default function CardioRunner({ session, minutes, hrMax, restingHr, machine, profile, onClose }: Props) {
  const { t, num } = useI18n();
  const phases = useMemo(() => session.build(minutes), [session, minutes]);
  const total = totalSeconds(phases);
  const modality = MACHINES.find((m) => m.key === machine)?.label ?? t("nav.cardio");
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [pausedAt, setPausedAt] = useState<number | null>(null);
  const [pausedTotal, setPausedTotal] = useState(0);
  const [offset, setOffset] = useState(0); // seconds added by skipping
  const [skipped, setSkipped] = useState<number[]>([]); // skipped seconds per phase
  const [now, setNow] = useState(Date.now());
  const [ended, setEnded] = useState(false);
  const lastBeep = useRef<string>("");

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 200);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !startedAt && onClose();
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [onClose, startedAt]);

  const elapsed = startedAt
    ? Math.min(total, ((pausedAt ?? now) - startedAt - pausedTotal) / 1000 + offset)
    : 0;

  let acc = 0;
  let idx = 0;
  for (; idx < phases.length; idx++) {
    if (elapsed < acc + phases[idx].seconds) break;
    acc += phases[idx].seconds;
  }
  const done = elapsed >= total;
  const phase = phases[Math.min(idx, phases.length - 1)];
  const phaseLeft = done ? 0 : acc + phase.seconds - elapsed;
  const next = phases[idx + 1];
  const zone = ZONES[phase.zone - 1];
  const range = hrMax ? zoneRange(zone, hrMax, restingHr) : null;
  const setting = machineSetting(machine, phase.zone, profile, { allOut: phase.allOut });
  const nextSetting = next ? machineSetting(machine, next.zone, profile, { allOut: next.allOut }) : null;

  // Beeps: countdown in the last 3 seconds of each phase, long tone on change.
  useEffect(() => {
    if (!startedAt || pausedAt || ended) return;
    const s = Math.ceil(phaseLeft);
    const key = `${idx}-${s}`;
    if (s <= 3 && s >= 1 && lastBeep.current !== key && phase.seconds > 8) {
      lastBeep.current = key;
      beep(660, 0.08);
    }
  }, [phaseLeft, idx, startedAt, pausedAt, ended, phase.seconds]);

  const prevIdx = useRef(0);
  useEffect(() => {
    if (idx !== prevIdx.current && startedAt) {
      beep(990, 0.25);
      if (navigator.vibrate) navigator.vibrate(150);
    }
    prevIdx.current = idx;
  }, [idx, startedAt]);

  useEffect(() => {
    if (done && startedAt && !ended) setEnded(true);
  }, [done, startedAt, ended]);

  const zoneMinutesSoFar = () => {
    const out = [0, 0, 0, 0, 0];
    let t = 0;
    phases.forEach((p, i) => {
      const spent = Math.max(0, Math.min(p.seconds, elapsed - t));
      out[p.zone - 1] += Math.max(0, spent - (skipped[i] ?? 0)) / 60;
      t += p.seconds;
    });
    return out.map((v) => Math.round(v * 10) / 10);
  };

  const togglePause = () => {
    if (!startedAt) {
      setStartedAt(Date.now());
      beep(880, 0.15);
      return;
    }
    if (pausedAt) {
      setPausedTotal((p) => p + (Date.now() - pausedAt));
      setPausedAt(null);
    } else setPausedAt(Date.now());
  };

  const skip = () => {
    if (!startedAt || done) return;
    const left = phaseLeft + 0.01;
    setSkipped((sk) => {
      const copy = [...sk];
      copy[idx] = (copy[idx] ?? 0) + left;
      return copy;
    });
    setOffset((o) => o + left);
  };

  const save = async () => {
    const zm = zoneMinutesSoFar();
    const mins = Math.max(1, Math.round(zm.reduce((a, b) => a + b, 0)));
    await useLog.getState().save({
      id: uid(),
      kind: "cardio",
      title: `${session.name} · ${modality}`,
      completedAt: new Date().toISOString(),
      durationMin: mins,
      exercises: [],
      volumeKg: 0,
      cardio: { sessionId: session.id, modality, zoneMinutes: zm },
    });
    toast.success(t("cardio.saved"));
    onClose();
  };

  // Progress through the whole session, drawn as a zone timeline.
  const timeline = (
    <div className="relative">
      <div className="flex h-10 items-end gap-[2px]">
        {phases.map((p, i) => (
          <div
            key={i}
            className="rounded-[3px] transition-opacity"
            style={{
              flexGrow: p.seconds,
              minWidth: 2,
              height: `${28 + p.zone * 14}%`,
              background: ZONES[p.zone - 1].color,
              opacity: i < idx ? 0.35 : i === idx ? 1 : 0.6,
            }}
          />
        ))}
      </div>
      <div className="absolute -bottom-2 top-0 w-[2px] rounded-full bg-fg" style={{ insetInlineStart: `${(elapsed / total) * 100}%` }} />
    </div>
  );

  return (
    <motion.div
      className="fixed inset-0 z-50 flex flex-col bg-bg"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.2 }}
    >
      <div
        className="pointer-events-none absolute inset-0 transition-colors duration-700"
        style={{ background: `radial-gradient(80% 60% at 50% 35%, color-mix(in srgb, ${zone.color} ${startedAt ? 16 : 6}%, transparent), transparent 70%)` }}
      />

      <header className="relative flex h-16 items-center justify-between px-4 mt-[env(safe-area-inset-top)]">
        <button
          onClick={() => (startedAt && !ended ? setEnded(true) : onClose())}
          className="icon-btn h-10 w-10"
          aria-label={startedAt ? t("cardio.endSession") : t("common.close")}
        >
          <X size={18} />
        </button>
        <div className="text-center">
          <div className="text-sm font-medium">{session.name}</div>
          <div className="num text-xs text-muted">
            {formatClock(elapsed)} / {formatClock(total)}
          </div>
        </div>
        <div className="w-10" />
      </header>

      <div className="relative mx-auto flex w-full max-w-xl flex-1 flex-col justify-center px-6">
        {ended ? (
          <div className="text-center">
            <div className="eyebrow">{done ? t("cardio.complete") : t("cardio.ended")}</div>
            <div className="num mt-3 font-display text-7xl font-bold">
              {Math.round(zoneMinutesSoFar().reduce((a, b) => a + b, 0))}
            </div>
            <div className="text-muted">{t("cardio.minutesWord")}</div>
            {cardioKcal(zoneMinutesSoFar(), profile) !== null && (
              <div className="mt-2 text-sm text-muted">
                {t("cardio.kcalEst", { kcal: cardioKcal(zoneMinutesSoFar(), profile)! })}
              </div>
            )}
            <div className="mx-auto mt-8 grid max-w-sm grid-cols-5 gap-1.5">
              {zoneMinutesSoFar().map((m, i) => (
                <div key={i} className="rounded-2xl border bg-surface p-2">
                  <div className="num font-display text-lg font-semibold">{Math.round(m)}</div>
                  <div className="text-[10px] font-semibold" style={{ color: ZONES[i].color }}>
                    {t("cardio.zShort", { n: i + 1 })}
                  </div>
                </div>
              ))}
            </div>
            <div className="mx-auto mt-8 grid max-w-sm gap-2">
              <button onClick={save} disabled={elapsed < 30} className="btn-accent h-12 text-sm">
                <Check size={16} strokeWidth={3} /> {t("cardio.saveSession")}
              </button>
              <button onClick={onClose} className="btn-ghost h-11 text-sm">
                {t("session.discard")}
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="text-center">
              <div className="inline-flex items-center gap-2 rounded-full px-3 py-1 text-sm font-semibold" style={{ background: `color-mix(in srgb, ${zone.color} 18%, transparent)`, color: zone.color }}>
                {t("cardio.zShort", { n: zone.z })} · {zone.name}
              </div>
              <div className="mt-4 text-lg font-medium">{phase.label}</div>
              <div className="num mt-1 font-display text-[88px] font-bold leading-none tracking-tight sm:text-[120px]">
                {formatClock(startedAt ? phaseLeft : phase.seconds)}
              </div>
              <div className="mt-3 text-muted">
                {range ? (
                  <>
                    {t("cardio.target")} <span className="num font-semibold text-fg">{range[0]}–{range[1]}</span> {t("cardio.bpm")} · {t("cardio.rpe")} {zone.rpe}
                  </>
                ) : (
                  <>
                    {t("cardio.rpe")} {zone.rpe} · {zone.talk}
                  </>
                )}
              </div>
            </div>

            {setting && (
              <div className="mx-auto mt-8 flex max-w-md justify-center gap-2">
                {setting.values.map((v) => (
                  <div key={v.label} className="min-w-0 flex-1 rounded-2xl border bg-surface/70 px-2 py-3 text-center backdrop-blur">
                    <div className="text-[11px] text-muted">{v.label}</div>
                    <div className="num whitespace-nowrap font-display text-xl font-bold tracking-tight sm:text-2xl">{v.value}</div>
                  </div>
                ))}
              </div>
            )}

            <div className="mt-10">{timeline}</div>
            <div className="mt-4 flex justify-between text-sm text-muted">
              <span className="truncate pe-3">
                {next
                  ? `${t("cardio.next")}: ${next.label} · ${t("cardio.zShort", { n: next.zone })}${nextSetting ? ` · ${nextSetting.values.map((v) => v.value).join(" · ")}` : ""}`
                  : t("cardio.lastBlock")}
              </span>
              <span className="num shrink-0">{t("cardio.minLeft", { n: Math.round(((total - elapsed) / 60) * 10) / 10 })}</span>
            </div>
            {!startedAt && <p className="mx-auto mt-8 max-w-md text-center text-sm text-muted">{session.how}</p>}
          </>
        )}
      </div>

      {!ended && (
        <footer className="relative flex items-center justify-center gap-4 pb-[max(2.5rem,env(safe-area-inset-bottom))] pt-4">
          <div className="w-14" />
          <button
            onClick={togglePause}
            className="flex h-20 w-20 items-center justify-center rounded-full bg-ink text-on-ink shadow-lift transition active:scale-95"
            aria-label={!startedAt ? t("common.start") : pausedAt ? t("train.resume") : t("cardio.pause")}
          >
            {!startedAt || pausedAt ? <Play size={28} className="ms-1 fill-current flip-rtl" /> : <Pause size={28} className="fill-current" />}
          </button>
          <button onClick={skip} disabled={!startedAt} className="icon-btn h-14 w-14 disabled:opacity-30" aria-label={t("cardio.skipBlock")}>
            <SkipForward size={20} className="flip-rtl" />
          </button>
        </footer>
      )}
    </motion.div>
  );
}
