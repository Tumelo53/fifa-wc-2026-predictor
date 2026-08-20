import { describe, expect, it } from "vitest";
import {
  formatMinutes,
  tzOffsetMinutes,
  utcToZonedParts,
  zonedWallTimeToUtc,
} from "../src/lib/tz.js";

describe("timezone helpers", () => {
  it("reports the SAST offset", () => {
    expect(tzOffsetMinutes(new Date("2026-07-15T10:00:00Z"), "Africa/Johannesburg")).toBe(120);
    // South Africa has no DST, so January matches July.
    expect(tzOffsetMinutes(new Date("2026-01-15T10:00:00Z"), "Africa/Johannesburg")).toBe(120);
  });

  it("handles zones that do observe DST", () => {
    expect(tzOffsetMinutes(new Date("2026-01-15T12:00:00Z"), "Europe/London")).toBe(0);
    expect(tzOffsetMinutes(new Date("2026-07-15T12:00:00Z"), "Europe/London")).toBe(60);
  });

  it("converts local wall time to the right instant", () => {
    const instant = zonedWallTimeToUtc(2026, 7, 15, 9 * 60, "Africa/Johannesburg");
    expect(instant.toISOString()).toBe("2026-07-15T07:00:00.000Z");
  });

  it("converts wall time across a DST boundary", () => {
    // BST: 09:00 London is 08:00 UTC in July.
    expect(zonedWallTimeToUtc(2026, 7, 15, 540, "Europe/London").toISOString()).toBe(
      "2026-07-15T08:00:00.000Z",
    );
    // GMT: 09:00 London is 09:00 UTC in January.
    expect(zonedWallTimeToUtc(2026, 1, 15, 540, "Europe/London").toISOString()).toBe(
      "2026-01-15T09:00:00.000Z",
    );
  });

  it("round-trips an instant through zoned parts", () => {
    const parts = utcToZonedParts(new Date("2026-07-15T07:30:00Z"), "Africa/Johannesburg");
    expect(parts).toMatchObject({ year: 2026, month: 7, day: 15, minutesOfDay: 9 * 60 + 30 });
    expect(parts.dayOfWeek).toBe(3); // Wednesday
  });

  it("formats minutes past midnight", () => {
    expect(formatMinutes(540)).toBe("09:00");
    expect(formatMinutes(1_035)).toBe("17:15");
  });
});
