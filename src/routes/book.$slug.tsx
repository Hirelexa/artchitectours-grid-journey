import { useState, useEffect } from "react";
import { createFileRoute, notFound, Link, useNavigate } from "@tanstack/react-router";
import { loadStripe } from "@stripe/stripe-js";
import { Elements, CardElement, useStripe, useElements } from "@stripe/react-stripe-js";
import { PageFrame } from "@/components/site/PageFrame";
import { CTAButton } from "@/components/site/CTAButton";
import { fetchTrip, createBooking, confirmBookingPayment, PublicParticipant, PublicAddon } from "@/lib/api";
import { isLoggedIn, getToken, getUser, sendOtp, verifyOtp } from "@/lib/auth";

const stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY as string);

type BookSearch = { date?: string; tourId?: string };

export const Route = createFileRoute("/book/$slug")({
  validateSearch: (search: Record<string, unknown>): BookSearch => ({
    date: typeof search.date === "string" ? search.date : undefined,
    tourId: typeof search.tourId === "string" ? search.tourId : undefined,
  }),
  loader: async ({ params }) => {
    const trip = await fetchTrip(params.slug);
    if (!trip) throw notFound();
    return trip;
  },
  head: ({ loaderData }) => {
    if (!loaderData) {
      return { meta: [{ title: "Trip not found — Artchitectours" }, { name: "robots", content: "noindex" }] };
    }
    // Checkout flow for a trip that already has its own indexable page (/trips/$slug) — noindexed
    // to avoid thin/duplicate content competing with that page (see routes/login.tsx for the
    // identical rationale on other transactional pages).
    return {
      meta: [
        { title: `Book ${loaderData.destination} — Artchitectours` },
        { name: "description", content: `Reserve your spot on the ${loaderData.destination} architectural trip.` },
        { name: "robots", content: "noindex, follow" },
      ],
    };
  },
  component: BookingPage,
  notFoundComponent: () => (
    <PageFrame><div className="p-10 uppercase tracking-[0.22em]">Trip not found</div></PageFrame>
  ),
});

const FIELD_CLS =
  "border border-[var(--ink)] bg-[var(--paper)] px-3 py-3 text-sm uppercase tracking-[0.05em] focus:outline-none focus:bg-[oklch(0.96_0.004_90)]";
const KICKER = "text-[11px] tracking-[0.22em] uppercase";

type Method = "card" | "bank";

const CARD_ELEMENT_OPTIONS = {
  hidePostalCode: true,
  style: {
    base: {
      fontSize: "14px",
      fontFamily: "inherit",
      color: "var(--ink)",
      "::placeholder": { color: "var(--muted-foreground)" },
    },
    invalid: { color: "#dc2626" },
  },
};

function formatDepartureDate(iso: string) {
  return new Date(iso + "T00:00:00").toLocaleDateString(undefined, { day: "2-digit", month: "long", year: "numeric" });
}

function parseAddon(addonStr: string) {
  const match = addonStr.match(/(.*?)\s*(?:€|\$|£|â‚¬)\s*([\d,.]+)/);
  if (match) {
    return { name: match[1].trim().replace(/[-–—]\s*$/, "").trim(), price: parseFloat(match[2].replace(/,/g, '')) };
  }
  return { name: addonStr, price: 0 };
}

function BookingPage() {
  return (
    <Elements stripe={stripePromise}>
      <BookingForm />
    </Elements>
  );
}

