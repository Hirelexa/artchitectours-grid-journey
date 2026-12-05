import { afterEach, describe, expect, it, vi } from "vitest";
import {
  getCmsRedirects,
  matchCmsRedirect,
  normaliseRedirectPath,
  parseCmsRedirects,
  resetCmsRedirectCache,
  skipsCmsRedirects,
} from "./cmsRedirects";

const page = {
  sections: [
    { section_key: "other", items: [{ title: "/x", link_url: "/y" }] },
    {
      section_key: "redirects",
      items: [
        { title: "/trips/old-slug", link_url: "/trips/new-slug" },
        { title: "/pages/Old%20Page/", link_url: "/pages/new-page" },
        { title: "/loop", link_url: "/loop/" },
        { title: "no-slash", link_url: "/y" },
        { title: "/bad-target", link_url: "javascript:alert(1)" },
        { title: "/", link_url: "/home" },
        { title: "/external", link_url: "https://example.com/page" },
        { title: "", link_url: "/y" },
      ],
    },
  ],
};

afterEach(() => {
  resetCmsRedirectCache();
  vi.unstubAllGlobals();
});

describe("CMS redirects (client 05/12 #11–#13)", () => {
  it("normalises paths", () => {
    expect(normaliseRedirectPath("/Trips/Old-Slug/?a=1")).toBe("/trips/old-slug");
    expect(normaliseRedirectPath("https://site.com/pages/x/")).toBe("/pages/x");
    expect(normaliseRedirectPath("//a//b/")).toBe("/a/b");
  });

  it("parses only valid items of the redirects section", () => {
    const map = parseCmsRedirects(page);
    expect([...map.keys()].sort()).toEqual(["/external", "/pages/old page", "/trips/old-slug"]);
  });

  it("matches exact paths and keeps the query string", () => {
    const map = parseCmsRedirects(page);
    expect(matchCmsRedirect(map, "/trips/old-slug")).toBe("/trips/new-slug");
    expect(matchCmsRedirect(map, "/trips/old-slug/", "?utm=1")).toBe("/trips/new-slug?utm=1");
    expect(matchCmsRedirect(map, "/trips/old-slug/more")).toBeNull();
    expect(matchCmsRedirect(map, "/pages/Old%20Page")).toBe("/pages/new-page");
    expect(matchCmsRedirect(new Map(), "/trips/old-slug")).toBeNull();
  });

  it("skips server functions and files", () => {
    expect(skipsCmsRedirects("/_serverFn/abc")).toBe(true);
    expect(skipsCmsRedirects("/assets/app.js")).toBe(true);
    expect(skipsCmsRedirects("/favicon.ico")).toBe(true);
    expect(skipsCmsRedirects("/trips/old-slug")).toBe(false);
  });

  it("caches the list and ignores failures", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: false, status: 404, json: async () => ({}) });
    vi.stubGlobal("fetch", fetchMock);
    expect((await getCmsRedirects()).size).toBe(0);
    expect((await getCmsRedirects()).size).toBe(0);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    resetCmsRedirectCache();
    const okMock = vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => page });
    vi.stubGlobal("fetch", okMock);
    const map = await getCmsRedirects();
    expect(map.get("/trips/old-slug")).toBe("/trips/new-slug");
    expect(okMock.mock.calls[0][0]).toMatch(/\/cms\/pages\/url-redirects\?lang=ENG$/);

    resetCmsRedirectCache();
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("down")));
    expect((await getCmsRedirects()).size).toBe(0);
  });
});
