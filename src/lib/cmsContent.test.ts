import { describe, expect, it } from "vitest";
import type { CmsPage } from "@/lib/api";
import { cmsParagraphs, cmsText, cmsWithDefaults, withLicence } from "./cmsContent";
import type { SeedPage } from "./cmsDefaults/types";

// QA 12/12 batch 2: the CMS is the single source of truth; built-in texts only
// fill what was never saved.
const defaults: SeedPage = {
  intro: { title: "Built-in title", subtitle: "Built-in eyebrow", body: "A\n\nB" },
  list: {
    items: [
      { title: "One", body: "1" },
      { title: "Two", body: "2" },
    ],
  },
  missing: { title: "Only built-in", items: [{ title: "Row" }] },
};

const page = (sections: CmsPage["sections"]): CmsPage => ({ slug: "x", sections });

describe("cmsWithDefaults", () => {
  it("keeps every saved value, blank included, and fills only never-saved (null) fields", () => {
    const cms = cmsWithDefaults(
      page([{ sectionKey: "intro", title: "Saved", subtitle: "", body: null, items: [] }]),
      "x",
      defaults,
    );
    const intro = cms.sections.find((s) => s.sectionKey === "intro");
    expect(cmsText(intro, "title")).toBe("Saved");
    expect(cmsText(intro, "subtitle")).toBe(""); // saved blank = hidden
    expect(cmsParagraphs(intro)).toEqual(["A", "B"]);
  });

  it("adds sections that do not exist yet, with their rows", () => {
    const cms = cmsWithDefaults(page([]), "x", defaults);
    expect(cms.sections.map((s) => s.sectionKey)).toEqual(["intro", "list", "missing"]);
    expect(cms.sections[2].items.map((i) => i.title)).toEqual(["Row"]);
  });

  it("uses the built-in page when the CMS cannot be reached", () => {
    expect(cmsWithDefaults(null, "x", defaults).sections).toHaveLength(3);
  });

  it("keeps the saved rows; fills null row fields by position only when the counts match", () => {
    const same = cmsWithDefaults(
      page([
        {
          sectionKey: "list",
          items: [
            { id: "a", title: "Mine", body: null },
            { id: "b", title: null, body: "" },
          ],
        },
      ]),
      "x",
      defaults,
    );
    expect(same.sections[0].items.map((i) => [i.title, i.body])).toEqual([
      ["Mine", "1"],
      ["Two", ""],
    ]);
    const other = cmsWithDefaults(
      page([{ sectionKey: "list", items: [{ id: "a", title: null, body: null }] }]),
      "x",
      defaults,
    );
    expect(other.sections[0].items.map((i) => i.title)).toEqual([null]);
    const none = cmsWithDefaults(page([{ sectionKey: "list", items: [] }]), "x", defaults);
    expect(none.sections[0].items).toEqual([]);
  });
});

describe("withLicence", () => {
  it("puts the licence number where the text says {licence}", () => {
    expect(withLicence("Licence: {licence} · Arquitectura Lúdica S.L.", "GC-002148")).toBe(
      "Licence: GC-002148 · Arquitectura Lúdica S.L.",
    );
    expect(withLicence("(license {LICENSE})", "GC-1")).toBe("(license GC-1)");
    expect(withLicence("No placeholder", "GC-1")).toBe("No placeholder");
  });
});
