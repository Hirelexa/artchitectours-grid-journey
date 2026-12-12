/**
 * When online booking of a departure closes, and whether a deposit still
 * makes sense — the website's copy of the API rule in
 * backend/we_travel_service/app/booking_window.py (QA 12/12 #4).
 *
 *  - A departure closes `leadDays` before it leaves: closesOn = date − lead.
 *    Booking is still possible ON that day and closed from the day after.
 *    The API sends `bookingClosesOn` on every departure; it is computed here
 *    only for data without it (an older API, static fallback trips).
 *  - "Today" is the calendar day in Europe/Madrid (companyTodayISO), never the
 *    visitor's local date nor UTC — the booking page used the browser's local
 *    date and the API the server's UTC date, so around midnight (or for a
 *    visitor in America) they disagreed by a day.
 *  - Deposit: the balance is due `balanceDueDays` before departure; when that
 *    day is today or past, everything is due now (no deposit option).
 */
import { addDaysISO } from "@/lib/dates";
import { companyTodayISO } from "@/lib/nextDepartures";

type DepartureLike =
  string | { date?: string | null; bookingClosesOn?: string | null } | null | undefined;

function isoDay(value: string | null | undefined): string | null {
  const m = String(value ?? "").match(/^(\d{4}-\d{2}-\d{2})/);
  return m ? m[1] : null;
}

function departureDate(dep: DepartureLike): string | null {
  return isoDay(typeof dep === "string" ? dep : dep?.date);
}

/** Last day online booking is open ("YYYY-MM-DD"), or null when the date is unknown. */
export function bookingClosesOn(dep: DepartureLike, leadDays?: number | null): string | null {
  if (dep && typeof dep === "object" && dep.bookingClosesOn) return isoDay(dep.bookingClosesOn);
  const date = departureDate(dep);
  if (!date) return null;
  const lead = Math.max(0, Math.floor(Number(leadDays) || 0));
  return addDaysISO(date, -lead) || null;
}

export function isBookingClosed(
  dep: DepartureLike,
  leadDays?: number | null,
  today: string = companyTodayISO(),
): boolean {
  const last = bookingClosesOn(dep, leadDays);
  return last !== null && today > last;
}

/** Day the balance of a deposit booking is due, or null. */
export function balanceDueOn(dep: DepartureLike, balanceDueDays?: number | null): string | null {
  const date = departureDate(dep);
  if (!date) return null;
  const days = Math.max(0, Math.floor(Number(balanceDueDays) || 0));
  return addDaysISO(date, -days) || null;
}

/** False when the balance would already be due — then everything is due now. */
export function depositAllowed(
  dep: DepartureLike,
  balanceDueDays?: number | null,
  today: string = companyTodayISO(),
): boolean {
  const due = balanceDueOn(dep, balanceDueDays);
  return due === null || due > today;
}
