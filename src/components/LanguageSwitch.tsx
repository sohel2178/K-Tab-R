"use client";

import { useI18n, type Lang } from "@/i18n";

const OPTIONS: { value: Lang; label: string }[] = [
  { value: "en", label: "English" },
  { value: "bn", label: "বাংলা" },
];

export function LanguageSwitch({ tone = "light" }: { tone?: "light" | "dark" }) {
  const { lang, setLang, t } = useI18n();
  const dark = tone === "dark";
  return (
    <div
      role="radiogroup"
      aria-label={t("settings.language")}
      className={`inline-flex rounded-md p-0.5 ${dark ? "bg-asphalt-2" : "bg-concrete"}`}
    >
      {OPTIONS.map((o) => {
        const active = lang === o.value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => setLang(o.value)}
            className={`rounded-[5px] px-3 py-1.5 text-cap font-medium transition-colors ${
              active
                ? dark
                  ? "bg-dash text-asphalt"
                  : "bg-paper text-ink shadow-sm"
                : dark
                  ? "text-dash-dim hover:text-dash"
                  : "text-ink-soft hover:text-ink"
            }`}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
