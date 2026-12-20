"use client";

import { useRef, useState } from "react";
import { BACK, BODY_VIEWBOX, FRONT } from "./paths";
import { muscleLabel, regionToMuscle } from "@/lib/muscles";
import { useI18n } from "@/i18n/I18nProvider";

interface Props {
  selected: string[];
  counts?: Record<string, number>;
  hovered: string | null;
  onHover: (muscle: string | null) => void;
  onToggle: (muscle: string) => void;
  className?: string;
}

type Side = "front" | "back";

export default function BodyMap({ selected, counts, hovered, onHover, onToggle, className = "" }: Props) {
  const { t } = useI18n();
  const wrap = useRef<HTMLDivElement>(null);
  const [tip, setTip] = useState<{ x: number; y: number } | null>(null);

  const move = (e: React.PointerEvent) => {
    const r = wrap.current?.getBoundingClientRect();
    if (r) setTip({ x: e.clientX - r.left, y: e.clientY - r.top });
  };

  const figure = (side: Side) => {
    const data = side === "front" ? FRONT : BACK;
    return (
      <div className="relative flex flex-1 flex-col items-center">
        <svg viewBox={BODY_VIEWBOX} className="h-full max-h-[540px] w-full" role="group" aria-label={t(`body.view.${side}`)}>
          {Object.entries(data.regions).map(([region, paths]) => {
            const muscle = regionToMuscle(side, region);
            if (!muscle) return null;
            const isOn = selected.includes(muscle);
            const isHover = hovered === muscle;
            const available = !counts || (counts[muscle] ?? 0) > 0;
            const fill = isOn
              ? "rgb(var(--accent))"
              : isHover && available
                ? "rgb(var(--fg) / 0.42)"
                : available
                  ? "rgb(var(--fg) / 0.13)"
                  : "rgb(var(--fg) / 0.05)";
            return (
              <g
                key={region}
                role="button"
                tabIndex={available ? 0 : -1}
                aria-pressed={isOn}
                aria-label={`${muscleLabel(muscle)}${available ? "" : ` (${t("body.unavailableShort")})`}`}
                onClick={() => available && onToggle(muscle)}
                onKeyDown={(e) => {
                  if ((e.key === "Enter" || e.key === " ") && available) {
                    e.preventDefault();
                    onToggle(muscle);
                  }
                }}
                onPointerEnter={() => onHover(muscle)}
                onPointerLeave={() => onHover(null)}
                onFocus={() => onHover(muscle)}
                onBlur={() => onHover(null)}
                className={`outline-none transition-[fill,filter] duration-300 ${available ? "cursor-pointer" : "cursor-not-allowed"}`}
                style={{
                  fill,
                  filter: isOn ? "drop-shadow(0 0 14px rgb(var(--accent) / 0.45))" : undefined,
                }}
              >
                {paths.map((d, i) => (
                  <path key={i} d={d} />
                ))}
              </g>
            );
          })}
          <g className="pointer-events-none" fill="none" stroke="rgb(var(--fg) / 0.22)" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
            {data.outline.map((d, i) => (
              <path key={i} d={d} />
            ))}
          </g>
        </svg>
        <span className="eyebrow mt-3">{t(`body.${side}`)}</span>
      </div>
    );
  };

  const hoveredCount = hovered && counts ? counts[hovered] ?? 0 : null;

  return (
    <div
      ref={wrap}
      dir="ltr"
      className={`relative flex select-none gap-2 sm:gap-6 ${className}`}
      onPointerMove={move}
      onPointerLeave={() => setTip(null)}
    >
      {figure("front")}
      {figure("back")}

      {hovered && tip && (
        <div
          className="pointer-events-none absolute z-10 hidden -translate-x-1/2 -translate-y-[130%] whitespace-nowrap rounded-full bg-ink px-3 py-1.5 text-xs font-medium text-on-ink shadow-lift sm:block"
          style={{ left: tip.x, top: tip.y }}
        >
          {muscleLabel(hovered)}
          {hoveredCount !== null && <span className="ms-1.5 opacity-60 num">{hoveredCount}</span>}
        </div>
      )}
    </div>
  );
}
