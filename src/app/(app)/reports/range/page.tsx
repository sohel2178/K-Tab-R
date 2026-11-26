"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { formatInTimeZone, fromZonedTime } from "date-fns-tz";
import { PageHeader } from "@/components/PageHeader";
import { useI18n } from "@/i18n";
import { TZ } from "@/lib/time";

const LOCAL = "yyyy-MM-dd'T'HH:mm";

export default function RangePage() {
  const { t } = useI18n();
  const router = useRouter();
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [error, setError] = useState<string | null>(null);

  // Defaults depend on the clock, so set them after mount (keeps SSR and hydration identical).
  useEffect(() => {
    const now = Date.now();
    setFrom(formatInTimeZone(new Date(now - 6 * 3600_000), TZ, LOCAL));
    setTo(formatInTimeZone(new Date(now), TZ, LOCAL));
  }, []);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!from || !to) return;
    // Inputs are Dhaka wall time; the end includes its whole minute, as on Android.
    const start = fromZonedTime(`${from}:00`, TZ);
    const end = fromZonedTime(`${to}:59`, TZ);
    if (!(end > start)) {
      setError(t("range.endBeforeStart"));
      return;
    }
    const q = new URLSearchParams({ mode: "range", from: start.toISOString(), to: end.toISOString() });
    router.push(`/playback?${q}`);
  }

  return (
    <>
      <PageHeader back="/reports" title={t("range.title")} />
      <main className="mx-auto w-full max-w-3xl px-4 py-6">
        <form onSubmit={submit} className="max-w-sm space-y-5 rounded-lg border border-line bg-paper p-5">
          <div>
            <label htmlFor="from" className="mb-1.5 block text-cap text-ink-soft">
              {t("range.from")}
            </label>
            <input
              id="from"
              type="datetime-local"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
              className="h-11 w-full rounded-md border border-line px-3"
              required
            />
          </div>
          <div>
            <label htmlFor="to" className="mb-1.5 block text-cap text-ink-soft">
              {t("range.to")}
            </label>
            <input
              id="to"
              type="datetime-local"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              className="h-11 w-full rounded-md border border-line px-3"
              required
            />
          </div>
          {error && (
            <p role="alert" className="text-lamp-red">
              {error}
            </p>
          )}
          <button type="submit" className="h-11 w-full rounded-md bg-asphalt font-semibold text-dash">
            {t("range.submit")}
          </button>
        </form>
      </main>
    </>
  );
}
