import { describe, expect, it } from "vitest";
import { generateDaySlots, isClosedWeekday } from "../lib/slots";

describe("day slots", () => {
  it("generates the 13 start times from 08:00 to 20:00", () => {
    const slots = generateDaySlots(480, 1260, 60);
    expect(slots).toEqual([480, 540, 600, 660, 720, 780, 840, 900, 960, 1020, 1080, 1140, 1200]);
    expect(slots).toHaveLength(13);
    expect(slots).not.toContain(1260);
  });

  it("treats Sunday as closed by default", () => {
    expect(isClosedWeekday(0, "0")).toBe(true);
    expect(isClosedWeekday(1, "0")).toBe(false);
  });
});
