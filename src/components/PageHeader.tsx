"use client";

import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { useI18n } from "@/i18n";

/** Plain page header used by reports, alerts and settings. */
export function PageHeader({
  title,
  subtitle,
  back,
  actions,
  dark,
  wide,
}: {
  title: string;
  subtitle?: string;
  back?: string;
  actions?: React.ReactNode;
  dark?: boolean;
  /** Full-width header for map screens. */
  wide?: boolean;
}) {
  const { t } = useI18n();
  return (
    <header
      className={`pt-safe sticky top-0 z-20 border-b ${
        dark ? "border-asphalt-line bg-asphalt text-dash" : "border-line bg-paper/95 backdrop-blur"
      }`}
    >
      <div className={`mx-auto flex min-h-14 w-full flex-wrap items-center gap-x-2 gap-y-1 px-4 py-2 ${wide ? "" : "max-w-3xl"}`}>
        {back && (
          <Link
            href={back}
            aria-label={t("common.back")}
            className={`-ml-2 grid size-10 shrink-0 place-items-center rounded-md ${
              dark ? "hover:bg-asphalt-2" : "hover:bg-concrete"
            }`}
          >
            <ChevronLeft className="size-5" />
          </Link>
        )}
        <div className="min-w-0 flex-1 basis-40">
          <h1 className="truncate text-lead font-semibold">{title}</h1>
          {subtitle && <p className={`truncate text-cap ${dark ? "text-dash-dim" : "text-ink-soft"}`}>{subtitle}</p>}
        </div>
        {actions && <div className="ml-auto flex shrink-0 items-center">{actions}</div>}
      </div>
    </header>
  );
}

export function LoadState({
  loading,
  error,
  onRetry,
  empty,
  emptyText,
  children,
}: {
  loading: boolean;
  error: boolean;
  onRetry: () => void;
  empty?: boolean;
  emptyText?: string;
  children: React.ReactNode;
}) {
  const { t } = useI18n();
  if (loading) {
    return (
      <p role="status" className="px-4 py-16 text-center text-ink-soft">
        {t("common.loading")}
      </p>
    );
  }
  if (error) {
    return (
      <div className="px-4 py-16 text-center">
        <p className="text-ink-soft">{t("common.loadFailed")}</p>
        <button type="button" onClick={onRetry} className="mt-4 rounded-md bg-asphalt px-4 py-2 font-medium text-dash">
          {t("common.retry")}
        </button>
      </div>
    );
  }
  if (empty) {
    return <p className="px-4 py-16 text-center text-ink-soft">{emptyText}</p>;
  }
  return <>{children}</>;
}
