import { describe, expect, it } from "vitest";
import { isYes, languageValue } from "./formValues";

describe("form values from translated CMS forms (06/12)", () => {
  it("reads translated yes values", () => {
    for (const v of ["true", "on", "Yes", "sí", "Si", "oui", "vrai", "verdadero"]) expect(isYes(v)).toBe(true);
    for (const v of ["false", "falso", "faux", "no", "non", "", null, undefined]) expect(isYes(v)).toBe(false);
  });
  it("sends language names the backend knows", () => {
    expect(languageValue("Español")).toBe("Spanish");
    expect(languageValue("Français")).toBe("French");
    expect(languageValue("Inglés")).toBe("English");
    expect(languageValue("Portugués")).toBe("Portuguese");
    expect(languageValue("English")).toBe("English");
    expect(languageValue("Klingon")).toBe("Klingon");
    expect(languageValue("")).toBe("English"); // test env = English site
  });
});
