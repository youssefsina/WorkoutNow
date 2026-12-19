"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { CalendarRange, CircleUserRound, Dumbbell, HeartPulse, Moon, Sun, LineChart, Github } from "lucide-react";
import Logo from "./Logo";
import { useAuth } from "@/store/auth";
import { cloudEnabled } from "@/lib/supabase";

const NAV = [
  { href: "/", label: "Train", icon: Dumbbell },
  { href: "/cardio", label: "Cardio", icon: HeartPulse },
  { href: "/splits", label: "Splits", icon: CalendarRange },
  { href: "/log", label: "Log", icon: LineChart },
  { href: "/me", label: "Me", icon: CircleUserRound },
];

function ThemeToggle() {
  const [dark, setDark] = useState(true);
  useEffect(() => setDark(document.documentElement.classList.contains("dark")), []);
  const flip = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem("wn-theme", next ? "dark" : "light");
    } catch {}
  };
  return (
    <button onClick={flip} className="icon-btn h-9 w-9 bg-transparent text-muted hover:bg-fg/[0.06] hover:text-fg" aria-label="Toggle theme">
      {dark ? <Sun size={17} /> : <Moon size={17} />}
    </button>
  );
}

function AccountButton() {
  const user = useAuth((s) => s.user);
  if (!cloudEnabled) return null;
  if (user) {
    const initial = (user.email ?? "?").charAt(0).toUpperCase();
    return (
      <Link
        href="/me"
        className="hidden h-9 w-9 items-center md:flex justify-center rounded-full bg-accent font-display text-sm font-semibold text-on-accent"
        aria-label="Account"
      >
        {initial}
      </Link>
    );
  }
  return (
    <Link href="/me#account" className="btn-ghost h-8 px-3.5 text-[13px] sm:h-9 sm:px-4">
      Sign in
    </Link>
  );
}

/**
 * App shell.
 * - Phones: a full-screen app with a floating tab bar.
 * - Larger screens: the same page, full width, with content centred in each page's column.
 */
export default function Chrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const focus = pathname.startsWith("/session");
  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  return (
    <div className="relative min-h-dvh bg-bg">
      <div aria-hidden className="screen-glow pointer-events-none absolute inset-x-0 top-0 h-[520px]" />

      <div className="relative">
        {!focus && (
          <header className="sticky top-0 z-40 pt-[env(safe-area-inset-top)]">
            <div className="absolute inset-0 border-b bg-bg/80 backdrop-blur-2xl backdrop-saturate-150" />
            <div className="relative mx-auto flex h-14 max-w-6xl items-center gap-4 px-4 sm:h-16 sm:px-6">
              <Link href="/" aria-label="WorkoutNow home" className="shrink-0">
                <Logo />
              </Link>
              <nav className="absolute left-1/2 hidden -translate-x-1/2 items-center rounded-full border bg-surface/60 p-1 backdrop-blur-xl md:flex">
                {NAV.map((n) => {
                  const active = isActive(n.href);
                  return (
                    <Link
                      key={n.href}
                      href={n.href}
                      className={`relative rounded-full px-4 py-1.5 text-sm font-medium transition ${active ? "text-on-ink" : "text-muted hover:text-fg"}`}
                    >
                      {active && (
                        <motion.span
                          layoutId="nav-pill"
                          className="absolute inset-0 rounded-full bg-ink"
                          transition={{ type: "spring", stiffness: 500, damping: 38 }}
                        />
                      )}
                      <span className="relative">{n.label}</span>
                    </Link>
                  );
                })}
              </nav>
              <div className="ml-auto flex items-center gap-1">
                <a
                  href="https://github.com/youssefsina/WorkoutNow"
                  target="_blank"
                  rel="noreferrer"
                  className="icon-btn hidden h-9 w-9 bg-transparent text-muted hover:bg-fg/[0.06] hover:text-fg sm:inline-flex"
                  aria-label="Source code on GitHub"
                >
                  <Github size={17} />
                </a>
                <ThemeToggle />
                <AccountButton />
              </div>
            </div>
          </header>
        )}

        <main className={focus ? "relative" : "relative pb-[calc(7rem+env(safe-area-inset-bottom))] md:pb-16"}>{children}</main>
      </div>

      {!focus && (
        <nav className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 md:hidden">
          <div className="mx-auto grid max-w-md grid-cols-5 rounded-[28px] border bg-surface/75 p-1.5 shadow-lift backdrop-blur-2xl">
            {NAV.map((n) => {
              const active = isActive(n.href);
              const Icon = n.icon;
              return (
                <Link
                  key={n.href}
                  href={n.href}
                  className={`relative flex flex-col items-center gap-0.5 rounded-[22px] py-2 text-[10.5px] font-medium transition active:scale-95 ${
                    active ? "text-fg" : "text-faint"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="tab-pill"
                      className="absolute inset-0 rounded-[22px] bg-fg/[0.08]"
                      transition={{ type: "spring", stiffness: 500, damping: 38 }}
                    />
                  )}
                  <Icon size={21} strokeWidth={active ? 2.2 : 1.8} className={`relative ${active ? "text-accent-strong" : ""}`} />
                  <span className="relative">{n.label}</span>
                </Link>
              );
            })}
          </div>
        </nav>
      )}
    </div>
  );
}
