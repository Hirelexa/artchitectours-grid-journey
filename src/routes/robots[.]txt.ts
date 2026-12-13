import { createFileRoute } from "@tanstack/react-router";
import { fetchSeoRobotsExtra } from "@/lib/api";
import { isIndexableHost, SITE_URL } from "@/lib/site";

/**
 * SEO-09 / SEO-05: robots.txt generated per environment.
 *  - production (VITE_SEO_INDEXABLE=true, requested on the VITE_SITE_URL host):
 *    crawl allowed, the admin's extra rules (Admin → SEO → Robots), sitemap
 *    declared
 *  - any other deployment or host (previews, the *.vercel.app alias): disallow
 *    everything AND every page carries noindex (Disallow alone would not
 *    remove already-discovered URLs from the index)
 */
export function robotsBody(indexable: boolean, extra = ""): string {
  if (!indexable) {
    return ["# Review environment - not for indexing", "User-agent: *", "Disallow: /", ""].join(
      "\n",
    );
  }
  const rules = [
    "User-agent: *",
    "Allow: /",
    "Disallow: /login",
    "Disallow: /register",
    "Disallow: /create-trip",
    "Disallow: /book/",
    "Disallow: /my-trip/",
    "Disallow: /make-your-own-trip/*/book",
    "Disallow: /_serverFn/",
    "",
  ];
  const custom = extra
    .split(/\r?\n/)
    .filter((line) => !/^\s*sitemap\s*:/i.test(line))
    .join("\n")
    .trim();
  if (custom) {
    // Rules without their own "User-agent:" line belong to the default group.
    const firstRule = custom.split("\n").find((l) => l.trim() && !l.trim().startsWith("#")) ?? "";
    if (/^\s*user-agent\s*:/i.test(firstRule)) rules.push("# Admin → SEO → Robots", custom, "");
    else rules.splice(rules.length - 1, 0, "# Admin → SEO → Robots", custom);
  }
  rules.push(`Sitemap: ${SITE_URL}/sitemap.xml`, "");
  return rules.join("\n");
}

export const Route = createFileRoute("/robots.txt")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const url = new URL(request.url);
        const indexable = isIndexableHost(request.headers.get("x-forwarded-host") || url.host);
        const extra = indexable ? await fetchSeoRobotsExtra().catch(() => "") : "";
        return new Response(robotsBody(indexable, extra), {
          status: 200,
          headers: {
            "content-type": "text/plain; charset=utf-8",
            "cache-control": "public, max-age=3600",
          },
        });
      },
    },
  },
});
