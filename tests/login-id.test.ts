import { describe, expect, it } from "vitest";
import { looksLikeUsername, normalizeAdminUsername } from "../lib/login-id";

describe("admin login id", () => {
  it("accepts only the admin username, ignoring case", () => {
    expect(normalizeAdminUsername("Admin")).toBe("admin");
    expect(normalizeAdminUsername("cliente")).toBeNull();
    expect(looksLikeUsername("admin")).toBe(true);
    expect(looksLikeUsername("(44) 99999-0001")).toBe(false);
  });
});
