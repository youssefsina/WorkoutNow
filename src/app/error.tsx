"use client";

import { useEffect } from "react";
import { useI18n } from "@/i18n/I18nProvider";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const { t } = useI18n();
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex min-h-[70vh] items-center justify-center p-6">
      <div className="text-center">
        <h2 className="font-display text-3xl font-bold">{t("errors.title")}</h2>
        <p className="mt-2 text-muted">{t("errors.body")}</p>
        <button onClick={() => reset()} className="btn-primary mt-6 h-11 px-6 text-sm">
          {t("common.tryAgain")}
        </button>
      </div>
    </div>
  );
}
