import { describe, expect, it } from "vitest";
import { localizeTermText } from "./bookingTerms";

describe("localizeTermText (06/12 translation pass)", () => {
  it("keeps English as typed", () => {
    expect(localizeTermText("More than 90 days", "en")).toBe("More than 90 days");
  });
  it("translates the default cancellation table", () => {
    expect(localizeTermText("More than 90 days", "es")).toBe("Más de 90 días");
    expect(localizeTermText("65 to 90 days", "es")).toBe("De 65 a 90 días");
    expect(localizeTermText("Less than 7 days", "fr")).toBe("Moins de 7 jours");
    expect(localizeTermText("15%", "es")).toBe("15 %");
    expect(localizeTermText("15 to 31 days: 85%", "fr")).toBe("De 15 à 31 jours: 85%");
  });
  it("translates the usual per-trip phrasings", () => {
    expect(localizeTermText("Between 90 and 60 days", "es")).toBe("Entre 90 y 60 días");
    expect(localizeTermText("Less than 30 days before the departure", "fr")).toBe("Moins de 30 jours avant le départ");
    expect(localizeTermText("30%of the the total cost.", "es")).toBe("30 % del coste total.");
    expect(localizeTermText("100% of the price", "fr")).toBe("100 % du prix");
    expect(localizeTermText("no charge", "es")).toBe("Sin gastos");
  });
  it("translates the default note and leaves other text alone", () => {
    expect(localizeTermText(
      "*Once air tickets are issued, they will generate 100% of the expenses, unless the rate permits changes or full/partial refunds under service provider conditions.",
      "fr",
    )).toMatch(/^\*Une fois les billets/);
    expect(localizeTermText("Custom text typed in the admin", "es")).toBe("Custom text typed in the admin");
  });
});
