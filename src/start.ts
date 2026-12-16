import { createStart, createMiddleware, createCsrfMiddleware } from "@tanstack/react-start";

import { renderErrorPage } from "./lib/error-page";
import { resolveLegacyRedirect } from "./lib/redirects";
import { getCmsRedirects, matchCmsRedirect, skipsCmsRedirects } from "./lib/cmsRedirects";
import { deploymentLocale, getSeoRedirects, matchSeoRedirect } from "./lib/seoRedirects";
import { ensureFreshSeo } from "./lib/seoCache";
import { isIndexableHost } from "./lib/site";

/**
 * SEO-06: permanent server-side redirects from the old artchitectourstravel.com
 * URL inventory (audit/MIGRATION-MATRIX.csv), 410 for retired e-commerce pages,
 * and trailing-slash normalisation — before routing, so crawlers get real
 * HTTP status codes instead of JavaScript redirects.
 */
const legacyRedirectMiddleware = createMiddleware({ type: "request" }).server(
  async ({ next, request }) => {
    if (request.method === "GET" || request.method === "HEAD") {
      const url = new URL(request.url);
      // Client 05/12 #11–#13: redirects created by the admin when a trip or
      // custom page URL changes (CMS page `url-redirects`, cached 5 min; a
      // failing API just means none). Exact path match, checked first so the
      // admin's latest change wins over the static migration matrix.
      if (!skipsCmsRedirects(url.pathname)) {
        // SEO Phase 5: drop cached SEO data when the admin published something.
        await ensureFreshSeo();
        // SEO Phase 2: Admin → SEO → URL Redirects (all redirects of the site,
        // per language, 301 or 302). The CMS list is the fallback while that
        // endpoint is unavailable (older backend / API down).
        const table = await getSeoRedirects(deploymentLocale());
        if (table) {
          const hit = matchSeoRedirect(table, url.pathname, url.search);
          if (hit) {
            return new Response(null, {
              status: hit.status,
              headers: {
                Location: hit.location,
                "Cache-Control": hit.status === 301 ? "public, max-age=300" : "no-store",
                "X-Redirect-Reason": "seo-redirect",
              },
            });
          }
        }
        const target = table
          ? null
          : matchCmsRedirect(await getCmsRedirects(), url.pathname, url.search);
        if (target) {
          return new Response(null, {
            status: 301,
            headers: {
              Location: target,
              "Cache-Control": "public, max-age=300",
              "X-Redirect-Reason": "cms-url-change",
            },
          });
        }
      }
      const decision = resolveLegacyRedirect(url.pathname, url.search);
      if (decision?.status === 301) {
        return new Response(null, {
          status: 301,
          headers: {
            Location: decision.location,
            "Cache-Control": "public, max-age=86400",
            "X-Redirect-Reason": "legacy-url-migration",
          },
        });
      }
      if (decision?.status === 410) {
        return new Response(renderGonePage(), {
          status: 410,
          headers: {
            "content-type": "text/html; charset=utf-8",
            "X-Robots-Tag": "noindex",
          },
        });
      }
    }
    return next();
  },
);

/**
 * SEO-05: preview/review builds must not be indexed. The meta robots tag is set
 * in the document head; this adds the HTTP-level equivalent to every response —
 * also on the production build when it is reached through another host (the
 * *.vercel.app alias), SEO Phase 1.
 *
 * SEO Phase 1 caching: public HTML pages are cached by the CDN for
 * CDN_CACHE_SECONDS (VITE_CDN_CACHE_SECONDS, default 60; 0 = off) and served
 * stale while refreshing for 10 minutes, so crawlers and visitors get a fast,
 * fully rendered page and an edit shows within about a minute. Private pages
 * (login, booking, previews) are never cached.
 */
const CDN_CACHE_SECONDS = (() => {
  const raw = Number(import.meta.env.VITE_CDN_CACHE_SECONDS ?? 60);
  return Number.isFinite(raw) && raw >= 0 ? Math.floor(raw) : 60;
})();
const PRIVATE_PATH =
  /^\/(login|register|create-trip|book\/|my-trip\/|make-your-own-trip\/[^/]+\/book|_serverFn\/)/;

export function cacheControlFor(pathname: string, search: string): string | null {
  if (PRIVATE_PATH.test(pathname) || /[?&]preview=/.test(search)) return "private, no-store";
  if (!CDN_CACHE_SECONDS) return null;
  return `public, max-age=0, s-maxage=${CDN_CACHE_SECONDS}, stale-while-revalidate=600`;
}

const robotsHeaderMiddleware = createMiddleware({ type: "request" }).server(
  async ({ next, request }) => {
    const result = await next();
    const response = (result as { response?: { headers?: Headers; status?: number } }).response;
    if (response?.headers && typeof response.headers.set === "function") {
      const url = new URL(request.url);
      const host = request.headers.get("x-forwarded-host") || url.host;
      if (!isIndexableHost(host)) response.headers.set("X-Robots-Tag", "noindex, nofollow");
      const isHtml = (response.headers.get("content-type") || "").includes("text/html");
      if (request.method === "GET" && isHtml && (response.status ?? 200) === 200) {
        const cache = cacheControlFor(url.pathname, url.search);
        if (cache) response.headers.set("Cache-Control", cache);
      }
    }
    return result;
  },
);

const errorMiddleware = createMiddleware({ type: "request" }).server(async ({ next }) => {
  try {
    return await next();
  } catch (error) {
    if (error != null && typeof error === "object" && "statusCode" in error) {
      throw error;
    }
    console.error(error);
    return new Response(renderErrorPage(), {
      status: 500,
      headers: { "content-type": "text/html; charset=utf-8" },
    });
  }
});

const csrfMiddleware = createCsrfMiddleware({
  filter: (ctx) => ctx.handlerType === "serverFn",
});

function renderGonePage(): string {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>Page no longer available | Artchitectours</title></head><body style="font-family:system-ui,sans-serif;max-width:40rem;margin:4rem auto;padding:0 1rem;line-height:1.5"><h1>This page is no longer available</h1><p>The online shop pages of the previous website have been retired. Browse our <a href="/trips">architecture trips</a>, see the <a href="/trips/next-departures">next departures</a> or <a href="/contact">contact us</a>.</p></body></html>`;
}

export const startInstance = createStart(() => ({
  requestMiddleware: [
    legacyRedirectMiddleware,
    robotsHeaderMiddleware,
    csrfMiddleware,
    errorMiddleware,
  ],
}));
