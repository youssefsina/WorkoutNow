"use client";

import { Check } from "lucide-react";
import EquipmentIcon from "../EquipmentIcon";
import { EQUIPMENT, EQUIPMENT_PRESETS, imageUrl } from "@/lib/muscles";
import { useTrain } from "@/store/train";
import { useI18n } from "@/i18n/I18nProvider";

export default function EquipmentStep({ counts }: { counts: Record<string, number> }) {
  const { t, num } = useI18n();
  const equipment = useTrain((s) => s.equipment);
  const toggle = useTrain((s) => s.toggleEquipment);
  const setEquipment = useTrain((s) => s.setEquipment);
  const same = (a: string[], b: string[]) => a.length === b.length && a.every((x) => b.includes(x));

  return (
    <div>
      <div className="no-scrollbar -mx-4 mb-5 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        {EQUIPMENT_PRESETS.map((p) => {
          const on = same(equipment, p.items);
          return (
            <button
              key={p.id}
              onClick={() => setEquipment(on ? [] : p.items)}
              className={`chip shrink-0 py-2 text-[13px] ${on ? "border-transparent bg-ink text-on-ink hover:text-on-ink" : "bg-surface/60 backdrop-blur"}`}
            >
              {p.label}
            </button>
          );
        })}
        {equipment.length > 0 && (
          <button onClick={() => setEquipment([])} className="chip shrink-0 border-transparent py-2 text-[13px]">
            {t("common.clear")}
          </button>
        )}
      </div>

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3 lg:grid-cols-5">
        {EQUIPMENT.map((e) => {
          const on = equipment.includes(e.key);
          const n = counts[e.key];
          return (
            <button
              key={e.key}
              onClick={() => toggle(e.key)}
              aria-pressed={on}
              className={`group relative aspect-[4/5] overflow-hidden rounded-[26px] text-start transition-all duration-300 ease-out active:scale-[0.97] ${
                on ? "shadow-glow ring-2 ring-accent" : "ring-1 ring-fg/[0.07] hover:-translate-y-0.5"
              }`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={imageUrl(e.photo, 0)}
                alt=""
                loading="lazy"
                className={`absolute inset-0 h-full w-full object-cover transition duration-500 ${
                  on ? "scale-105" : "photo scale-100 opacity-70 group-hover:opacity-90"
                }`}
              />
              <div
                className={`absolute inset-0 transition duration-300 ${
                  on
                    ? "bg-gradient-to-t from-black/90 via-black/30 to-black/10"
                    : "bg-gradient-to-t from-black/90 via-black/50 to-black/30"
                }`}
              />

              <div className="relative flex h-full flex-col justify-between p-3.5 text-white sm:p-4">
                <div className="flex items-start justify-between">
                  <span
                    className={`flex h-10 w-10 items-center justify-center rounded-2xl backdrop-blur-md transition ${
                      on ? "bg-accent text-on-accent" : "bg-white/15"
                    }`}
                  >
                    <EquipmentIcon kind={e.key} className="h-6 w-6" />
                  </span>
                  <span
                    className={`flex h-6 w-6 items-center justify-center rounded-full transition ${
                      on ? "scale-100 bg-accent text-on-accent" : "scale-75 border border-white/40 text-transparent"
                    }`}
                  >
                    <Check size={14} strokeWidth={3} />
                  </span>
                </div>
                <div>
                  <div className="font-display text-[17px] font-semibold leading-tight tracking-tight sm:text-lg">{e.label}</div>
                  <div className="mt-0.5 text-xs text-white/60">
                    {n !== undefined ? <span className="num">{t("common.exercises", { count: n })}</span> : e.hint}
                  </div>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
