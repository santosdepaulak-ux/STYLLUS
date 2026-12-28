import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/prisma", () => ({ prisma: {} }));
vi.mock("@/lib/push", () => ({ sendPushToUser: vi.fn() }));

const { reminderDue } = await import("../lib/reminders");

const now = new Date("2026-12-27T12:00:00.000Z");
const inHours = (hours: number) => new Date(now.getTime() + hours * 60 * 60 * 1000);

describe("appointment reminders", () => {
  it("sends the day-before reminder inside 24 hours and the soon reminder inside 2 hours", () => {
    expect(reminderDue(inHours(30), now, { day: false, soon: false })).toBeNull();
    expect(reminderDue(inHours(20), now, { day: false, soon: false })).toBe("day");
    expect(reminderDue(inHours(1.5), now, { day: true, soon: false })).toBe("soon");
  });

  it("does not repeat reminders or remind after the time has passed", () => {
    expect(reminderDue(inHours(20), now, { day: true, soon: false })).toBeNull();
    expect(reminderDue(inHours(1), now, { day: true, soon: true })).toBeNull();
    expect(reminderDue(inHours(-1), now, { day: false, soon: false })).toBeNull();
  });
});
