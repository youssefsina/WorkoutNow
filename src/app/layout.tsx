import type { Metadata, Viewport } from "next";
import "@fontsource-variable/inter";
import "@fontsource-variable/inter-tight";
import "@fontsource/ibm-plex-sans-arabic/400.css";
import "@fontsource/ibm-plex-sans-arabic/500.css";
import "@fontsource/ibm-plex-sans-arabic/600.css";
import "@fontsource/ibm-plex-sans-arabic/700.css";
import "@fontsource-variable/noto-kufi-arabic";
import "./globals.css";
import { cookies, headers } from "next/headers";
import { I18nProvider } from "@/i18n/I18nProvider";
import { LOCALE_COOKIE, dirOf, pickLocale, translator } from "@/i18n";
import Providers from "@/components/Providers";
import Chrome from "@/components/Chrome";


function currentLocale() {
  return pickLocale(cookies().get(LOCALE_COOKIE)?.value, headers().get("accept-language"));
}

export function generateMetadata(): Metadata {
  const t = translator(currentLocale());
  return {
    title: t("meta.title"),
    description: t("meta.description"),
    icons: { icon: "/pwa/192" },
    applicationName: "WorkoutNow",
    appleWebApp: { capable: true, title: "WorkoutNow", statusBarStyle: "black-translucent" },
    formatDetection: { telephone: false },
  };
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#0a0a0b" },
    { media: "(prefers-color-scheme: light)", color: "#f4f4f1" },
  ],
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

// Set the theme before first paint to avoid a flash. Dark is the default.
const themeScript = `try{var t=localStorage.getItem('wn-theme');document.documentElement.classList.toggle('dark',t!=='light')}catch(e){document.documentElement.classList.add('dark')}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = currentLocale();
  return (
    <html lang={locale} dir={dirOf(locale)} className="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <I18nProvider initial={locale}>
          <Providers>
            <Chrome>{children}</Chrome>
          </Providers>
        </I18nProvider>
      </body>
    </html>
  );
}
