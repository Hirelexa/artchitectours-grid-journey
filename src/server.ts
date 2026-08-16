import "./lib/error-capture";

import { consumeLastCapturedError } from "./lib/error-capture";
import { renderErrorPage } from "./lib/error-page";
import { fetchTrips } from "./lib/api";

type ServerEntry = {
  fetch: (request: Request, env: unknown, ctx: unknown) => Promise<Response> | Response;
};

let serverEntryPromise: Promise<ServerEntry> | undefined;

async function getServerEntry(): Promise<ServerEntry> {
  if (!serverEntryPromise) {
    serverEntryPromise = import("@tanstack/react-start/server-entry").then(
      (m) => (m.default ?? m) as ServerEntry,
    );
  }
  return serverEntryPromise;
}

// Vercel preview/staging deployments (*.vercel.app) are public and unauthenticated, so without
// this they're fully crawlable/indexable today — before the site has even launched on its real
// domain. This flips off automatically once traffic is served from the production hostname.
const STAGING_HOSTNAME_PATTERN = /\.vercel\.app$/i;

function isStagingHost(hostname: string): boolean {
  return STAGING_HOSTNAME_PATTERN.test(hostname);
}

function withStagingRobotsHeader(response: Response, url: URL): Response {
  if (!isStagingHost(url.hostname)) return response;
  const headers = new Headers(response.headers);
  headers.set("X-Robots-Tag", "noindex, nofollow");
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

const SITEMAP_STATIC_PATHS = ["/", "/about", "/services", "/destinations", "/contact", "/trips", "/trips/next-departures"];

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function buildRobotsTxt(url: URL): Response {
  const body = isStagingHost(url.hostname)
    ? "User-agent: *\nDisallow: /\n"
    : `User-agent: *\nAllow: /\n\nSitemap: ${url.origin}/sitemap.xml\n`;
  return new Response(body, {
    headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=3600" },
  });
}

async function buildSitemapXml(url: URL): Promise<Response> {
  let tripSlugs: string[] = [];
  try {
    const trips = await fetchTrips();
    tripSlugs = trips.map((trip) => trip.slug).filter(Boolean);
  } catch (error) {
    console.error("[sitemap.xml] failed to fetch trips", error);
  }

  const paths = [...SITEMAP_STATIC_PATHS, ...tripSlugs.map((slug) => `/trips/${slug}`)];
  const body =
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    paths.map((path) => `  <url><loc>${escapeXml(`${url.origin}${path}`)}</loc></url>`).join("\n") +
    `\n</urlset>\n`;

  return new Response(body, {
    headers: { "content-type": "application/xml; charset=utf-8", "cache-control": "public, max-age=3600" },
  });
}

// h3 swallows in-handler throws into a normal 500 Response with body
// {"unhandled":true,"message":"HTTPError"} — try/catch alone never fires for those.
async function normalizeCatastrophicSsrResponse(response: Response): Promise<Response> {
  if (response.status < 500) return response;
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) return response;

  const body = await response.clone().text();
  if (!isH3SwallowedErrorBody(body)) return response;

  console.error(consumeLastCapturedError() ?? new Error(`h3 swallowed SSR error: ${body}`));
  return new Response(renderErrorPage(), {
    status: 500,
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

function isH3SwallowedErrorBody(body: string): boolean {
  try {
    const payload = JSON.parse(body) as { unhandled?: unknown; message?: unknown };
    return payload.unhandled === true && payload.message === "HTTPError";
  } catch {
    return false;
  }
}

export default {
  async fetch(request: Request, env: unknown, ctx: unknown) {
    const url = new URL(request.url);

    if (url.pathname === "/robots.txt") return buildRobotsTxt(url);
    if (url.pathname === "/sitemap.xml") return buildSitemapXml(url);

    try {
      const handler = await getServerEntry();
      const response = await handler.fetch(request, env, ctx);
      return withStagingRobotsHeader(await normalizeCatastrophicSsrResponse(response), url);
    } catch (error) {
      console.error(error);
      return new Response(renderErrorPage(), {
        status: 500,
        headers: { "content-type": "text/html; charset=utf-8" },
      });
    }
  },
};
