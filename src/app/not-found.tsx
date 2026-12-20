import Link from "next/link";
import { cookies, headers } from "next/headers";
import { LOCALE_COOKIE, pickLocale, translator } from "@/i18n";

export default function NotFound() {
  const t = translator(pickLocale(cookies().get(LOCALE_COOKIE)?.value, headers().get("accept-language")));
  return (
    <div className="flex min-h-[70vh] items-center justify-center p-6 text-center">
      <div>
        <div className="num font-display text-7xl font-bold">404</div>
        <p className="mt-2 text-muted">{t("errors.notFound")}</p>
        <Link href="/" className="btn-primary mt-6 h-11 px-6 text-sm">
          {t("session.build")}
        </Link>
      </div>
    </div>
  );
}
