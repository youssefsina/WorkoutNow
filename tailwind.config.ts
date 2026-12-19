import type { Config } from "tailwindcss";

const v = (name: string) => `rgb(var(--${name}) / <alpha-value>)`;

const config: Config = {
  darkMode: "class",
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        bg: v("bg"),
        surface: v("surface"),
        raised: v("raised"),
        sunken: v("sunken"),
        line: v("line"),
        fg: v("fg"),
        muted: v("muted"),
        faint: v("faint"),
        ink: v("ink"),
        "on-ink": v("on-ink"),
        accent: v("accent"),
        "on-accent": v("on-accent"),
        "accent-strong": v("accent-strong"),
        glow: v("glow"),
        "glow-2": v("glow-2"),
        ember: v("ember"),
        z1: v("z1"),
        z2: v("z2"),
        z3: v("z3"),
        z4: v("z4"),
        z5: v("z5"),
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        display: ["var(--font-display)", "var(--font-sans)", "system-ui", "sans-serif"],
      },
      borderRadius: {
        "4xl": "2rem",
      },
      boxShadow: {
        card: "0 1px 0 0 rgb(255 255 255 / 0.04) inset, 0 1px 2px rgb(0 0 0 / 0.2)",
        lift: "0 20px 40px -20px rgb(0 0 0 / 0.5)",
        glow: "0 0 0 1px rgb(var(--accent) / 0.4), 0 8px 30px -8px rgb(var(--accent) / 0.45)",
      },
      transitionTimingFunction: {
        out: "cubic-bezier(0.22, 1, 0.36, 1)",
      },
    },
  },
  plugins: [],
};

export default config;
