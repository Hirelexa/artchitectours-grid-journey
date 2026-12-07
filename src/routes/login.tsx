import { useState } from "react";
import { privateHead } from "@/lib/seo";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { PageFrame } from "@/components/site/PageFrame";
import { login } from "@/lib/auth";
import { friendlyError } from "@/lib/friendlyError";
import { t } from "@/lib/i18n";

type LoginSearch = { redirect?: string };

export const Route = createFileRoute("/login")({
  validateSearch: (search: Record<string, unknown>): LoginSearch => ({
    redirect: typeof search.redirect === "string" ? search.redirect : undefined,
  }),
  head: () => privateHead(t("fm.login.title", "Log in")),
  component: LoginPage,
});

const fieldLabelClass =
  "text-xs md:text-sm font-bold tracking-[0.14em] uppercase text-[var(--ink)]";
const fieldClass =
  "border border-[var(--ink)] bg-[var(--paper)] px-4 py-3.5 text-[15px] uppercase tracking-[0.05em] text-[var(--ink)] focus:outline-none focus:bg-[var(--paleblue)]";

function LoginPage() {
  const { redirect } = Route.useSearch();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    const form = new FormData(e.currentTarget);
    try {
      await login({
        email: String(form.get("email") ?? ""),
        password: String(form.get("password") ?? ""),
      });
      navigate({ to: redirect || "/trips" });
    } catch (err) {
      setError(friendlyError(err, t("fm.login.failed", "Login failed. Please try again.")));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <PageFrame>
      <div className="max-w-md mx-auto p-6 md:p-10">
        <div className="text-xs md:text-sm font-bold tracking-[0.14em] uppercase text-[var(--ink)]/80 mb-3">
          {t("fm.login.welcome", "Welcome back")}
        </div>
        <h1 className="text-3xl md:text-4xl font-bold uppercase leading-[0.95] mb-8">
          {t("fm.login.title", "Log in")}
        </h1>

        <form onSubmit={handleSubmit} className="grid gap-4">
          <label className="grid gap-2">
            <span className={fieldLabelClass}>{t("fm.f.email", "Email")} *</span>
            <input
              required
              type="email"
              name="email"
              className={fieldClass}
              disabled={submitting}
            />
          </label>
          <label className="grid gap-2">
            <span className={fieldLabelClass}>{t("fm.f.password", "Password")} *</span>
            <input
              required
              type="password"
              name="password"
              className={fieldClass}
              disabled={submitting}
            />
          </label>

          {error && (
            <div className="text-sm text-red-600 border border-red-600 px-3 py-2 font-bold uppercase">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="mt-2 w-full btn-coral btn-coral-hover py-3.5 text-sm font-bold uppercase tracking-[0.18em] disabled:opacity-60 text-[var(--ink)] bg-[var(--coral)] transition-colors hover:opacity-90 cursor-pointer"
          >
            {submitting ? t("fm.login.loggingIn", "Logging in...") : t("fm.login.title", "Log in")}
          </button>
        </form>

        <p className="mt-6 text-xs md:text-sm tracking-[0.1em] uppercase text-[var(--ink)]/80 font-medium">
          {t("fm.login.newHere", "New here?")}{" "}
          <Link
            to="/register"
            search={{ redirect }}
            className="text-[var(--ink)] font-bold hover:text-[var(--coral-ink)] transition-colors"
          >
            {t("fm.login.createAccount", "Create an account")}
          </Link>
        </p>
      </div>
    </PageFrame>
  );
}
