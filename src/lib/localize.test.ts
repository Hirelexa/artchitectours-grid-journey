import { describe, expect, it } from "vitest";
import { countLabel, localizeCountry, localizeDuration, monthLong, monthShort } from "./localize";

describe("localize (06/12 translation pass)", () => {
  it("counts in the site language", () => {
    expect(countLabel(6, "day", "en")).toBe("6 days");
    expect(countLabel(1, "day", "en")).toBe("1 day");
    expect(countLabel(6, "day", "es")).toBe("6 días");
    expect(countLabel(1, "night", "es")).toBe("1 noche");
    expect(countLabel(6, "day", "fr")).toBe("6 jours");
    expect(countLabel(18, "spot", "es")).toBe("18 plazas");
  });

  it("translates English day / night counts inside a duration text", () => {
    expect(localizeDuration("6 days", "en")).toBe("6 days");
    expect(localizeDuration("6 days", "es")).toBe("6 días");
    expect(localizeDuration("3+ days", "fr")).toBe("3+ jours");
    expect(localizeDuration("12 Days", "es")).toBe("12 Días");
    expect(localizeDuration("5 DAYS / 4 NIGHTS", "fr")).toBe("5 JOURS / 4 NUITS");
    expect(localizeDuration("1 day", "es")).toBe("1 día");
    expect(localizeDuration("8 días", "es")).toBe("8 días");
    expect(localizeDuration("Flexible", "es")).toBe("Flexible");
    expect(localizeDuration(undefined, "es")).toBeUndefined();
  });

  it("translates known English country names only", () => {
    expect(localizeCountry("Finland", "en")).toBe("Finland");
    expect(localizeCountry("Finland", "es")).toBe("Finlandia");
    expect(localizeCountry("Japan", "fr")).toBe("Japon");
    expect(localizeCountry("USA", "es")).toBe("Estados Unidos");
    expect(localizeCountry("United Kingdom", "fr")).toBe("Royaume-Uni");
    expect(localizeCountry("Oslo, Norway", "es")).toBe("Oslo, Noruega");
    expect(localizeCountry("Denmark & Sweden", "es")).toBe("Dinamarca y Suecia");
    expect(localizeCountry("Glasgow and Edinburgh", "fr")).toBe("Glasgow et Edinburgh");
    expect(localizeCountry("Scotland", "es")).toBe("Escocia");
    expect(localizeCountry("Hong Kong", "es")).toBe("Hong Kong");
    expect(localizeCountry("China & Hong Kong", "fr")).toBe("Chine et Hong Kong");
    expect(localizeCountry("Helsinki, Finlandia", "es")).toBe("Helsinki, Finlandia");
    expect(localizeCountry("Seattle & Vancouver", "fr")).toBe("Seattle et Vancouver");
    expect(localizeCountry("", "es")).toBe("");
  });

  it("month names", () => {
    expect(monthShort(0, "en")).toBe("JAN");
    expect(monthShort(3, "es")).toBe("ABR");
    expect(monthShort(7, "fr")).toBe("AOÛT");
    expect(monthLong(0, "en")).toBe("January");
    expect(monthLong(0, "es")).toBe("enero");
    expect(monthLong(1, "fr")).toBe("février");
  });
});
