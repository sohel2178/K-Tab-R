import type { MessageKey } from "@/i18n/en";
import { splitSeconds } from "./time";

type T = (key: MessageKey, vars?: Record<string, string | number>) => string;

/** "2 h 14 min", or "3 min 20 s" under an hour. */
export function duration(t: T, seconds: number, withSeconds = false): string {
  const { h, m, s } = splitSeconds(seconds);
  if (h === 0 && (withSeconds || m < 1)) return t("common.ms", { m, s });
  return withSeconds ? t("common.hmsFull", { h, m, s }) : t("common.hms", { h, m });
}
