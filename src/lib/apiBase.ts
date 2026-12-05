/**
 * Base URLs of the we_travel_service API, shared by lib/api.ts and the request
 * middleware (src/start.ts → lib/cmsRedirects.ts), which must not pull the
 * whole data layer in just to know where the CMS lives.
 */

// Trip listing/detail + bookings live in we_travel_service, mounted under /we-travel by main.py.
export const WE_TRAVEL_API_BASE_URL: string =
  import.meta.env.VITE_API_URL ??
  (import.meta.env.VITE_API_BASE_URL
    ? `${import.meta.env.VITE_API_BASE_URL}/public`
    : "http://localhost:8000/we-travel/api/v1/public");

// site-stats / CMS aren't "public" sub-routes like tours/destinations — they are
// mounted at we_travel_service's /api/v1 root, so strip the "/public" suffix.
export const WE_TRAVEL_API_ROOT_URL: string = WE_TRAVEL_API_BASE_URL.replace(/\/public$/, "");
