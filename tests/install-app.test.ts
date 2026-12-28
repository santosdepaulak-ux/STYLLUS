import { describe, expect, it } from "vitest";
import { installGuide, isIosDevice, isStandaloneDisplay } from "../lib/install-app";

describe("install guide", () => {
  it("detects iPhone and iPad desktop mode", () => {
    expect(isIosDevice("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)", "iPhone", 5)).toBe(true);
    expect(isIosDevice("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)", "MacIntel", 5)).toBe(true);
    expect(isIosDevice("Mozilla/5.0 (Linux; Android 14)", "Linux armv8l", 5)).toBe(false);
  });

  it("treats standalone display as already installed", () => {
    expect(isStandaloneDisplay({ displayModeStandalone: true })).toBe(true);
    expect(isStandaloneDisplay({ displayModeStandalone: false, iosStandalone: true })).toBe(true);
    expect(isStandaloneDisplay({ displayModeStandalone: false })).toBe(false);
  });

  it("explains the share sheet on iPhone", () => {
    const guide = installGuide("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)", "iPhone", 5);
    expect(guide.steps.join(" ")).toContain("Compartilhar");
    expect(guide.steps.join(" ")).toContain("Adicionar à Tela de Início");
  });

  it("explains the browser menu on Android", () => {
    const guide = installGuide("Mozilla/5.0 (Linux; Android 14) Chrome/120.0.0.0 Mobile", "Linux armv8l", 5);
    expect(guide.steps.join(" ")).toContain("Adicionar à tela inicial");
  });
});
