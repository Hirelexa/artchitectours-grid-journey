import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { PageFrame } from "@/components/site/PageFrame";
import { login } from "@/lib/auth";

type LoginSearch = { redirect?: string };

export const Route = createFileRoute("/login")({
  validateSearch: (search: Record<string, unknown>): LoginSearch => ({
    redirect: typeof search.redirect === "string" ? search.redirect : undefined,
  }),
  // Transactional account page — no search intent targets it, so it's excluded from indexing
  // rather than given a canonical (see the SEO audit's "utility pages not noindexed" finding).
  head: () => ({ meta: [{ title: "Log in — Artchitectours" }, { name: "robots", content: "noindex, follow" }] }),
  component: LoginPage,
});

const fieldLabelClass = "text-xs tracking-[0.22em] uppercase";
const fieldClass =
  "border border-[var(--ink)] bg-[var(--paper)] px-4 py-3.5 text-[15px] uppercase tracking-[0.05em] focus:outline-none focus:bg-[var(--paleblue)]";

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
      setError(err instanceof Error ? err.message : "Login failed. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <PageFrame>
      <div className="max-w-md mx-auto p-6 md:p-10">
        <div className="text-[11px] tracking-[0.22em] uppercase mb-3">Welcome back</div>
        <h1 className="text-3xl md:text-4xl font-bold uppercase leading-[0.95] mb-8">Log in</h1>

        <form onSubmit={handleSubmit} className="grid gap-4">
          <label className="grid gap-2">
            <span className={fieldLabelClass}>Email *</span>
            <input
              required
              type="email"
              name="email"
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
            {submitting ? "Logging in..." : "Log in"}
          </button>
        </form>

        <p className="mt-6 text-xs tracking-[0.1em] uppercase text-[var(--muted-foreground)]">
          New here?{" "}
          <Link
            to="/register"
            search={{ redirect }}
            className="text-[var(--ink)] font-bold hover:text-[var(--coral)] transition-colors"
          >
            Create an account
          </Link>
        </p>
      </div>
    </PageFrame>
  );
}
