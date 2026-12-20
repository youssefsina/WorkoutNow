"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Globe } from "lucide-react";
import { LANGUAGES } from "@/i18n";
import { useI18n } from "@/i18n/I18nProvider";

/** Compact language menu: flag + name, one tap to switch. `inline` renders the options as a list (for the Me page). */
export default function LanguageSwitcher({ inline = false }: { inline?: boolean }) {
  const { locale, setLocale, t } = useI18n();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const current = LANGUAGES.find((l) => l.code === locale)!;

  useEffect(() => {
    if (!open) return;
    const close = (e: Event) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  const options = (
    <ul role="listbox" aria-label={t("nav.language")} className={inline ? "space-y-1" : "p-1.5"}>
      {LANGUAGES.map((l) => {
        const on = l.code === locale;
        return (
          <li key={l.code} role="option" aria-selected={on}>
            <button
              lang={l.code}
              onClick={() => {
                setLocale(l.code);
                setOpen(false);
              }}
              className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-start text-sm font-medium transition ${
                on ? "bg-accent/15 text-fg" : "text-muted hover:bg-fg/[0.06] hover:text-fg"
              }`}
            >
              <span className="text-lg leading-none" aria-hidden>
                {l.flag}
              </span>
              <span className="flex-1">{l.name}</span>
              {on && <Check size={16} className="text-accent-strong" />}
            </button>
          </li>
        );
      })}
    </ul>
  );

  if (inline) return options;

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-label={t("nav.language")}
        aria-haspopup="listbox"
        aria-expanded={open}
        className="icon-btn h-9 gap-1 bg-transparent px-2 text-muted hover:bg-fg/[0.06] hover:text-fg"
      >
        <Globe size={17} className="sm:hidden" />
        <span className="hidden text-base leading-none sm:inline" aria-hidden>
          {current.flag}
        </span>
        <span className="hidden text-[13px] font-medium sm:inline">{current.code.toUpperCase()}</span>
        <ChevronDown size={13} className={`transition ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div className="absolute end-0 top-11 z-50 w-48 overflow-hidden rounded-2xl border bg-surface shadow-lift">{options}</div>
      )}
    </div>
  );
}