function BookingForm() {
  const trip = Route.useLoaderData();
  const { date: selectedDate, tourId: selectedTourId } = Route.useSearch();
  const navigate = useNavigate();
  const stripe = useStripe();
  const elements = useElements();
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Multi-step Wizard State
  const [step, setStep] = useState(1);
  const [travelers, setTravelers] = useState(1);
  const [paymentAmountType, setPaymentAmountType] = useState<"deposit" | "full">("deposit");
  
  const user = getUser();
  const [participants, setParticipants] = useState<PublicParticipant[]>([
    { firstName: user?.first_name || "", lastName: user?.last_name || "", email: user?.email || "" }
  ]);
  
  // Participant 1 Email Verification State
  const [buyerEmailVerified, setBuyerEmailVerified] = useState<boolean>(false);
  const [buyerOtpSent, setBuyerOtpSent] = useState<boolean>(false);
  const [buyerOtp, setBuyerOtp] = useState<string>("");
  const [otpSending, setOtpSending] = useState<boolean>(false);
  const [otpVerifying, setOtpVerifying] = useState<boolean>(false);
  const [otpMessage, setOtpMessage] = useState<string | null>(null);
  const [otpError, setOtpError] = useState<string | null>(null);

  const [addons, setAddons] = useState<PublicAddon[]>([]);
  const [method, setMethod] = useState<Method>("card");

  // Sync travelers count with participants array
  useEffect(() => {
    setParticipants(prev => {
      const next = [...prev];
      while (next.length < travelers) {
        next.push({ firstName: "", lastName: "", email: "" });
      }
      return next.slice(0, travelers);
    });
  }, [travelers]);

  // Calculations
  const basePriceMatch = trip.price?.match(/[\d,.]+/);
  const basePriceStr = basePriceMatch ? basePriceMatch[0].replace(/,/g, '') : "0";
  const basePrice = parseFloat(basePriceStr) || 0;
  
  const addonsTotal = addons.reduce((sum, a) => sum + ((a.price || 0) * a.quantity), 0);
  const tripTotal = (basePrice * travelers) + addonsTotal;
  const depositAmount = 500 * travelers;
  const amountDue = paymentAmountType === "deposit" ? Math.min(depositAmount, tripTotal) : tripTotal;

  const now = Date.now();
  const departure = trip.departures?.find(
    (d) =>
      new Date(d.date).getTime() >= now &&
      ((selectedTourId && d.tourId === selectedTourId) || (selectedDate && d.date === selectedDate)),
  );

  async function handleSendBuyerOtp() {
    const buyerEmail = participants[0]?.email?.trim();
    if (!buyerEmail) {
      setOtpError("Please enter Participant 1's email address first.");
      return;
    }
    setOtpError(null);
    setOtpMessage(null);
    setOtpSending(true);
    try {
      await sendOtp(buyerEmail);
      setBuyerOtpSent(true);
      setOtpMessage(`Verification code sent to ${buyerEmail}. Please check your inbox.`);
    } catch (err) {
      setOtpError(err instanceof Error ? err.message : "Failed to send verification code.");
    } finally {
      setOtpSending(false);
    }
  }

  async function handleVerifyBuyerOtp() {
    const buyerEmail = participants[0]?.email?.trim();
    if (!buyerEmail) {
      setOtpError("Please enter Participant 1's email address.");
      return;
    }
    if (!buyerOtp.trim()) {
      setOtpError("Please enter the 6-digit verification code.");
      return;
    }
    setOtpError(null);
    setOtpMessage(null);
    setOtpVerifying(true);
    try {
      await verifyOtp(buyerEmail, buyerOtp.trim());
      setBuyerEmailVerified(true);
      setOtpMessage("Email verified successfully!");
    } catch (err) {
      setOtpError(err instanceof Error ? err.message : "Invalid or expired verification code.");
    } finally {
      setOtpVerifying(false);
    }
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    // Step 2 Validation: Check if Participant 1 email is verified
    if (step === 2 && !buyerEmailVerified) {
      setError("Participant 1 (Buyer) must verify their email address before continuing.");
      return;
    }

    if (step < 4) {
      setError(null);
      setStep(step + 1);
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    
    setError(null);
    setSubmitting(true);
    const buyer = participants[0];

    try {
      const booking = await createBooking({
        tripSlug: trip.slug,
        name: `${buyer.firstName} ${buyer.lastName}`,
        email: buyer.email || "",
        phone: buyer.phone || "",
        travelers: travelers,
        paymentMethod: method,
        tourId: departure?.tourId,
        departureDate: departure?.date ?? selectedDate,
        authToken: getToken() ?? undefined,
        participants,
        addons: addons.filter(a => a.quantity > 0),
        paymentAmountType,
      });

      if (method === "card") {
        if (!booking.clientSecret) {
          throw new Error("Card payment couldn't be started for this trip. Please try bank transfer or contact us.");
        }
        if (!stripe || !elements) {
          throw new Error("Payment form is still loading — please try again in a moment.");
        }
        const cardElement = elements.getElement(CardElement);
        if (!cardElement) {
          throw new Error("Card details are missing. Please fill in your card and try again.");
        }
        const { error: stripeError, paymentIntent } = await stripe.confirmCardPayment(booking.clientSecret, {
          payment_method: { card: cardElement, billing_details: { name: `${buyer.firstName} ${buyer.lastName}`, email: buyer.email } },
        });
        if (stripeError) {
          throw new Error(stripeError.message ?? "Card payment failed. Please check your card details.");
        }
        if (paymentIntent?.status !== "succeeded") {
          throw new Error("Payment could not be completed. Please try again.");
        }
        await confirmBookingPayment(paymentIntent.id);
      }

      setSubmitted(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  function updateParticipant(index: number, field: keyof PublicParticipant, value: string) {
    if (index === 0 && field === "email") {
      setBuyerEmailVerified(false);
      setBuyerOtpSent(false);
      setOtpMessage(null);
      setOtpError(null);
    }
    setParticipants(prev => {
      const next = [...prev];
      next[index] = { ...next[index], [field]: value };
      return next;
    });
  }

  function handleAddonQuantity(name: string, price: number, quantity: number) {
    setAddons(prev => {
      const next = prev.filter(a => a.name !== name);
      if (quantity > 0) next.push({ name, price, quantity });
      return next;
    });
  }

  return (
    <PageFrame
      marquee="coral"
      marqueeMessage={`BOOK ${trip.destination.toUpperCase()} · ${trip.dates.toUpperCase()} · SECURE YOUR SPOT · LIMITED GROUP SIZE`}
    >
      <div className="grid grid-cols-1 lg:grid-cols-[1.3fr_1fr] border-b border-[var(--ink)]">
        {/* Booking + payment form */}
        <div className="p-6 md:p-10 border-b lg:border-b-0 lg:border-r border-[var(--ink)]">
          {submitted ? (
            <div className="flex flex-col gap-4 items-start">
              <span className="inline-block w-fit bg-[var(--coral)] text-[var(--paper)] border border-[var(--ink)] px-3 py-1 text-[10px] tracking-[0.22em] uppercase">
                Request received
              </span>
              <h2 className="text-2xl md:text-3xl font-bold uppercase leading-[0.95]">
                Thanks — you're almost booked.
              </h2>
              <p className="text-sm leading-relaxed max-w-md">
                We've received your details for {trip.destination}. Our team will confirm availability
                against the {departure ? formatDepartureDate(departure.date) : trip.dates.toLowerCase()} departure and follow up by email
                {method === "bank"
                  ? " with wire transfer instructions and a booking reference."
                  : " to finalize your secure card payment."}
              </p>
              <div className="flex flex-wrap items-center gap-4 mt-2">
                <CTAButton to="/trips">Browse more trips</CTAButton>
                <Link
                  to="/trips/$slug"
                  params={{ slug: trip.slug }}
                  className="text-[11px] tracking-[0.22em] uppercase hover:underline"
                >
                  Back to {trip.destination}
                </Link>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="grid gap-8">
              
              {/* STEP 1: PACKAGE */}
              {step === 1 && (
                <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                  <div className={KICKER + " mb-4"}>01 / Select Package</div>
                  <div className="grid gap-6">
                    <div className="border border-[var(--ink)] p-4 sm:p-6 bg-[oklch(0.98_0.002_90)]">
                      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-4 border-b border-[var(--ink)] pb-4">
                        <label className="flex items-center gap-3">
                          <span className={KICKER}>Travelers</span>
                          <select 
                            value={travelers} 
                            onChange={e => setTravelers(Number(e.target.value))}
                            className={FIELD_CLS + " py-2 pr-8"}
                          >
                            {[1,2,3,4,5,6,7,8,9,10].map(n => <option key={n} value={n}>{n}</option>)}
                          </select>
                        </label>
                        <div className="text-right">
                          <div className={KICKER}>Total price per person</div>
                          <div className="text-xl font-bold uppercase">€{basePrice.toLocaleString()}</div>
                          <div className="text-xs text-[var(--muted-foreground)]">Deposit per person: €500</div>
                        </div>
                      </div>
                      
                      <div className={KICKER + " mb-4"}>Payment Options</div>
                      <div className="grid gap-3">
                        <label className="flex items-center gap-3 p-3 border border-[var(--ink)] cursor-pointer hover:bg-[oklch(0.96_0.004_90)] transition-colors">
                          <input 
                            type="radio" 
                            name="paymentAmountType" 
                            checked={paymentAmountType === "deposit"} 
                            onChange={() => setPaymentAmountType("deposit")}
                            className="accent-[var(--coral)] w-4 h-4"
                          />
                          <div className="flex-1 text-sm uppercase tracking-[0.05em] font-bold">Pay amount due — €{Math.min(depositAmount, tripTotal).toLocaleString()}</div>
                        </label>
                        <label className="flex items-center gap-3 p-3 border border-[var(--ink)] cursor-pointer hover:bg-[oklch(0.96_0.004_90)] transition-colors">
                          <input 
                            type="radio" 
                            name="paymentAmountType" 
                            checked={paymentAmountType === "full"} 
                            onChange={() => setPaymentAmountType("full")}
                            className="accent-[var(--coral)] w-4 h-4"
                          />
                          <div className="flex-1 text-sm uppercase tracking-[0.05em] font-bold">Pay full amount — €{tripTotal.toLocaleString()}</div>
                        </label>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 2: PARTICIPANTS */}
              {step === 2 && (
                <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                  <div className={KICKER + " mb-4"}>02 / Participant Information</div>
                  <div className="grid gap-8">
                    {participants.map((p, idx) => (
                      <div key={idx} className="border border-[var(--ink)] p-4 sm:p-6 bg-[oklch(0.98_0.002_90)]">
                        <div className={KICKER + " mb-4 pb-2 border-b border-[var(--ink)] flex justify-between items-center"}>
                          <span>{idx === 0 ? "Buyer Information (Participant 1)" : `Participant ${idx + 1}`}</span>
                          {idx === 0 && buyerEmailVerified && (
                            <span className="text-emerald-700 bg-emerald-100 border border-emerald-600 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider">
                              ✓ Email Verified
                            </span>
                          )}
                        </div>
                        <div className="grid gap-4 sm:grid-cols-2">
                          <label className="grid gap-2">
                            <span className={KICKER}>First Name <span className="text-[var(--coral)]">*</span></span>
                            <input required type="text" value={p.firstName} onChange={e => updateParticipant(idx, "firstName", e.target.value)} className={FIELD_CLS} />
                          </label>
                          <label className="grid gap-2">
                            <span className={KICKER}>Last Name <span className="text-[var(--coral)]">*</span></span>
                            <input required type="text" value={p.lastName} onChange={e => updateParticipant(idx, "lastName", e.target.value)} className={FIELD_CLS} />
                          </label>

                          {/* Email Field with Verification for Participant 1 */}
                          <div className="grid gap-2 sm:col-span-2">
                            <span className={KICKER}>
                              Email {idx === 0 ? <span className="text-[var(--coral)]">* (Verification Required)</span> : ""}
                            </span>
                            <div className="flex flex-col sm:flex-row gap-2">
                              <input 
                                required={idx === 0} 
                                type="email" 
                                value={p.email || ""} 
                                onChange={e => updateParticipant(idx, "email", e.target.value)} 
                                className={FIELD_CLS + " flex-1"} 
                                disabled={idx === 0 && buyerEmailVerified}
                              />
                              {idx === 0 && !buyerEmailVerified && (
                                <button
                                  type="button"
                                  onClick={handleSendBuyerOtp}
                                  disabled={otpSending || !p.email?.trim()}
                                  className="btn-coral btn-coral-hover px-4 py-3 text-xs font-bold uppercase tracking-wider disabled:opacity-50 whitespace-nowrap"
                                >
                                  {otpSending ? "Sending..." : buyerOtpSent ? "Resend Code" : "Send Verification Code"}
                                </button>
                              )}
                            </div>

                            {/* Participant 1 OTP Form */}
                            {idx === 0 && !buyerEmailVerified && buyerOtpSent && (
                              <div className="mt-3 p-3 border border-[var(--ink)] bg-[var(--paper)] grid gap-3">
                                <span className={KICKER}>Enter 6-Digit Verification Code</span>
                                <div className="flex gap-2">
                                  <input
                                    type="text"
                                    maxLength={6}
                                    placeholder="123456"
                                    value={buyerOtp}
                                    onChange={e => setBuyerOtp(e.target.value)}
                                    className={FIELD_CLS + " tracking-[0.3em] font-bold text-center flex-1"}
                                  />
                                  <button
                                    type="button"
                                    onClick={handleVerifyBuyerOtp}
                                    disabled={otpVerifying || !buyerOtp.trim()}
                                    className="btn-coral btn-coral-hover px-4 py-3 text-xs font-bold uppercase tracking-wider disabled:opacity-50"
                                  >
                                    {otpVerifying ? "Verifying..." : "Verify Code"}
                                  </button>
                                </div>
                              </div>
                            )}

                            {idx === 0 && otpMessage && (
                              <div className="text-xs text-emerald-700 bg-emerald-50 border border-emerald-600 px-3 py-1.5 mt-1">
                                {otpMessage}
                              </div>
                            )}
                            {idx === 0 && otpError && (
                              <div className="text-xs text-red-600 border border-red-600 px-3 py-1.5 mt-1">
                                {otpError}
                              </div>
                            )}
                          </div>

                          <label className="grid gap-2">
                            <span className={KICKER}>Phone {idx === 0 && <span className="text-[var(--coral)]">*</span>}</span>
                            <input required={idx===0} type="tel" value={p.phone || ""} onChange={e => updateParticipant(idx, "phone", e.target.value)} className={FIELD_CLS} />
                          </label>
                          <label className="grid gap-2">
                            <span className={KICKER}>Date of Birth</span>
                            <input type="date" value={p.dob || ""} onChange={e => updateParticipant(idx, "dob", e.target.value)} className={FIELD_CLS} />
                          </label>
                          <label className="grid gap-2">
                            <span className={KICKER}>VAT / Passport Number</span>
                            <input type="text" value={p.passportNumber || ""} onChange={e => updateParticipant(idx, "passportNumber", e.target.value)} className={FIELD_CLS} />
                          </label>
                          <label className="grid gap-2">
                            <span className={KICKER}>Address</span>
                            <input type="text" value={p.address || ""} onChange={e => updateParticipant(idx, "address", e.target.value)} className={FIELD_CLS} />
                          </label>
                          <label className="grid gap-2 sm:col-span-2">
                            <span className={KICKER}>Notes to Organizer</span>
                            <input type="text" value={p.notes || ""} onChange={e => updateParticipant(idx, "notes", e.target.value)} placeholder="Dietary requirements, special requests..." className={FIELD_CLS} />
                          </label>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* STEP 3: ADD-ONS */}
              {step === 3 && (
                <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                  <div className={KICKER + " mb-4"}>03 / Select Add-ons</div>
                  <div className="grid gap-4">
                    {trip.addons?.map((addonStr, i) => {
                      const { name, price } = parseAddon(addonStr);
                      const currentQ = addons.find(a => a.name === name)?.quantity || 0;
                      return (
                        <div key={i} className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between border border-[var(--ink)] p-4 bg-[oklch(0.98_0.002_90)]">
                          <div className="flex-1">
                            <div className="uppercase tracking-[0.05em] font-bold text-sm">{name}</div>
                            {price > 0 && <div className="text-[var(--muted-foreground)] text-xs mt-1">€{price.toLocaleString()} per unit</div>}
                          </div>
                          <div className="flex items-center gap-3">
                            <span className={KICKER}>Qty</span>
                            <select 
                              value={currentQ}
                              onChange={e => handleAddonQuantity(name, price, Number(e.target.value))}
                              className={FIELD_CLS + " py-2 pr-8 w-20"}
                            >
                              {[...Array(travelers + 1).keys()].map(n => <option key={n} value={n}>{n}</option>)}
                            </select>
                          </div>
                        </div>
                      );
                    })}
                    {(!trip.addons || trip.addons.length === 0) && (
                      <div className="text-sm text-[var(--muted-foreground)] border border-[var(--ink)] p-6 text-center">
                        No add-ons available for this trip.
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* STEP 4: PAYMENT */}
              {step === 4 && (
                <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                  <div className={KICKER + " mb-4"}>04 / Payment method</div>
                  <div className="grid gap-3 mb-6">
                    {(
                      [
                        { id: "card", label: "Credit / Debit Card" },
                        { id: "bank", label: "Bank Transfer" },
                      ] as const
                    ).map((m) => {
                      const active = method === m.id;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setMethod(m.id)}
                          aria-pressed={active}
                          className={
                            "flex items-center justify-between border border-[var(--ink)] px-4 py-3 text-left transition-colors " +
                            (active
                              ? "bg-[var(--ink)] text-[var(--paper)]"
                              : "bg-[var(--paper)] text-[var(--ink)] hover:bg-[oklch(0.97_0.008_235)]")
                          }
                        >
                          <span className="text-sm uppercase font-bold tracking-[0.05em]">{m.label}</span>
                          <span
                            aria-hidden
                            className={
                              "h-3 w-3 rounded-full border " +
                              (active ? "bg-[var(--paper)] border-[var(--paper)]" : "border-[var(--ink)]")
                            }
                          />
                        </button>
                      );
                    })}
                  </div>

                  {method === "card" ? (
                    <div className="grid gap-4">
                      <label className="grid gap-2">
                        <span className={KICKER}>Name on card</span>
                        <input required type="text" name="cardName" autoComplete="cc-name" className={FIELD_CLS} />
                      </label>
                      <label className="grid gap-2">
                        <span className={KICKER}>Card details</span>
                        <div className={FIELD_CLS + " normal-case"}>
                          <CardElement options={CARD_ELEMENT_OPTIONS} />
                        </div>
                      </label>
                    </div>
                  ) : (
                    <div className="grid gap-4">
                      <label className="grid gap-2">
                        <span className={KICKER}>Account holder name</span>
                        <input required type="text" name="bankAccountName" autoComplete="name" className={FIELD_CLS} />
                      </label>
                      <label className="grid gap-2">
                        <span className={KICKER}>IBAN / Account number</span>
                        <input required type="text" name="iban" className={FIELD_CLS} />
                      </label>
                      <div className="grid grid-cols-2 gap-4">
                        <label className="grid gap-2">
                          <span className={KICKER}>SWIFT / BIC</span>
                          <input required type="text" name="swift" className={FIELD_CLS} />
                        </label>
                        <label className="grid gap-2">
                          <span className={KICKER}>Bank name</span>
                          <input required type="text" name="bankName" className={FIELD_CLS} />
                        </label>
                      </div>
                      <p className="text-sm leading-relaxed text-[var(--muted-foreground)]">
                        We'll email wire instructions and a booking reference after you submit. Your spot is
                        held for 48 hours pending transfer confirmation.
                      </p>
                    </div>
                  )}
                </div>
              )}

              {error && (
                <div className="text-sm text-red-600 border border-red-600 px-3 py-2">{error}</div>
              )}

              <div className="flex gap-4 items-center">
                {step > 1 && (
                  <button 
                    type="button" 
                    onClick={() => { setError(null); setStep(step - 1); }}
                    className="border border-[var(--ink)] px-6 py-3 uppercase tracking-[0.05em] text-sm font-bold hover:bg-[oklch(0.97_0.008_235)] transition-colors"
                  >
                    Back
                  </button>
                )}
                <button
                  type="submit"
                  disabled={submitting || (step === 4 && method === "card" && !stripe)}
                  className="btn-coral btn-coral-hover w-fit disabled:opacity-60 text-white bg-[var(--coral)]"
                >
                  {submitting ? "Sending..." : step < 4 ? "Continue" : "Confirm booking"} {!submitting && <span aria-hidden>→</span>}
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Your Booking summary */}
        <div className="sticky top-0 h-fit max-h-screen overflow-y-auto">
          <div className="relative aspect-[4/3] overflow-hidden border-b border-[var(--ink)]">
            <img src={trip.image} alt={trip.destination} className="w-full h-full object-cover" />
          </div>
          <div className="p-6 md:p-10 flex flex-col gap-4 bg-[oklch(0.98_0.002_90)]">
            <Link
              to="/trips/$slug"
              params={{ slug: trip.slug }}
              className="text-[11px] tracking-[0.22em] uppercase hover:underline w-fit"
            >
              ← Back to trip
            </Link>
            
            <div className={KICKER}>Your booking</div>
            <h1 className="text-2xl md:text-3xl font-bold uppercase leading-[0.95]">{trip.destination}</h1>
            
            {departure && (
              <div className="inline-flex items-center gap-2 w-fit bg-[var(--paleblue)] border border-[var(--ink)] px-3 py-1">
                <span className={KICKER}>Departure</span>
                <span className="text-sm font-bold">{formatDepartureDate(departure.date)}</span>
              </div>
            )}

            <div className="flex justify-between items-end border-b border-[var(--ink)] pb-3 mt-4">
              <div className={KICKER}>Travelers x {travelers}</div>
              <div className="text-sm font-bold uppercase">€{(basePrice * travelers).toLocaleString()}</div>
            </div>

            {addons.length > 0 && (
              <div className="flex flex-col gap-2 border-b border-[var(--ink)] pb-3 mt-2">
                <div className={KICKER}>Add-ons</div>
                {addons.map((a, i) => (
                  <div key={i} className="flex justify-between items-start">
                    <div className="text-xs text-[var(--muted-foreground)] max-w-[70%] leading-relaxed">{a.name} (x{a.quantity})</div>
                    <div className="text-xs font-bold">€{((a.price ?? 0) * a.quantity).toLocaleString()}</div>
                  </div>
                ))}
              </div>
            )}

            <div className="flex justify-between items-end border-b border-[var(--ink)] pb-3 mt-2">
              <div className={KICKER}>Trip Total</div>
              <div className="text-xl font-bold uppercase">€{tripTotal.toLocaleString()}</div>
            </div>

            <div className="flex justify-between items-end bg-[var(--ink)] text-[var(--paper)] p-4 mt-2">
              <div className="text-[11px] tracking-[0.22em] uppercase flex items-center gap-2">
                Due at Booking
                <span className="w-4 h-4 rounded-full border border-[var(--paper)] inline-flex items-center justify-center text-[9px]">i</span>
              </div>
              <div className="text-2xl font-bold uppercase">
                €{amountDue.toLocaleString()}
              </div>
            </div>

          </div>
        </div>
      </div>
    </PageFrame>
  );
}
