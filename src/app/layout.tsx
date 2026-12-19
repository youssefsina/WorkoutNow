import type { Metadata, Viewport } from "next";
import "@fontsource-variable/inter";
import "@fontsource-variable/inter-tight";
import "./globals.css";
import Providers from "@/components/Providers";
import Chrome from "@/components/Chrome";


export const metadata: Metadata = {
  title: "WorkoutNow — Build today's workout in three steps",
  description:
    "Free and open source. Pick your equipment, tap the muscles you want to train, and get a science-based workout. Cardio zones and training splits included. No account needed.",
  icons: { icon: "/pwa/192" },
  applicationName: "WorkoutNow",
  appleWebApp: { capable: true, title: "WorkoutNow", statusBarStyle: "black-translucent" },
  formatDetection: { telephone: false },
};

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
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <Providers>
          <Chrome>{children}</Chrome>
        </Providers>
      </body>
    </html>
  );
}
