/**
 * Local days for the Results page. Stats used to count in UTC days, so after
 * 8pm Eastern a visit or lead landed on "tomorrow". The page now sends the
 * viewer's time zone (?tz=America/New_York); every range is local midnight to
 * local midnight. Falls back to the business's own zone.
 */
export function zoneOf(url: URL, fallback = "America/New_York"): string {
  const z = url.searchParams.get("tz") || "";
  if (z && z.length < 64) {
    try { new Intl.DateTimeFormat("en-US", { timeZone: z }); return z; } catch { /* not a zone */ }
  }
  return fallback;
}

/** YYYY-MM-DD of an instant, on the wall calendar in `tz`. */
export function localDate(at: string | number | Date, tz: string): string {
  const d = new Date(at);
  if (Number.isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
}

/** The instant (ISO, UTC) when `date` starts in `tz`. DST-safe. */
export function localMidnight(date: string, tz: string): string {
  const offset = (t: number) => {
    const p: Record<string, string> = {};
    for (const x of new Intl.DateTimeFormat("en-US", {
      timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", second: "2-digit",
    }).formatToParts(new Date(t))) p[x.type] = x.value;
    return Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second) - t;
  };
  const guess = Date.parse(`${date}T00:00:00Z`);
  let t = guess - offset(guess);
  t = guess - offset(t);
  return new Date(t).toISOString();
}

/** The calendar day after `date` (YYYY-MM-DD). */
export const nextDay = (date: string) => new Date(Date.parse(`${date}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10);
/** The calendar day before `date`. */
export const prevDay = (date: string) => new Date(Date.parse(`${date}T00:00:00Z`) - 86_400_000).toISOString().slice(0, 10);

/** The local day of a stored value: date-only values are already a day; timestamps are converted. */
export const dayOf = (v: string, tz: string) => (/^\d{4}-\d{2}-\d{2}$/.test(v) ? v : localDate(v, tz));
