# Client Feedback Implementation Report — 02/12/2026

**Branch:** `client-feedback-021226` (from `origin/main`), in all four repos. Committed and pushed 03/12/2026. PRs to `main` (open, not merged): backend [#57](https://github.com/Hirelexa/https-artchitectourstravel.com-architecture-travel-services-/pull/57), trips [#121](https://github.com/Hirelexa/artchitectours-grid-journey/pull/121), tours [#64](https://github.com/Hirelexa/architectural-canvas/pull/64), admin [#198](https://github.com/Hirelexa/A-T-T/pull/198).

| Repo | Role |
|---|---|
| `artchitectours-grid-journey` | Trips site (main target of this round) |
| `architectural-canvas` | Tours site |
| `A-T-T` | Admin portal |
| `https-artchitectourstravel.com-architecture-travel-services-` | Backend (FastAPI + PostgreSQL; production runs root `main.py`) |

**Database appendix:** [client-feedback-021226/DATABASE_AUDIT.md](client-feedback-021226/DATABASE_AUDIT.md)

**How the work was done:**
- Five specialised agents worked in parallel, each owning its own files:
  - Reviews & Google API
  - Club Benefits
  - Trips
  - UI/UX
  - Database Architect
- The coordinator reviewed the database changes, applied the cross-file patches, added the translations, and ran the full test suites.
- An independent QA agent then re-verified everything (section 9).

## Final status

| ID | Requirement | Before | After | Live on production after deploy? |
|---|---|---|---|---|
| 1.1 | Most recent reviews first | PARTIALLY IMPLEMENTED | IMPLEMENTED | **Yes, after deploy:** the 34 recent Tours testimonials (entered Jul–Nov 2026) now lead the trips Reviews section; the 2020 Japan reviews come last (update 03/12). |
| 1.2 | Google reviews: 4 vs 38 | PARTIALLY IMPLEMENTED | IMPLEMENTED (code) | **Needs Google credentials from the client.** Google is not configured on the server today. |
| 1.3 | Passport as a Club benefit | PARTIALLY IMPLEMENTED | IMPLEMENTED | Yes. The old WordPress passport page stays live until that domain moves. |
| 1.4 | Next Departures only future dates | PARTIALLY IMPLEMENTED | IMPLEMENTED | Yes. Deploy the backend first. |
| 1.5 | Minimal footer | NOT IMPLEMENTED | IMPLEMENTED | Yes, both sites. |
| 1.6 | Unique, complete database | PARTIALLY IMPLEMENTED | IMPLEMENTED (with skip-on-duplicates) | Yes. Any rule whose production data already has duplicates is skipped until the duplicates are merged. |

---

## Phase 2 — Requirement audit (state before any change)

| ID | Section | Client Requirement | Current Status | Issue Identified | Files Affected | Action Required |
|---|---|---|---|---|---|---|
| 1.1 | Reviews | Show the most recent reviews; nothing newer than 2020 is shown | PARTIALLY IMPLEMENTED | Live `GET /we-travel/api/v1/site-reviews` returns 4 manual rows, all "Trip to Japan · March 2020". They are real reviews, inserted directly into the production DB on 2026-08-03; no seed script contains them. A newest-first sort existed, but only for the admin-entered reviews; Google rows were appended after them unsorted. The trips reviews table has nothing newer. | backend `routers/v1/site_reviews.py`, `utils/google_reviews.py`; trips `ReviewsSection.tsx`; tours `routes/reviews.tsx` | Merge all sources into one newest-first list; real dates on every card; document the data limitation |
| 1.2 | Google Reviews | Explain 4 shown vs 38 on Google; show as many as possible | PARTIALLY IMPLEMENTED | `/site-reviews/summary` → `source: none`: `GOOGLE_PLACES_API_KEY` / `GOOGLE_PLACE_ID` are not set on the server, so 0 Google reviews are fetched. **The "4" are the 4 manual 2020 rows.** Even when configured, the code made one Place Details call in Google's default "most relevant" order (max 5 reviews) and dropped reviews without text. No code path could ever return all 38. | backend `utils/google_reviews.py`, `site_reviews.py`, `config.py`; tours `reviews.tsx` | Request newest + most relevant (up to 10); add the Google Business Profile API (the only API that returns all reviews) with pagination; client supplies credentials |
| 1.3 | Passport | Passport is part of the Club; no separate passport form or website; CTA → club form | PARTIALLY IMPLEMENTED | `/club` had a Passport card linking to `/contact#passport`, which had its own Passport registration form. Three Tours blog posts link to the old WordPress page `artchitectourstravel.com/passport-artchitectours/` (Caldera form, still live). The trips redirect `/passport-artchitectours` led to `/contact#passport`. The club form showed "success" even when the request failed. | trips `club.tsx`, `contact.tsx`, `VerticalNav.tsx`, `redirects*.ts`, `llms.txt`; tours `blog/content.ts`, `redirects.ts`; admin `ContentPage.jsx`; blog content in DB | Dedicated Passport block in Club Benefits; remove the passport form; redirect every passport link to the club form; real error handling |
| 1.4 | Next Departures | Only trips with a future scheduled date, nearest first | PARTIALLY IMPLEMENTED | Filtering happened only in the browser: any non-empty date text passed; dates were guessed from text (default year 2026, default month December); two hard-coded slug exclusions; no backend filter. Live on 02/12: **Helsinki showed first with a past departure (22/08/2026)** from a stale `scheduled` departure row. Copenhagen came through only via free text. | trips `trips.next-departures.tsx`, `api.ts`; backend `routers/v1/public_tours.py` | Backend `upcoming=true` filter (Europe/Madrid day), shared frontend re-check, ascending sort |
| 1.5 | Footer | No address, all call-centre phones, anti-robot email, no commercial text | NOT IMPLEMENTED | Trips footer: sales strip (WhatsApp/Inquire/Call), trust bar (Google, SSL/PCI, "100% Carbon Neutral"), about blurb, UNICEF partner box, featured trips and service links. Tours footer: same, plus the **street address**, **only 1 of 8 phone numbers**, a **plain `mailto:info@artchitectours.com`**, and payment badges. | trips + tours `components/site/Footer.tsx`, `lib/seo.ts` | Rewrite both footers to: phones + hours, obfuscated email, contact link, socials, licence, legal |
| 1.6 | Database | Unique, complete database; forms comply with the DB; unique fields | PARTIALLY IMPLEMENTED | Form fields → columns was done on 01/12 (PRs #56/#197/#63/#120). Gaps: no check for duplicate Club applications; newsletter/users/marketing contacts unique only case-sensitively; CRM contacts not unique at all; Trip ID case-insensitive only in the API; model-declared uniques missing on columns added later by `ALTER`; no duplicate report tooling. | backend models/crud (we_travel, trip-service, brevo), startup migrations, booking forms | Idempotent skip-on-violation unique migrations, 409 rules, case-insensitive lookups, validation lengths aligned |

---

## 1.1 Reviews

**Original requirement:** replace or supplement the outdated 2020 reviews and show the most recent ones first, without fabricating or altering any review.

**Previous status:** PARTIALLY IMPLEMENTED (see audit).

**Issue identified:** this is a data problem, not a display limit.
- The trips reviews table holds only 4 reviews, all from March 2020.
- Google is not configured, so nothing newer can arrive automatically.
- The 38 newer testimonials entered on 12/11 and 18/11/2026 are in the **tours** reviews table and appear only on the tours `/reviews` page.

**Changes implemented**
- `GET /we-travel/api/v1/site-reviews` returns **one merged list** of admin and Google reviews, sorted by real review date, newest first:
  - Admin reviews are dated by month/year. A Google review from the same month sorts first; undated reviews go last.
  - The admin "manual order" setting is still respected: the admin's order first, then Google newest first.
  - There is no cap.
- Google review cards carry their real Google date, also filled in as `month`/`year`.
- Optional age cut-off `REVIEWS_MAX_AGE_YEARS` (default `0` = off): hides older reviews only if at least 3 newer ones remain. It is off because today it would hide every review on the site.
- Trips carousel: month names follow the site language; "Google review" and "Google user" are translated.
- Tours `/reviews`:
  - Removed the hidden 100-review limit.
  - **Removed 4 fallback "reviews" (d10–d13) that were reworded copies of the real Japan reviews.** This enforces the "do not modify reviews" rule.
- Admin → Content → Reviews shows whether Google is connected, through which API, how many reviews it returned, and the last error.

**Update 03/12: the Tours testimonials on the trips site** (decided after seeing the live page still showing 2020)
- **Why:** the trips reviews table holds only the 4 Japan reviews, so the trips site had nothing newer to show. The 38 Tours testimonials in `tours.reviews` are real customer feedback, 34 of them not already on the trips site.
- **What `GET /site-reviews` now does:**
  - Adds the Tours testimonials as `source: "tours"`: author, plus the tour as the title (e.g. "Architectural Tour Tokyo").
  - **They have no review date**, only the date they were entered. That date orders them and is never displayed (`month`/`year` empty).
  - The 4 Tours copies of the Japan reviews are shown once (the trips copy), and their **author names are copied over**: J. Grimaux, R. Hortiz, M.N. Gillet, J. Patingre.
  - Duplicates are matched on letters and digits only.
- **Switch:** Admin → Company & email settings → Reviews → "Also show the Tours reviews" (`reviews.includeTourReviews`, default on).
- **Result on live data:** 38 cards. The first are Duncan (Tokyo), Sherry (Paris) and Zach (Madrid), all entered 18/11/2026; the 2020 Japan reviews come last.
- **Checks:** 7 new tests pass; the trips About page was rendered against the live rows at 1440 and 390 px with no page errors. Screenshots: `C:\Users\Hirelexa\AppData\Local\Temp\claude\24a45802dd098590\caebe365-df45-423a-a844-1813e4cedb52\scratchpad\tourrev\about-reviews-desktop.png` and `about-reviews-mobile.png` in the same folder.
- **Files:** backend `routers/v1/site_reviews.py`, `site_settings.py`, tests `test_tour_reviews_031226.py` (new), `test_round_2710.py` (setting shape); admin `src/pages/SiteSettingsPage.jsx`.

**Files modified**
- backend: `we_travel_service/app/routers/v1/site_reviews.py`
- trips: `src/components/site/ReviewsSection.tsx`
- tours: `src/routes/reviews.tsx`
- admin: `src/components/TripsReviewsManager.jsx`, `src/lib/api.js` (adds `siteReviewsApi.googleStatus`)
- i18n: trips `reviews.googleReview`, `reviews.googleUser`; tours `reviews.google_total` (EN/ES/FR/PT/CA)

**Database changes:** none.

**APIs modified**
- `GET /site-reviews` (same schema):
  - one merged, sorted list;
  - stable Google ids `google-<16 hex>`;
  - text-less Google ratings and admin duplicates are left out;
  - `lang` translates admin reviews only.
- New staff-only `GET /site-reviews/google-status`.

---

## 1.2 Google Reviews (4 vs 38)

**Root cause of "only 4":**
1. Google is **not configured** in production: `GOOGLE_PLACES_API_KEY` / `GOOGLE_PLACE_ID` are empty and `/summary` returns `source: none`. The 4 reviews shown are the 4 admin rows.
2. Even when configured, the old code made **one** Places request in Google's "most relevant" order, which favours old reviews. Google caps that request at **5** reviews, and the code dropped reviews with no text.

**What Google allows** (checked against Google's documentation):

| API | Reviews returned | Requirements |
|---|---|---|
| Places API (Legacy) | 5 per request, sortable `newest` / `most_relevant`, so up to **10** distinct when merged | API key + Place ID. Cannot be enabled on Cloud projects created after March 2025 |
| Places API (New) | **5**, no sort option | API key + Place ID |
| **Google Business Profile API** | **All reviews** (50 per page, page tokens, total count and average rating) | Google must approve API access; the profile must have been verified for 60+ days; OAuth grant from an owner/manager of the listing |

The 38 itself could not be verified without credentials. All 38 can only come through the Business Profile API.

**Changes implemented** (`utils/google_reviews.py`, rewritten)
- **Business Profile path, tried first when configured:**
  - refreshes the OAuth token (again on a 401) and pages through every review;
  - maps star ratings to 1–5 and uses the review date Google Maps shows;
  - keeps the reviewer's original text;
  - can reuse the CRM Gmail OAuth client.
- **Places path:**
  - Legacy: newest 5 + most relevant 5, merged and de-duplicated (up to 10).
  - If Legacy is refused, it falls back to Places (New): 5 reviews.
- **Shared cache:** one in-memory cache for the list and summary, refreshed every 6 h. On failure it serves the last good copy and pauses Google retries for 10 min; it then falls back to Places, then to admin reviews only.
- **Summary:** `/site-reviews/summary` uses the same source as the list, so the rating and total come from Google when connected (new key `api`).
- **Setup helper:** `python -m backend.we_travel_service.app.utils.google_reviews` prints the status and lists the account/location IDs once a refresh token is set.

**Configuration added** (`config.py`): `GOOGLE_BUSINESS_ACCOUNT_ID`, `GOOGLE_BUSINESS_LOCATION_ID`, `GOOGLE_BUSINESS_REFRESH_TOKEN`, `GOOGLE_BUSINESS_CLIENT_ID`, `GOOGLE_BUSINESS_CLIENT_SECRET`, `REVIEWS_MAX_AGE_YEARS`.

**Files modified:** backend `utils/google_reviews.py`, `routers/v1/site_reviews.py`, `config.py` (Google block only); test `tests_feedback/test_reviews_021226.py` (new).

---

## 1.3 Passport as a dedicated Club benefit

**Issue identified**
- The Passport card on `/club` linked to `/contact#passport`, which had its own Passport form (`inquiryType "Passport Registration"`).
- The external link the client saw comes from three Tours blog posts:
  - `artchitectours-passport-exclusive-benefits` ("Visit this link and complete the form")
  - `artchitectours-20th-anniversary`
  - `artificial-intelligence-heritage-conservation`

  All three point to the old WordPress page `artchitectourstravel.com/passport-artchitectours/`, which has a Caldera form.
- The club form always showed success, even on failure.

**Changes implemented**
- **Trips `/club`:** the Passport is its own block (`#passport`) inside Club Benefits (`#privileges`). It has:
  - an "Included with Club membership" badge and the card text;
  - 3 "how it works" steps;
  - the trips and guided-visits discount tables;
  - a single CTA, **"Join the Club to get your Passport" → `/club#join`** (the membership form).
- **Club form:**
  - The intro says membership includes the Passport, with no separate registration.
  - Success adds a passport line unless the CMS text already mentions it.
  - **409 `club_already_registered`** shows an "already registered" message.
  - Any other failure shows a real error, never a false success.
  - A required privacy-consent checkbox was added (the DB already has a `privacy_consent` column).
  - `language` is the site language instead of a hard-coded "English".
- **Trips `/contact`:** the Passport section and its form are removed. `#passport`, on load or on a later hash change, redirects to `/club#join`.
- **Code guards:** any CMS or menu link to a passport page becomes `/club#join` (`src/lib/clubPassport.ts`, used in `VerticalNav.tsx` and `club.tsx`).
- **Redirects:**
  - Trips: `/passport*`, `/pasaporte*`, `/passeport*` and `/passport-artchitectours` → 301 `/club#join`.
  - Tours: `/passport…` → 301 to the trips club form.
  - The tours blog/CMS link rewriter sends old passport-page links to the club form, so the three blog posts already render correctly before the DB script runs.
- **Admin `ContentPage.jsx`:**
  - "Passport — Club benefit (included with membership)" labels.
  - The `passport` form is marked **Retired**; its data is kept.
  - Contact-page passport sections are labelled "shown on the Club page".
- **Confirmation email:** new admin-editable template `club_application_confirmation` (EN/ES/FR) saying the application will be reviewed within 48 h and the Passport is included. trip-service sends it for club applications; other enquiries keep `contact_confirmation`.
- **Server script** `we_travel_service/scripts/fix_passport_links_021226.py`:
  - dry run by default; `--apply` writes a JSON backup first;
  - rewrites the stored blog/CMS passport links to `{TRIPS_SITE_URL}/club#join`;
  - rewords the passport post's "complete the form" / "Register" sentences.

**Files modified**
- trips: `src/routes/club.tsx`, `src/routes/contact.tsx`, `src/components/site/VerticalNav.tsx`, `src/lib/clubPassport.ts` (new) + test, `src/lib/redirects.ts`, `src/lib/redirects.generated.ts`, `src/routes/llms[.]txt.ts`, `src/lib/api.ts` (`apiFetch` errors keep `status`/`code`/`detail.message`), `audit/MIGRATION-MATRIX.csv`, `audit/scripts/build-matrix.py`
- tours: `src/lib/passport.ts` (new), `src/lib/blog/content.ts`, `src/lib/redirects.ts`
- admin: `src/pages/ContentPage.jsx`, `src/i18n.jsx` (`content.form_retired`, `content.passport_form_retired` in 5 languages)
- backend: `we_travel_service/app/email_registry.py`, `trip-service/app/email_service.py`, `we_travel_service/scripts/fix_passport_links_021226.py` (new)
- i18n trips: `club.passportIncluded`, `passportStep1-3`, `passportCta`, `passportNoSeparate`, `passportImageAlt`, `formPassportNote`, `successPassport`, `alreadyRegistered`, `submitError` (EN/ES/FR)

---

## 1.4 Next Departures

**Live evidence (02/12/2026):** the live page showed 9 trips. Two problems:
- **Helsinki/Aalto was first with "22/08/2026 – 30/08/2026"**, a past departure. A stale `scheduled` departure row (`bf0ea578-…`) sits alongside the real June 2027 edition; the card showed the first departure and the sort used the earliest.
- Copenhagen was let through only by free date text.

Argentina, Argentina+Uruguay (departure now past), Milan (PAST) and all catalogue trips were already excluded. The correct list today has the same 9 trips, with Helsinki on **05/06/2027** in its right place.

**Rule implemented (backend and frontend):**
- A trip is shown only if it has a departure dated **strictly after today in Europe/Madrid**.
- A departure counts if it is a Tour row with status scheduled or confirmed, or a date from the schedule editor. Cancelled departures, invalid dates and estimates do not count.
- The wizard start date counts only when the trip has no departure rows.
- Catalogue and past trips are excluded, as are draft, archived, cancelled and private trips.
- Sorted by next departure, then title.

**Changes implemented**
- **Backend:**
  - New `we_travel_service/app/next_departures.py`. "Today" is computed from `zoneinfo` with a hand-coded EU daylight-saving fallback; `tzdata` was added to `requirements.txt`.
  - `GET /we-travel/api/v1/public/tours?upcoming=true` filters and sorts on the database rows **before** paging.
  - Each item adds `nextDepartureDate` / `nextReturnDate`, and `departures[]` lists only future dates.
  - The default list (no param) is unchanged.
- **Trips site:**
  - `trips.next-departures.tsx` loads `fetchTrips({ upcoming: true })`.
  - Removed the hard-coded slugs, the text-date guessing and the price/date-text tests.
  - Cards show the next departure as DD/MM/YYYY.
  - New empty state.
  - `src/lib/nextDepartures.ts` re-applies the same rule to every response, including the static fallback when the API is down.
- **Caching:** the route is rendered per request (`max-age=0, must-revalidate`) and the backend has no cache, so a departure disappears on its departure day.

**Files modified**
- backend: `routers/v1/public_tours.py`, `next_departures.py` (new), `requirements.txt`; test `tests_feedback/test_next_departures_021226.py` (new)
- trips: `src/routes/trips.next-departures.tsx`, `src/lib/api.ts` (`TripListParams.upcoming`, `toTrip` maps `nextDepartureDate`/`nextReturnDate`), `src/components/site/TripCard.tsx` (type), `src/lib/nextDepartures.ts` (new) + test, `src/components/site/HomeChatbot.tsx` ("next departures" answer uses the same rule), `src/routes/llms[.]txt.ts` (wording)
- i18n: `nextDepartures.empty`, `emptyTrips`, `emptyContact`, `departure` (EN/ES/FR)

**Compatibility:**
- An older frontend with the new backend is unaffected (it never sends the param).
- The new frontend with the old backend still enforces the rule in the browser. Copenhagen-type trips, which have only wizard dates, stay hidden until the backend is deployed. **Deploy the backend first.**

---

## 1.5 Footer

**Changes implemented** (same structure on both sites): the "More info" panel now contains only these:
1. **Call center:** all 7 phone lines plus WhatsApp, each a working `tel:` / `wa.me` link, unchanged, with opening hours. Tours previously showed only 1 number and now shows all 8.
2. **Contact:**
   - The email shown as **`info [at] artchitectours [dot] com`**. It is a button; the `mailto:` is assembled from separate parts only when clicked, so the plain address is in neither the server-rendered HTML nor the JS bundle.
   - Screen readers hear "Email us: info at artchitectours dot com".
   - A "Contact form" link and compact social icons.
3. **Legal line:** © · licence GC-002148 · Legal note.

**Removed:**
- the sales strip and its CTAs;
- the Google badge;
- the SSL/PCI, "Secure checkout", carbon-neutral and "Responsible travel" claims;
- the about / "Headquarters" blurbs, including the **street address**, and the UNICEF partner box;
- "Licensed Architect Guides", "Payment & Invoicing" and the payment badges;
- the featured trips and the tours/services/destinations link lists (already in the main menu);
- the "Licensed International Travel Agency" suffix.

**Layout:** the trips footer bar uses the same 3-column grid as tours, so "Más información" no longer covers the logo at 375 px. The 01/12 tours overlap fix is kept.

**Also:**
- `email` removed from the Organization JSON-LD in both sites' `seo.ts`, otherwise every page would still publish the address in plain text.
- Fixed the tours `/contact` Brazil `tel:` link, which was missing a digit (`+55113958474` → `+551139588474`).

**Files modified**
- trips: `src/components/site/Footer.tsx`, `src/components/site/ObfuscatedEmail.tsx` (new), `src/lib/seo.ts`
- tours: `src/components/site/Footer.tsx`, `src/components/site/ObfuscatedEmail.tsx` (new), `src/lib/seo.ts`, `src/routes/contact.tsx` (Brazil link)
- i18n: trips `footer.contactForm`, `footer.emailUs`; tours `footer.call_center`, `footer.contact_form`, `footer.email_us` (5 languages)

---

## 1.6 Unique and complete database

**Audit summary** (full detail in [DATABASE_AUDIT.md](client-feedback-021226/DATABASE_AUDIT.md)):
- **Size:** 166 tables in the `trip`, `we_travel`, `tours` and `brevo` schemas; 154 FKs; 75 declared unique column sets.
- **Four people stores**, linked only by email or soft ids: `auth.users` (website logins), `we_travel.users` (staff + booking customers), `we_travel.contacts` (CRM), `brevo.contacts` (marketing).
- **No member, passport or stamp table:** a Club application is a `trip.inquiries` row plus a contact tag.
- **Live public data checked for duplicates:** 296 trips, 140 destinations and 371 blog posts, with **0 duplicate Trip IDs, slugs or `wp_post_id`**. One trip has no Trip ID: `417f4d3f-…` "London contemporary architecture".
- **Could not be checked:** inquiries, contacts, users, bookings and payments are admin-only.
- **Redundancies documented, not changed** (risky to merge without the client):
  - form data in both `message`/`extra_fields` and the new columns;
  - `destination` overloaded;
  - language stored three ways;
  - `dob` vs `date_of_birth`;
  - parallel copies of trips, CMS and inquiries across schemas.

**Forms → tables**

| Form | Endpoint | Table(s) |
|---|---|---|
| Club, contact, catalogue budget, chatbot (trips); tours contact | `POST /api/v1/trip/inquiries` | `trip.inquiries` + CRM/Brevo contact (tours falls back to `tours.inquiries`) |
| Newsletter | `POST /api/v1/trip/newsletter` | `trip.newsletter_subscriptions` |
| PDF download | `POST /api/v1/trip/leads/download` | `trip.inquiries` |
| Trip / tour booking | `POST /we-travel/api/v1/public/bookings` | `bookings`, `booking_participants`, `booking_addons`, `users` |
| Make-Your-Own-Trip | `/mot/public/quote`, `/checkout` | `mot_bookings`, `mot_booking_passengers` |

**Database changes and migrations**
- New module `we_travel_service/app/unique_constraints_021226.py`, run at startup from **root `main.py`** (after every `create_all`) and from `we_travel_service/app/app.py`.
- Behaviour:
  - Idempotent.
  - One transaction per statement, with `lock_timeout 5s`.
  - Schema-qualified.
  - **Every rule is checked against the data first. If rows violate it, the rule is skipped with a warning and no row is ever changed.**
  - Not `CONCURRENTLY`: that cannot run inside a transaction, and a failed concurrent build leaves an invalid index.

| Constraint | Rule | Skipped when |
|---|---|---|
| `uq_trip_inquiries_club_email_ci` | One Club application per email, ignoring case and blanks (partial index; other enquiry types may repeat) | an email already has 2+ Club applications |
| `uq_trip_newsletter_email_ci` | One newsletter subscription per email (case-insensitive) | the same email is subscribed in different case |
| `uq_we_travel_trips_trip_ref_ci` | Trip ID unique ignoring case and blanks | two Trip IDs differ only by case |
| `uq_we_travel_users_email_ci` | One account per email | two accounts differ only by email case |
| `uq_we_travel_contacts_email_ci` | One CRM contact per email (contacts without email allowed) | the CRM holds duplicates |
| `uq_brevo_contacts_email_ci` | One marketing contact per email | marketing contacts differ only by case |
| `uq_we_travel_discounts_code_ci` | Discount code unique ignoring case | e.g. "SUMMER" and "summer" both exist |
| `uq_we_travel_payments_idempotency_key` | Provider idempotency key unique | a key is repeated |
| `uq_we_travel_mot_bookings_reference` | MOT booking reference unique | a reference is repeated |
| `booking_participants.booking_id NOT NULL` | Every traveller belongs to a booking | a row has no booking |
| Model drift (75 sets) | UNIQUEs declared in the models but missing in older tables (e.g. `blog_posts.wp_post_id`, `contacts.crm_contact_id`) | duplicates exist (an equivalent index counts as present) |

**Backend rules and validation**
- **Club applications:** `POST /api/v1/trip/inquiries` with inquiryType "Club Membership Application" (any case) or destination "Club Membership". A repeat for the same email returns **409** `{"detail":{"code":"club_already_registered","message":"This email address is already registered for the Architecture Trips Club."}}`.
  - It is checked **before anything is written**: no inquiry, email, CRM/Brevo sync or webhook.
  - A simultaneous duplicate hits the index and gets the same 409, not a 500.
  - Admin edits that would create a second Club application → 409. Edits to pre-existing duplicates are never blocked.
  - Club applicants are tagged `club_applicant` and linked to their contact.
- **Newsletter:** idempotent, always 201 `{"status":"subscribed"}`, one row per email. The welcome email is sent only once.
- **Lookups now ignore case and blanks**, matching the indexes: login, register, invite, public-booking customer, discount codes, Trip ID check, Brevo identity.
- **Integrity races** on contacts and trip slugs return 409 instead of 500.
- **Model fix:** `trip.inquiries.phone` model is nullable, matching the database since 02/11.
- **Frontend validation aligned with column sizes and email normalisation:**
  - trips `book.$slug.tsx`, `MotBookingWizard.tsx`, `travellerRules.ts` (+ tests);
  - tours `TourBookingModal.tsx`;
  - admin `CRMPage.jsx` (trims).

**Files modified**
- backend: `we_travel_service/app/{models,crud,app}.py`, `unique_constraints_021226.py` (new), `routers/v1/public_bookings.py` (customer lookup), `trip-service/app/{main,crud,models}.py`, `brevo_services/app/{identity,crud}.py`, root `main.py`, `scripts/report_duplicates_021226.py` (new), test `tests_feedback/test_unique_db_021226.py` (new)
- trips: `src/routes/book.$slug.tsx`, `src/components/site/MotBookingWizard.tsx`, `src/lib/travellerRules.ts` + test
- tours: `src/components/site/TourBookingModal.tsx`
- admin: `src/pages/CRMPage.jsx`

---

## 7. Tests executed (coordinator, integrated tree)

| Suite | Result |
|---|---|
| Backend `backend/tests_feedback` (pytest) | **220 passed, 0 failed** (origin/main: 129 passed). New: reviews 22, next departures 28, unique DB 21, club email 6, QA fixes 7, tours reviews on trips 7; the template-count test was updated for the new club template |
| DB e2e on embedded Postgres via root `main.app` (Database agent) | fresh DB **49/49**; DB pre-seeded with duplicates **16/16** (11 rules skipped, 0 rows changed, created after merge) |
| Trips `tsc --noEmit` | 29 errors, **same as origin/main**; none in changed code |
| Tours `tsc --noEmit` | 0 errors |
| Admin `vite build` | OK |
| Trips vitest (single files) | `nextDepartures` 27/27; `clubPassport` 5/5; `travellerRules` 18/18; tripTypes 8, api 16, dates 7, tripResolution 4 all passing. Full suite 96/97: `co2Offset.test.ts` fails on main too (unrelated) |
| Playwright — Next Departures (Trips agent) | local backend: 9 cards, ascending, all after 02/12/2026; live backend: 8 correct; empty state OK |
| Playwright — Club (Club agent) | **42/42** at 1280/390: Passport inside `#privileges`; CTA → `#join`; no passport form on /contact; `/contact#passport` and `/passport-artchitectours/` → `/club#join`; 201 success, 409 already registered, 500 error |
| Playwright — Footer (UI agent) | both sites, 375/768/1024/1440, EN/ES/FR, several pages: no overflow, no overlaps, all `tel:` links, no address, no plain email in footer HTML, click → exact `mailto:` |
| Playwright — Reviews (Reviews agent) | live: 4 cards; mocked Google Business Profile (38): 42 cards newest first, "4.9 · 38 avis sur Google" |
| Independent QA | see section 9 |

Screenshots: `C:\Users\Hirelexa\AppData\Local\Temp\claude\24a45802dd098590\caebe365-df45-423a-a844-1813e4cedb52\scratchpad\` → `trips\screenshots\`, `club\shots\`, `ui\before\` + `ui\after*\`, `reviews\`.

## 8. Deploy order

1. **Server, before deploying:** `python backend/we_travel_service/scripts/report_duplicates_021226.py`. Exit code 1 means some unique rules will be skipped; merge the listed rows later.
2. **Deploy the backend** (`tzdata` is new in `requirements.txt`) and restart. The log shows `Unique constraints 02/12: N created, M skipped …`.
3. **Deploy the trips site, then the tours site.** Also redeploy the ES/FR trips projects: they run an older build, with the 2027 copyright and the More-info/Legal overlap.
4. **Server:** `python backend/we_travel_service/scripts/fix_passport_links_021226.py` (dry run), then `--apply`, with `TRIPS_SITE_URL` set.
5. **Data fix:** mark Helsinki's 22/08/2026 departure row (`bf0ea578-…`) completed. Next Departures already ignores it; other listings still show it.

## 9. Independent QA

**Setup:**
- A separate agent re-ran every suite.
- It started the real backend (root `main:app`) on embedded Postgres, seeded with the 44 live trips, 16 edge-case trips and the live reviews.
- It drove both sites in Edge at 375/768/1024/1440.
- It changed no source files.

**Suites**

| Suite | Result |
|---|---|
| Backend | 206/206 |
| Trips `tsc` | 29 = baseline (re-measured on an origin/main worktree) |
| Trips vitest | 27/27, 5/5, 18/18 |
| Tours `tsc` / build | 0 / OK |
| Admin build | OK |

**Startup migrations**
- 1st start: 9 indexes created, 76 present.
- After injecting duplicates: exactly those 3 rules skipped, row counts unchanged, the report script exits 1.
- After merging the duplicates: created.
- 4th start: 0 created, 0 skipped, 85 present.

**API**
- `upcoming=true` returns 14 of 57, all strictly after 02/12 (Madrid), ascending.
- Each edge case is excluded: departs today, ongoing, cancelled, invalid date, catalogue, Past, private, draft, tours-only, no dates.
- The default list is byte-identical to origin/main.
- The Madrid day was used across the IST midnight.

**Reviews:** a fake Business Profile with 38 reviews across 3 pages gave 41 reviews returned (34 Google + 7 admin), newest first, no cap; summary 4.9 / 38; caching works.

**Forms**
- Club repeat (case, padding, tab variants) → 409, one row.
- 12 parallel club submits → 1×201 + 11×409.
- Contact and passport-type enquiries may repeat.
- Newsletter: one row.

**Browser**

| Area | Result |
|---|---|
| Trips | 118/118 |
| Club / contact | 26/27 (the miss is `/book`: PayPal SDK without a client id locally, environment only) |
| Tours | 98/104 (the 6 misses are a dev-only hydration warning in the unchanged `__root.tsx`) |

Spanish build: Passport block, footer and review months in Spanish.

**Verdicts:** 1.3, 1.4, 1.5, 1.6 **VERIFIED**. 1.1 and 1.2 **PARTIALLY VERIFIED**: the code works end to end with a simulated Google, but production has no newer reviews and no Google credentials.

**QA findings and how they were resolved**

| # | Finding | Resolution |
|---|---|---|
| 1 | `/club` loader embedded the whole Contact CMS page, so the plain email was in `/club`'s HTML | **Fixed**: only the 3 passport sections are passed. Re-checked: 0 plain emails in the SSR HTML of `/club`, `/`, `/trips/next-departures` |
| 2 | Reviews refresh held a process-wide lock during Google calls, so requests queued every 6 h | **Fixed**: one thread refreshes, others get the last good copy; requests wait only when nothing is cached (2 new tests) |
| 3 | Club confirmation email detected clubs differently from the 409 rule | **Fixed**: same `is_club_application` predicate (1 new test) |
| 4 | Any integrity error on trip save became "Trip ID or URL already used" | **Fixed**: only unique violations; NOT NULL/FK errors re-raise (4 new tests) |
| 5 | `crm_links.find_contact_by_email` didn't trim, unlike the new contacts index | **Fixed**: `lower(trim(email))` |
| 6 | Club city / interests had no `maxLength` (backend 150 / 500) | **Fixed** |
| 7 | Club error messages showed `info@…` in plain text; `ObfuscatedEmail` comment overstated | **Fixed**: messages use `info [at] artchitectours [dot] com`; comment corrected |
| 8 | Next Departures intro promised "dates and prices" although price is no longer a filter | **Fixed** wording ("confirmed departure dates"), page meta and `llms.txt` |
| pre-existing | Home chatbot "next departures" answer listed past trips | **Fixed**: uses the shared `upcomingDepartures()` rule, shows DD/MM/YYYY, links to the page |
| pre-existing | Live tours Contact CMS Brazil link missing a digit; ES/FR club form labels and footer country names in English; tours /reviews has no review dates | Not code in this round → listed under pending actions. (QA also reported "corrupted characters" in the 4 production reviews: re-checked on 03/12, the API bytes contain no U+FFFD — it was the Windows console's display. Their missing authors are now filled from the Tours copies.) |

## 10. Final summary

**Requirements implemented and verified in this round**

| Item | Result |
|---|---|
| **1.3** Passport | A dedicated Club benefit. Single CTA to the membership form. Separate form and every passport link/redirect removed. Club confirmation email says the Passport is included. |
| **1.4** Next Departures | Backend filter (strictly future, Madrid timezone, cancelled/past/catalogue/invalid excluded), ascending, no hard-coding. Chatbot uses the same rule. |
| **1.5** Footer | Both sites: no address, no commercial text, all call-centre numbers, anti-robot email. JSON-LD email removed. |
| **1.6** Database | 9 planned unique rules + 75 model-declared uniques, all data-checked and skipped safely on duplicates. 409 duplicate-club rule, race-safe. Idempotent newsletter. Case-insensitive lookups. Frontend lengths aligned. |
| **1.1** Reviews | One merged newest-first list, no cap. The recent Tours testimonials lead the trips section (2020 reviews last, now with author names). Fabricated fallback reviews removed. |
| **1.2** Google (code) | Places newest + relevant (up to 10). Full paginated Google Business Profile integration (all 38), live once the client provides credentials. |

**Already implemented and retained**
- The newest-first ordering option for admin reviews.
- The Passport card's CMS fields (`passport_benefit`).
- The 01/12 form-field columns.
- The 25/11 Trip ID uniqueness rule in the API (now also enforced in the database).

**Could not be resolved because of external API or access limits**
- **38 Google reviews:** no Google credentials exist on the server. All reviews are only available through the Google Business Profile API, which needs Google's approval and an OAuth grant from the listing owner. The Places API returns at most 5 (10 with Legacy newest + relevant).
- **Newer trip reviews:** the trips reviews database holds none newer than March 2020, so the trips section now shows the recent Tours testimonials instead (real rows, no invented dates). Nothing was fabricated.
- **Old WordPress passport page:** `artchitectourstravel.com/passport-artchitectours/` and its form stay live until that domain points to the new site or WordPress redirects it.
- **Production-only data** (inquiries, contacts, users, payments) could not be checked for duplicates. The migration skips any rule the data violates.

**Pending actions requiring the client or server access**
1. **Google:**
   - **All reviews:** Business Profile API access (application form + Cloud project), OAuth refresh token from an owner/manager, then `GOOGLE_BUSINESS_ACCOUNT_ID` / `GOOGLE_BUSINESS_LOCATION_ID` / `GOOGLE_BUSINESS_REFRESH_TOKEN`. The client id/secret can be the CRM Gmail client. Run `python -m backend.we_travel_service.app.utils.google_reviews` to list the IDs.
   - **Or 5–10 reviews:** `GOOGLE_PLACES_API_KEY` + `GOOGLE_PLACE_ID`.
2. **Reviews content:**
   - The Tours testimonials now appear on the trips site; the client can turn this off in Admin → Company & email settings → Reviews.
   - Recent trip reviews (Google, WeTravel, TripAdvisor) can still be added in Admin → Content → Reviews.
   - Optionally set `REVIEWS_MAX_AGE_YEARS`.
3. **Server:** `report_duplicates_021226.py` before deploy; `fix_passport_links_021226.py --apply` with `TRIPS_SITE_URL` set; mark Helsinki's 22/08/2026 departure completed; set `VITE_TRIPS_SITE_URL` for the tours redirect target.
4. **Client decisions:**
   - **Passport automation:** club applications get `club_applicant`, but the Brevo "Passport registered" trigger no longer fires, since the separate form is gone. Send the passport on application or on acceptance?
   - **Passport tiers:** "5–6 visits 15%" is lower than "3–4 visits 20%".
   - **"Promotion Passport":** the MOT wizard's name for the institutional access-code field. Rename it so it is not read as a passport sign-up?
   - **Privacy:** the club 409 reveals that an email is already registered (rate-limited, no captcha).
5. **Contact data conflicts to settle:**
   - Phone: +34 93 178 00 20 (admin/emails) vs the site list.
   - WhatsApp line: 602 25 30 53 vs 934 141 572.
   - Address: Trafalgar 10 (sites/JSON-LD) vs Cifuentes 25 (admin).
   - Licence: GC-002148 / 002758 / 002939.
   - Opening hours differ between the trips and tours footers and the CMS.
   - Facebook / YouTube handles.
   - Tours Contact CMS Brazil link `tel:+55113958474` is missing a digit (fix in Admin).
6. **Redeploy** the ES/FR trips projects (they run an older build).
