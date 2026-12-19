"use client";

import { Check, Gauge, Info, Play, TrendingUp } from "lucide-react";
import { ZONES, groupPhases, totalSeconds, zoneRange, estimateHrMax, type CardioSession } from "@/lib/cardio";
import { FITNESS, MACHINES, adjustTip, machineSetting, vo2maxOf, type Machine, type MachineProfile } from "@/lib/machines";
import { useLog } from "@/store/log";

const fmtMin = (s: number) => {
  const m = s / 60;
  return Number.isInteger(m) ? `${m}` : m < 1 ? `${s} s` : `${Math.round(m * 10) / 10}`;
};

function blockTime(seconds: number) {
  return seconds < 60 ? `${seconds} s` : `${Math.round((seconds / 60) * 10) / 10} min`;
}

export function useMachineProfile(): { profile: MachineProfile; machine: Machine; estimated: boolean } {
  const s = useLog((st) => st.settings);
  const hrMax = s.maxHr && s.maxHr > 100 ? s.maxHr : estimateHrMax(s.age && s.age >= 10 && s.age <= 100 ? s.age : 30);
  return {
    profile: { hrMax, restingHr: s.restingHr, fitness: s.fitness, vo2max: s.vo2max, weightKg: s.weightKg },
    machine: s.machine ?? "walk",
    estimated: !s.age && !s.maxHr,
  };
}

