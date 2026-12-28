import { describe, expect, it } from "vitest";
import { canMarkAttendance, needsAttendance } from "../lib/attendance";
import { zonedStart } from "../lib/datetime";

const now = zonedStart("2026-12-27", 14 * 60);

describe("attendance marks", () => {
  it("allows PAGO or FALTA only after the appointment starts", () => {
    expect(canMarkAttendance("SCHEDULED", "2026-12-27", 13 * 60, now)).toBe(true);
    expect(canMarkAttendance("SCHEDULED", "2026-12-27", 15 * 60, now)).toBe(false);
    expect(canMarkAttendance("SCHEDULED", "2026-12-28", 9 * 60, now)).toBe(false);
    expect(canMarkAttendance("PENDING", "2026-12-26", 9 * 60, now)).toBe(false);
    expect(canMarkAttendance("NO_SHOW", "2026-12-26", 9 * 60, now)).toBe(true);
  });

  it("reminds only for accepted appointments that already ended", () => {
    expect(needsAttendance("SCHEDULED", "2026-12-26", 10 * 60, now)).toBe(true);
    expect(needsAttendance("SCHEDULED", "2026-12-27", 14 * 60, now)).toBe(true);
    expect(needsAttendance("SCHEDULED", "2026-12-27", 15 * 60, now)).toBe(false);
    expect(needsAttendance("DONE", "2026-12-26", 10 * 60, now)).toBe(false);
    expect(needsAttendance("PENDING", "2026-12-26", 10 * 60, now)).toBe(false);
  });
});
