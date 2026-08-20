import { describe, expect, it } from "vitest";
import { generateSlots, overlaps, upcomingOpenDays } from "../src/services/booking.service.js";

const TZ = "Africa/Johannesburg";

// Well before the booking day, so lead time never interferes.
const NOW = new Date("2026-07-10T06:00:00Z");

describe("generateSlots", () => {
  const base = {
    year: 2026,
    month: 7,
    day: 15,
    timeZone: TZ,
    openMinute: 9 * 60,
    closeMinute: 12 * 60,
    durationMin: 60,
    busy: [],
    now: NOW,
  };

  it("fills the open window on a duration grid", () => {
    const slots = generateSlots(base);
    expect(slots.map((s) => s.toISOString())).toEqual([
      "2026-07-15T07:00:00.000Z", // 09:00 SAST
      "2026-07-15T08:00:00.000Z",
      "2026-07-15T09:00:00.000Z",
    ]);
  });

  it("never runs a slot past closing time", () => {
    const slots = generateSlots({ ...base, durationMin: 90 });
    expect(slots).toHaveLength(2);
    expect(slots.at(-1)?.toISOString()).toBe("2026-07-15T08:30:00.000Z"); // 10:30-12:00
  });

  it("drops slots that collide with an existing booking", () => {
    const slots = generateSlots({
      ...base,
      busy: [{ start: new Date("2026-07-15T08:30:00Z"), end: new Date("2026-07-15T09:30:00Z") }],
    });

    // 10:00 and 11:00 SAST both overlap the busy block.
    expect(slots.map((s) => s.toISOString())).toEqual(["2026-07-15T07:00:00.000Z"]);
  });

  it("respects the lead time", () => {
    const slots = generateSlots({
      ...base,
      now: new Date("2026-07-15T07:30:00Z"), // 09:30 SAST
      leadMinutes: 60,
    });

    // Earliest bookable is 10:30 SAST, so only the 11:00 slot survives.
    expect(slots.map((s) => s.toISOString())).toEqual(["2026-07-15T09:00:00.000Z"]);
  });

  it("returns nothing for a nonsensical window", () => {
    expect(generateSlots({ ...base, closeMinute: base.openMinute })).toEqual([]);
    expect(generateSlots({ ...base, durationMin: 0 })).toEqual([]);
  });
});

describe("upcomingOpenDays", () => {
  it("returns only days the business trades on", () => {
    // 2026-07-15 is a Wednesday. Open Tue(2), Wed(3), Sat(6).
    const days = upcomingOpenDays(new Date("2026-07-15T06:00:00Z"), TZ, new Set([2, 3, 6]), 3);

    expect(days.map((d) => `${d.day}/${d.month}`)).toEqual(["15/7", "18/7", "21/7"]);
    expect(days.map((d) => d.dayOfWeek)).toEqual([3, 6, 2]);
  });

  it("stops at the horizon when the business is rarely open", () => {
    const days = upcomingOpenDays(new Date("2026-07-15T06:00:00Z"), TZ, new Set([0]), 5, 10);
    expect(days).toHaveLength(1); // only one Sunday inside 10 days
  });
});

describe("overlaps", () => {
  const at = (h: number) => new Date(`2026-07-15T${String(h).padStart(2, "0")}:00:00Z`);

  it("treats touching intervals as free", () => {
    expect(overlaps({ start: at(9), end: at(10) }, { start: at(10), end: at(11) })).toBe(false);
  });

  it("detects a genuine clash", () => {
    expect(overlaps({ start: at(9), end: at(11) }, { start: at(10), end: at(12) })).toBe(true);
  });
});
