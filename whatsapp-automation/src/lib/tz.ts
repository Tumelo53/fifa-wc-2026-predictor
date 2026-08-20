/**
 * Timezone helpers built on Intl, so tenants in different regions get slot times
 * in their own local wall clock without pulling in a date library.
 *
 * "Wall time" here means minutes past local midnight (09:30 -> 570).
 */

export interface ZonedParts {
  year: number;
  month: number; // 1-12
  day: number; // 1-31
  dayOfWeek: number; // 0 = Sunday .. 6 = Saturday
  minutesOfDay: number;
}

const partsFormatter = new Map<string, Intl.DateTimeFormat>();

function formatterFor(timeZone: string): Intl.DateTimeFormat {
  let fmt = partsFormatter.get(timeZone);
  if (!fmt) {
    fmt = new Intl.DateTimeFormat("en-US", {
      timeZone,
      hourCycle: "h23",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      weekday: "short",
    });
    partsFormatter.set(timeZone, fmt);
  }
  return fmt;
}

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/** Break an instant into local calendar parts for the given zone. */
export function utcToZonedParts(date: Date, timeZone: string): ZonedParts {
  const parts = formatterFor(timeZone).formatToParts(date);
  const get = (type: Intl.DateTimeFormatPartTypes): string =>
    parts.find((p) => p.type === type)?.value ?? "0";

  const hour = Number(get("hour"));
  const minute = Number(get("minute"));
  const weekdayIndex = WEEKDAYS.indexOf(get("weekday"));

  return {
    year: Number(get("year")),
    month: Number(get("month")),
    day: Number(get("day")),
    dayOfWeek: weekdayIndex === -1 ? date.getUTCDay() : weekdayIndex,
    minutesOfDay: hour * 60 + minute,
  };
}

/** Offset of `timeZone` at `date`, in minutes east of UTC (SAST -> +120). */
export function tzOffsetMinutes(date: Date, timeZone: string): number {
  const p = utcToZonedParts(date, timeZone);
  const parts = formatterFor(timeZone).formatToParts(date);
  const seconds = Number(parts.find((x) => x.type === "second")?.value ?? "0");
  const asIfUtc = Date.UTC(p.year, p.month - 1, p.day, 0, 0, seconds) + p.minutesOfDay * 60_000;
  return Math.round((asIfUtc - date.getTime()) / 60_000);
}

/**
 * Convert a local wall-clock time in `timeZone` to the matching UTC instant.
 * Runs the offset lookup twice so times near a DST boundary land correctly.
 */
export function zonedWallTimeToUtc(
  year: number,
  month: number,
  day: number,
  minutesOfDay: number,
  timeZone: string,
): Date {
  const wallAsUtc = Date.UTC(year, month - 1, day, 0, 0, 0) + minutesOfDay * 60_000;
  const firstGuess = wallAsUtc - tzOffsetMinutes(new Date(wallAsUtc), timeZone) * 60_000;
  const refined = wallAsUtc - tzOffsetMinutes(new Date(firstGuess), timeZone) * 60_000;
  return new Date(refined);
}

/** "09:30" from minutes past midnight. */
export function formatMinutes(minutesOfDay: number): string {
  const h = Math.floor(minutesOfDay / 60);
  const m = minutesOfDay % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

/** Human label for a slot, e.g. "Mon 14 Jul, 09:30". */
export function formatSlot(date: Date, timeZone: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone,
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(date);
}

/** Human label for a day, e.g. "Mon 14 Jul". */
export function formatDay(date: Date, timeZone: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone,
    weekday: "short",
    day: "numeric",
    month: "short",
  }).format(date);
}

/** Add whole days to an instant. */
export function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * 86_400_000);
}
