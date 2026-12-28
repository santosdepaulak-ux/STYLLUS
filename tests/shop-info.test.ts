import { describe, expect, it } from "vitest";
import { guessServiceIcon, resolveServiceIcon } from "../lib/service-icons";
import { formatAddress, instagramHandle, instagramUrl, mapEmbedUrl, weeklyHours } from "../lib/shop-info";

const address = {
  street: "Av. Elias Batista",
  number: "126",
  district: "Centro",
  city: "Cruzeiro do Oeste",
  state: "pr",
  zip: "87400000",
};

describe("shop info", () => {
  it("builds the address line and the map from the saved fields", () => {
    expect(formatAddress(address)).toBe("Av. Elias Batista, 126, Centro, Cruzeiro do Oeste - PR, 87400-000");
    expect(mapEmbedUrl(address)).toContain(encodeURIComponent("Av. Elias Batista, 126"));
    expect(mapEmbedUrl({ ...address, street: "" })).toBeNull();
  });

  it("accepts an Instagram handle or link", () => {
    expect(instagramUrl("@styllus.barbearia")).toBe("https://instagram.com/styllus.barbearia");
    expect(instagramUrl("https://www.instagram.com/styllus_barbearia/?hl=pt")).toBe("https://instagram.com/styllus_barbearia");
    expect(instagramHandle("instagram.com/styllus")).toBe("@styllus");
    expect(instagramUrl("")).toBeNull();
    expect(instagramUrl("not a handle!")).toBeNull();
  });

  it("lists the week from Monday with closed days", () => {
    const week = weeklyHours(540, 1140, "0");
    expect(week[0]).toEqual({ day: "Seg", closed: false, text: "09:00 às 19:00" });
    expect(week[6]).toEqual({ day: "Dom", closed: true, text: "Fechado" });
  });
});

describe("service icons", () => {
  it("guesses the icon from the service name", () => {
    expect(guessServiceIcon("Cabelo")).toBe("cabelo");
    expect(guessServiceIcon("Barba")).toBe("barba");
    expect(guessServiceIcon("Cabelo e sombrancelha")).toBe("cabelo-sobrancelha");
    expect(guessServiceIcon("Cabelo + Barba + Sobrancelha")).toBe("completo");
    expect(guessServiceIcon("Corte infantil")).toBe("infantil");
    expect(guessServiceIcon("Luzes")).toBe("quimica");
    expect(guessServiceIcon("Hidratação")).toBe("tesoura");
  });

  it("prefers the icon chosen by the admin", () => {
    expect(resolveServiceIcon("barba", "Cabelo")).toBe("barba");
    expect(resolveServiceIcon("", "Cabelo e barba")).toBe("cabelo-barba");
  });
});
