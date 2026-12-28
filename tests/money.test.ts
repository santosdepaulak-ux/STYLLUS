import { describe, expect, it } from "vitest";
import { formatDuration, parseBRLToCents } from "../lib/money";

describe("service price and duration", () => {
  it("reads Brazilian prices", () => {
    expect(parseBRLToCents("35,00")).toBe(3500);
    expect(parseBRLToCents("R$ 45,50")).toBe(4550);
    expect(parseBRLToCents("35")).toBe(3500);
    expect(parseBRLToCents("0")).toBeNull();
  });

  it("formats duration", () => {
    expect(formatDuration(60)).toBe("1 hora");
    expect(formatDuration(90)).toBe("1 h 30 min");
    expect(formatDuration(45)).toBe("45 min");
  });
});