export default function CardioDetail({
  session,
  minutes,
  onMinutes,
  onStart,
}: {
  session: CardioSession;
  minutes?: number;
  onMinutes: (m: number) => void;
  onStart: () => void;
}) {
  const settings = useLog((s) => s.settings);
  const update = useLog((s) => s.updateSettings);
  const { profile, machine, estimated } = useMachineProfile();
  const phases = session.build(minutes);
  const blocks = groupPhases(phases);
  const total = totalSeconds(phases);
  const hasHr = Boolean(settings.age || settings.maxHr);

  const main =
    [...blocks]
      .filter((b) => !/warm|cool/i.test(b.label))
      .sort((a, b) => b.seconds * b.count - a.seconds * a.count)[0] ?? blocks[0];
  const mainZone = ZONES[main.zone - 1];
  const mainSetting = machineSetting(machine, main.zone, profile, { allOut: main.allOut });
  const longSteady = blocks.some((b) => b.count === 1 && b.seconds >= 20 * 60 && b.zone <= 3);
  const validVo2 = Boolean(settings.vo2max && settings.vo2max >= 15 && settings.vo2max <= 90);
  const usesFitness = machine === "walk" || machine === "run" || machine === "bike";

  return (
    <div className="pb-2">
      <p className="text-sm text-muted">{session.summary}</p>

      {/* Timeline */}
      <div className="mt-5 flex h-12 items-end gap-[2px]">
        {phases.map((p, i) => (
          <div
            key={i}
            className="rounded-[4px]"
            style={{ flexGrow: p.seconds, minWidth: 2, height: `${28 + p.zone * 14}%`, background: ZONES[p.zone - 1].color }}
          />
        ))}
      </div>
      <div className="num mt-2 flex justify-between text-[11px] text-faint">
        <span>0</span>
        <span>{Math.round(total / 60)} min</span>
      </div>

      {session.adjustable && (
        <div className="mt-4 flex flex-wrap gap-1.5">
          {session.adjustable.options.map((m) => (
            <button
              key={m}
              onClick={() => onMinutes(m)}
              className={`chip num ${minutes === m ? "border-transparent bg-ink text-on-ink hover:text-on-ink" : ""}`}
            >
              {m} min
            </button>
          ))}
        </div>
      )}

      {/* Machine */}
      <div className="mt-6">
        <div className="eyebrow mb-2">Machine</div>
        <div className="no-scrollbar -mx-5 flex gap-1.5 overflow-x-auto px-5 sm:mx-0 sm:px-0">
          {MACHINES.map((m) => (
            <button
              key={m.key}
              onClick={() => update({ machine: m.key })}
              className={`chip shrink-0 py-2 text-[13px] ${machine === m.key ? "border-transparent bg-ink text-on-ink hover:text-on-ink" : ""}`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {usesFitness && (
        <div className="mt-4">
          <div className="eyebrow mb-2">Your fitness</div>
          <div className="grid grid-cols-3 gap-1.5">
            {FITNESS.map((f) => {
              const on = !validVo2 && (settings.fitness ?? "active") === f.key;
              return (
                <button
                  key={f.key}
                  onClick={() => update({ fitness: f.key, vo2max: undefined })}
                  className={`rounded-2xl border px-3 py-2.5 text-left transition ${on ? "border-transparent bg-ink text-on-ink" : "bg-sunken hover:bg-raised"}`}
                >
                  <div className="text-[13px] font-medium">{f.label}</div>
                  <div className={`text-[11px] ${on ? "opacity-60" : "text-muted"}`}>{f.hint}</div>
                </button>
              );
            })}
          </div>
          <div className="mt-2 grid grid-cols-2 gap-1.5">
            <MiniField
              label="VO₂max from your watch"
              value={settings.vo2max}
              onChange={(v) => update({ vo2max: v })}
              placeholder={`≈ ${vo2maxOf(profile)}`}
              max={2}
            />
            {machine === "bike" && (
              <MiniField
                label="Body weight (kg)"
                value={settings.weightKg}
                onChange={(v) => update({ weightKg: v })}
                placeholder="for watts"
                max={3}
              />
            )}
          </div>
        </div>
      )}

      {/* Recommended */}
      {mainSetting && (
        <div className="relative mt-6 overflow-hidden rounded-3xl border bg-sunken p-5">
          <div
            className="pointer-events-none absolute inset-0"
            style={{ background: `radial-gradient(70% 90% at 100% 0%, color-mix(in srgb, ${mainZone.color} 16%, transparent), transparent 70%)` }}
          />
          <div className="relative">
            <div className="eyebrow flex items-center gap-1.5">
              <Gauge size={13} /> Recommended starting settings · {main.label}
            </div>
            <div className="mt-3 flex flex-wrap gap-x-8 gap-y-3">
              {mainSetting.values.map((v) => (
                <div key={v.label}>
                  <div className="text-xs text-muted">{v.label}</div>
                  <div className="num font-display text-3xl font-bold tracking-tight">{v.value}</div>
                </div>
              ))}
              {hasHr && (
                <div>
                  <div className="text-xs text-muted">Heart rate</div>
                  <div className="num font-display text-3xl font-bold tracking-tight" style={{ color: mainZone.color }}>
                    {zoneRange(mainZone, profile.hrMax, profile.restingHr).join("–")}
                  </div>
                </div>
              )}
            </div>
            {mainSetting.note && <div className="mt-2 text-xs text-muted">{mainSetting.note}</div>}
          </div>
        </div>
      )}

      {/* Block table */}
      <div className="mt-6">
        <div className="eyebrow mb-2">Block by block</div>
        <div className="overflow-hidden rounded-3xl border">
          {blocks.map((b, i) => {
            const z = ZONES[b.zone - 1];
            const st = machineSetting(machine, b.zone, profile, { allOut: b.allOut });
            const range = hasHr ? zoneRange(z, profile.hrMax, profile.restingHr) : null;
            return (
              <div key={i} className={`grid grid-cols-[4.5rem_1fr] gap-3 p-3.5 sm:grid-cols-[5.5rem_1fr_auto] sm:items-center sm:px-4 ${i ? "border-t" : ""}`}>
                <div className="num text-xs text-muted">
                  {fmtMin(b.start)}–{fmtMin(b.end)}
                  {b.end >= 60 ? " min" : ""}
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-medium">
                      {b.count > 1 ? `${b.label} · ${b.count} × ${blockTime(b.seconds)}` : `${b.label} · ${blockTime(b.seconds)}`}
                    </span>
                    <span
                      className="rounded-full px-2 py-0.5 text-[11px] font-semibold"
                      style={{ background: `color-mix(in srgb, ${z.color} 16%, transparent)`, color: z.color }}
                    >
                      {b.allOut ? "All-out" : `Z${z.z}`}
                      {range && !b.allOut ? ` · ${range[0]}–${range[1]}` : ""}
                    </span>
                  </div>
                </div>
                <div className="col-span-2 flex flex-wrap gap-x-4 gap-y-1 pl-[5.25rem] text-sm sm:col-span-1 sm:pl-0 sm:text-right">
                  {st ? (
                    st.values.map((v) => (
                      <span key={v.label} className="num">
                        <span className="text-faint">{v.label} </span>
                        <span className="font-semibold">{v.value}</span>
                      </span>
                    ))
                  ) : (
                    <span className="text-muted">RPE {z.rpe}</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Feel + adjust */}
      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        <div className="rounded-3xl border p-4">
          <div className="eyebrow mb-2.5">To stay in Zone {mainZone.z}</div>
          <ul className="space-y-2 text-sm">
            {mainZone.cues.map((c) => (
              <li key={c} className="flex gap-2">
                <Check size={15} className="mt-0.5 shrink-0" style={{ color: mainZone.color }} />
                {c}
              </li>
            ))}
          </ul>
        </div>
        <div className="rounded-3xl border p-4">
          <div className="eyebrow mb-2.5">If heart rate is off</div>
          <p className="text-sm">{adjustTip(machine)}</p>
          {longSteady && (
            <p className="mt-2 flex gap-1.5 text-xs text-muted">
              <TrendingUp size={13} className="mt-0.5 shrink-0" />
              After about 20 minutes heart rate drifts up at the same pace (cardiovascular drift). Ease off slightly to stay in
              zone.
            </p>
          )}
        </div>
      </div>

      <p className="mt-4 flex items-start gap-1.5 text-xs leading-relaxed text-faint">
        <Info size={13} className="mt-0.5 shrink-0" />
        <span>
          {estimated && "Using age 30 until you add yours. "}
          Speeds, inclines and watts come from the ACSM metabolic equations for an average person at VO₂max ≈{" "}
          {vo2maxOf(profile)}. Machines and people vary by about 10 %, so use them to start and let heart rate decide.
          {session.source ? ` Protocol: ${session.source}.` : ""}
        </span>
      </p>

      <div className="sticky bottom-0 -mx-5 mt-5 bg-gradient-to-t from-surface via-surface to-transparent px-5 pb-1 pt-4 sm:-mx-6 sm:px-6">
        <button onClick={onStart} className="btn-accent h-12 w-full text-[15px]">
          <Play size={16} className="fill-current" /> Start {session.name}
        </button>
      </div>
    </div>
  );
}

function MiniField({
  label,
  value,
  onChange,
  placeholder,
  max,
}: {
  label: string;
  value?: number;
  onChange: (v: number | undefined) => void;
  placeholder: string;
  max: number;
}) {
  return (
    <label className="block rounded-2xl border bg-sunken px-3 py-2">
      <span className="block text-[11px] text-muted">{label}</span>
      <input
        inputMode="numeric"
        value={value ?? ""}
        placeholder={placeholder}
        onChange={(e) => {
          const n = parseInt(e.target.value.replace(/\D/g, "").slice(0, max));
          onChange(Number.isFinite(n) ? n : undefined);
        }}
        className="num w-full bg-transparent text-base font-medium outline-none placeholder:text-faint"
      />
    </label>
  );
}
