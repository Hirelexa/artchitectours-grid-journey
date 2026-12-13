import { describe, expect, it } from "vitest";
import { balanceDueOn, bookingClosesOn, depositAllowed, isBookingClosed } from "./bookingWindow";
import { companyTodayISO } from "./nextDepartures";

// QA 12/12 #4 — the case from the report: Brazil, Inhotim edition, departure
// 21/01/2027, bookings close 90 days before → last day 23/10/2026.
const DEP = { date: "2027-01-21" };

describe("bookingClosesOn", () => {
  it("is the departure minus the lead days", () => {
    expect(bookingClosesOn(DEP, 90)).toBe("2026-10-23");
    expect(bookingClosesOn("2027-01-21T00:00:00Z", 90)).toBe("2026-10-23");
  });

  it("uses the date the API sends when there is one", () => {
    expect(bookingClosesOn({ date: "2027-01-21", bookingClosesOn: "2026-11-01" }, 90)).toBe(
      "2026-11-01",
    );
  });

  it("without a lead time, closes on the departure day itself", () => {
    expect(bookingClosesOn(DEP, 0)).toBe("2027-01-21");
    expect(bookingClosesOn(DEP, null)).toBe("2027-01-21");
  });

  it("is null without a departure date", () => {
    expect(bookingClosesOn(undefined, 90)).toBeNull();
    expect(bookingClosesOn({ date: "" }, 90)).toBeNull();
  });
});

describe("isBookingClosed — same rule as the API (booking_window.py)", () => {
  it("is still open on the closing day and closed from the day after", () => {
    expect(isBookingClosed(DEP, 90, "2026-10-22")).toBe(false);
    expect(isBookingClosed(DEP, 90, "2026-10-23")).toBe(false);
    expect(isBookingClosed(DEP, 90, "2026-10-24")).toBe(true);
    expect(isBookingClosed(DEP, 90, "2026-12-12")).toBe(true);
  });

  it("counts days in Europe/Madrid, not UTC or the visitor's clock", () => {
    // 23:30 UTC on 23/10 is already 24/10 in Madrid (CEST): closed.
    const madrid = companyTodayISO(new Date("2026-10-23T23:30:00Z"));
    expect(madrid).toBe("2026-10-24");
    expect(isBookingClosed(DEP, 90, madrid)).toBe(true);
    // 21:30 UTC on 23/10 is 23:30 in Madrid: the last day, still open.
    expect(isBookingClosed(DEP, 90, companyTodayISO(new Date("2026-10-23T21:30:00Z")))).toBe(false);
  });

  it("never closes a departure without a date", () => {
    expect(isBookingClosed(undefined, 90, "2030-01-01")).toBe(false);
  });
});

describe("deposit only while the balance is not yet due", () => {
  it("balance due date = departure − balance days", () => {
    expect(balanceDueOn(DEP, 30)).toBe("2026-12-22");
  });

  it("allows a deposit until the day before the balance is due", () => {
    expect(depositAllowed(DEP, 30, "2026-12-21")).toBe(true);
    expect(depositAllowed(DEP, 30, "2026-12-22")).toBe(false);
    expect(depositAllowed(DEP, 30, "2027-01-10")).toBe(false);
  });

  it("allows a deposit when the departure is unknown", () => {
    expect(depositAllowed(undefined, 30, "2026-12-22")).toBe(true);
  });
});
