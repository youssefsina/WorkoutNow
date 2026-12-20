// Languages, text direction and formatting locales.

export const LOCALES = ["en", "fr", "ar"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "en";
export const LOCALE_COOKIE = "wn-lang";

export const LANGUAGES: { code: Locale; name: string; english: string; flag: string }[] = [
  { code: "en", name: "English", english: "English", flag: "🇬🇧" },
  { code: "fr", name: "Français", english: "French", flag: "🇫🇷" },
  { code: "ar", name: "العربية", english: "Arabic", flag: "🇸🇦" },
];

export const isLocale = (v: unknown): v is Locale => typeof v === "string" && (LOCALES as readonly string[]).includes(v);
export const dirOf = (l: Locale): "rtl" | "ltr" => (l === "ar" ? "rtl" : "ltr");

/** BCP 47 tags for Intl. Arabic keeps Western digits (0-9), which read best next to units like kg and km/h. */
export const INTL: Record<Locale, string> = { en: "en-GB", fr: "fr-FR", ar: "ar-u-nu-latn" };

/** Cookie first, then the browser's Accept-Language header. */
export function pickLocale(cookie?: string | null, acceptLanguage?: string | null): Locale {
  if (isLocale(cookie)) return cookie;
  for (const part of (acceptLanguage ?? "").split(",")) {
    const code = part.trim().slice(0, 2).toLowerCase();
    if (isLocale(code)) return code;
  }
  return DEFAULT_LOCALE;
}
