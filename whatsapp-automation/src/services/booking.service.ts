import { addDays, utcToZonedParts, zonedWallTimeToUtc } from "../lib/tz.js";

export interface Interval {
  start: Date;
  end: Date;
}

export interface SlotOptions {
  /** Local calendar day the slots belong to. */
  year: number;
  month: number;
  day: number;
  timeZone: string;
  openMinute: number;
  closeMinute: number;
  durationMin: number;
  /** Existing bookings that block a slot. */
  busy: Interval[];
  now: Date;
  /** Minimum notice before a slot may be booked. */
  leadMinutes?: number;
}

export function overlaps(a: Interval, b: Interval): boolean {
  return a.start < b.end && b.start < a.end;
}

/**
 * Slots on a fixed grid of `durationMin`, dropping any that collide with an
 * existing booking or fall inside the lead-time window.
 */
export function generateSlots(options: SlotOptions): Date[] {
  const { openMinute, closeMinute, durationMin, busy, now } = options;
  const leadMinutes = options.leadMinutes ?? 60;

  if (durationMin <= 0 || closeMinute <= openMinute) return [];

  const earliest = new Date(now.getTime() + leadMinutes * 60_000);
  const slots: Date[] = [];

  for (let minute = openMinute; minute + durationMin <= closeMinute; minute += durationMin) {
    const start = zonedWallTimeToUtc(options.year, options.month, options.day, minute, options.timeZone);
    const end = new Date(start.getTime() + durationMin * 60_000);

    if (start < earliest) continue;
    if (busy.some((b) => overlaps({ start, end }, b))) continue;

    slots.push(start);
  }

  return slots;
}

/**
 * The next `count` calendar days (starting today, in the tenant's zone) that the
 * business is actually open on.
 */
export function upcomingOpenDays(
  now: Date,
  timeZone: string,
  openDaysOfWeek: Set<number>,
  count: number,
  horizonDays = 21,
): { year: number; month: number; day: number; dayOfWeek: number; anchor: Date }[] {
  const out: { year: number; month: number; day: number; dayOfWeek: number; anchor: Date }[] = [];

  for (let offset = 0; offset < horizonDays && out.length < count; offset++) {
    const anchor = addDays(now, offset);
    const parts = utcToZonedParts(anchor, timeZone);
    if (!openDaysOfWeek.has(parts.dayOfWeek)) continue;
    out.push({
      year: parts.year,
      month: parts.month,
      day: parts.day,
      dayOfWeek: parts.dayOfWeek,
      anchor,
    });
  }

  return out;
}

/** Short human reference like "BK-7QF3M2". */
export function makeReference(prefix: string): string {
  const alphabet = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
  let suffix = "";
  for (let i = 0; i < 6; i++) {
    suffix += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return `${prefix}-${suffix}`;
}
