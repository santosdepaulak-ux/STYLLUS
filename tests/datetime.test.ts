import { describe, expect, it } from "vitest";
import { formatLongDate, formatMonthTitle, formatShortDate } from "../lib/datetime";

describe("civil date formatting", () => {
  it("keeps the selected day in America/Sao_Paulo", () => {
    expect(formatShortDate("2026-12-25")).toBe("25/12/2026");
    expect(formatLongDate("2026-12-25")).toBe("Sexta-feira, 25 de dezembro");
    expect(formatMonthTitle(2026, 11)).toBe("Dezembro 2026");
  });
});
