// Calendar's own formats, added to the shared ones (f.number(), f.relative()…): times in the
// chosen 12h/24h format, weekdays, and the toolbar's range title.

import type { Formats as SharedFormats, Lang } from "@paulbayfield/ui";
import { addDays } from "./dates";

export function calendarFormats(lang: Lang, shared: SharedFormats, settings: { timeFormat: "auto" | "24h" | "12h" }) {
  const locale = shared.locale;
  const hour12 =
    settings.timeFormat === "auto"
      ? (new Intl.DateTimeFormat(locale, { hour: "numeric" }).resolvedOptions().hour12 ?? false)
      : settings.timeFormat === "12h";
  const time = new Intl.DateTimeFormat(locale, { hour: hour12 ? "numeric" : "2-digit", minute: "2-digit", hour12 });
  const hour = hour12 ? new Intl.DateTimeFormat(locale, { hour: "numeric", hour12 }) : time;
  const weekday = new Intl.DateTimeFormat(locale, { weekday: "short" });
  const monthShort = new Intl.DateTimeFormat(locale, { month: "short" });
  const monthYear = new Intl.DateTimeFormat(locale, { month: "long", year: "numeric" });
  const monthShortYear = new Intl.DateTimeFormat(locale, { month: "short", year: "numeric" });
  const fullDate = new Intl.DateTimeFormat(locale, { weekday: "long", day: "numeric", month: "long" });
  const shortDate = new Intl.DateTimeFormat(locale, { weekday: "short", day: "numeric", month: "short" });
  void lang;

  return {
    hour12,
    /** In the chosen 12h/24h format (the shared pages call it too, so it takes the same values). */
    time: (d: string | Date | number) => time.format(new Date(d)),
    hourLabel: (h: number) => hour.format(new Date(2000, 0, 1, h)),
    weekday: (d: Date) => weekday.format(d),
    /** Two-letter weekday for the mini calendar ("lu", "Mo"). */
    weekdayMini: (d: Date) => weekday.format(d).replace(".", "").slice(0, 2),
    monthYear: (d: Date) => monthYear.format(d),
    fullDate: (d: Date) => fullDate.format(d),
    shortDate: (d: Date) => shortDate.format(d),
    rangeTitle(start: Date, end: Date, short = false): string {
      const last = addDays(end, -1);
      if (start.getMonth() === last.getMonth()) return (short ? monthShortYear : monthYear).format(start);
      const year = start.getFullYear() === last.getFullYear() ? "" : ` ${start.getFullYear()}`;
      return `${monthShort.format(start)}${year} – ${monthShort.format(last)} ${last.getFullYear()}`;
    },
  };
}
