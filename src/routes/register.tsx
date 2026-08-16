import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { PageFrame } from "@/components/site/PageFrame";
import { register, sendOtp } from "@/lib/auth";

type RegisterSearch = { redirect?: string };

export const Route = createFileRoute("/register")({
  validateSearch: (search: Record<string, unknown>): RegisterSearch => ({
    redirect: typeof search.redirect === "string" ? search.redirect : undefined,
  }),
  // Transactional account page — see the identical noindex rationale on routes/login.tsx.
  head: () => ({
    meta: [{ title: "Create an account — Artchitectours" }, { name: "robots", content: "noindex, follow" }],
  }),
  component: RegisterPage,
});

const fieldLabelClass = "text-xs tracking-[0.22em] uppercase";
const fieldClass =
  "border border-[var(--ink)] bg-[var(--paper)] px-4 py-3.5 text-[15px] uppercase tracking-[0.05em] focus:outline-none focus:bg-[var(--paleblue)]";

// Mirrors auth-service's UserRegisterSchema password rule exactly (min 8
// chars, at least one uppercase, one lowercase, one digit) so the form fails
// fast client-side with the same rule the backend will otherwise 422 on.
function passwordIssue(password: string): string | null {
  if (password.length < 8) return "Password must be at least 8 characters long";
  if (!/[A-Z]/.test(password)) return "Password must contain at least one uppercase letter";
  if (!/[a-z]/.test(password)) return "Password must contain at least one lowercase letter";
  if (!/[0-9]/.test(password)) return "Password must contain at least one digit";
  return null;
}

function RegisterPage() {
  const { redirect } = Route.useSearch();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  
  // Step: "details" -> "otp"
  const [step, setStep] = useState<"details" | "otp">("details");
  
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [otp, setOtp] = useState("");

  async function handleSendOtp(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setInfoMessage(null);

    if (password !== confirmPassword) {
      setError("Passwords do not match. Please ensure both password fields are identical.");
      return;
    }

    const issue = passwordIssue(password);
    if (issue) {
      setError(issue);
      return;
    }

    setSubmitting(true);
    try {
      await sendOtp(email);
      setStep("otp");
      setInfoMessage(`Verification code sent to ${email}. Please check your inbox.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to send verification code.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleVerifyAndRegister(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setInfoMessage(null);

    if (!otp.trim()) {
      setError("Please enter the verification code sent to your email.");
      return;
    }

    setSubmitting(true);
    try {
      await register({
        email,
        password,
        first_name: firstName,
        last_name: lastName,
        otp: otp.trim(),
      });
      navigate({ to: redirect || "/trips" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Registration failed. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <PageFrame>
      <div className="max-w-md mx-auto p-6 md:p-10">
        <div className="text-[11px] tracking-[0.22em] uppercase mb-3">Trip Registration</div>
        <h1 className="text-3xl md:text-4xl font-bold uppercase leading-[0.95] mb-2">
          Create an account
        </h1>
        <p className="text-sm leading-relaxed max-w-sm mb-8 text-[var(--muted-foreground)]">
          You'll need an account to register for a trip — it only takes a minute.
        </p>

        {step === "details" ? (
          <form onSubmit={handleSendOtp} className="grid gap-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="grid gap-2">
                <span className={fieldLabelClass}>First name *</span>
                <input
                  required
                  type="text"
                  name="first_name"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  className={fieldClass}
                  disabled={submitting}
                />
              </label>
              <label className="grid gap-2">
                <span className={fieldLabelClass}>Last name *</span>
                <input
                  required
                  type="text"
                  name="last_name"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  className={fieldClass}
                  disabled={submitting}
                />
              </label>
            </div>
            <label className="grid gap-2">
              <span className={fieldLabelClass}>Email *</span>
              <input
                required
                type="email"
                name="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={fieldClass}
                disabled={submitting}
              />
            </label>
            <label className="grid gap-2">
              <span className={fieldLabelClass}>Password *</span>
              <input
                required
                type="password"
                name="password"
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={fieldClass}
                disabled={submitting}
              />
              <span className="text-[10px] tracking-[0.05em] normal-case text-[var(--muted-foreground)]">
                At least 8 characters, with an uppercase letter, a lowercase letter, and a digit.
              </span>
            </label>
            <label className="grid gap-2">
              <span className={fieldLabelClass}>Confirm Password *</span>
              <input
                required
                type="password"
                name="confirm_password"
                minLength={8}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className={fieldClass}
                disabled={submitting}
              />
            </label>

            {error && (
              <div className="text-sm text-red-600 border border-red-600 px-3 py-2">{error}</div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="mt-2 w-full btn-coral btn-coral-hover py-3.5 text-xs font-bold uppercase tracking-[0.22em] disabled:opacity-60 text-white bg-[var(--coral)] transition-colors hover:opacity-90"
            >
              {submitting ? "Sending Verification Code..." : "Send Verification Code"}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyAndRegister} className="grid gap-4">
            {infoMessage && (
              <div className="text-sm text-emerald-700 bg-emerald-50 border border-emerald-600 px-3 py-2">
                {infoMessage}
              </div>
            )}

            <label className="grid gap-2">
              <span className={fieldLabelClass}>Enter 6-Digit Verification Code *</span>
              <input
                required
                type="text"
                name="otp"
                maxLength={6}
                placeholder="123456"
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                className={fieldClass + " tracking-[0.3em] font-bold text-lg text-center"}
                disabled={submitting}
                autoFocus
              />
            </label>

            {error && (
              <div className="text-sm text-red-600 border border-red-600 px-3 py-2">{error}</div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="mt-2 w-full btn-coral btn-coral-hover py-3.5 text-xs font-bold uppercase tracking-[0.22em] disabled:opacity-60 text-white bg-[var(--coral)] transition-colors hover:opacity-90"
            >
              {submitting ? "Verifying..." : "Verify & Create Account"}
            </button>

            <div className="flex justify-between text-xs uppercase tracking-[0.1em] mt-2">
              <button
                type="button"
                onClick={() => setStep("details")}
                className="hover:underline text-[var(--muted-foreground)]"
              >
                ← Edit details
              </button>
              <button
                type="button"
                onClick={handleSendOtp}
                disabled={submitting}
                className="hover:underline text-[var(--coral)] font-bold"
              >
                Resend Code
              </button>
            </div>
          </form>
        )}

        <p className="mt-6 text-xs tracking-[0.1em] uppercase text-[var(--muted-foreground)]">
          Already have an account?{" "}
          <Link
            to="/login"
            search={{ redirect }}
            className="text-[var(--ink)] font-bold hover:text-[var(--coral)] transition-colors"
          >
            Log in
          </Link>
        </p>
      </div>
    </PageFrame>
  );
}
