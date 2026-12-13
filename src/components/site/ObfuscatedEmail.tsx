import { Mail } from "lucide-react";
import { tf } from "@/lib/i18n";
import type { EmailParts } from "@/lib/footerContent";

/**
 * Company email with anti-spam formatting (client feedback 02/12 §1.5):
 * shown as "info [at] artchitectours [dot] com". This component never writes
 * the address as one string (server-rendered HTML, DOM or its own code), so
 * scrapers cannot harvest it from the footer. The mailto: link is assembled
 * only when the visitor clicks. Other pages (contact, legal note) still show
 * the plain address and can switch to this component.
 */
const DEFAULT_EMAIL: EmailParts = { user: "info", domain: ["artchitectours"], tld: "com" };

function openMailClient({ user, domain, tld }: EmailParts) {
  const link = document.createElement("a");
  link.href = ["mailto:", user, String.fromCharCode(64), [...domain, tld].join(".")].join("");
  link.click();
}

export function ObfuscatedEmail({
  className = "",
  label,
  email = DEFAULT_EMAIL,
}: {
  className?: string;
  /** Accessible name prefix, e.g. "Email us". */
  label: string;
  /** The address in parts (Admin → Global footer, QA 12/12 batch 2 #6). */
  email?: EmailParts;
}) {
  const user = email.user;
  const domain = email.domain.join(" [dot] ");
  const tld = email.tld;
  return (
    <button
      type="button"
      onClick={() => openMailClient(email)}
      aria-label={tf("pg.a11y.emailSpoken", { label, user, domain, tld })}
      className={`inline-flex items-center gap-2 text-left cursor-pointer ${className}`}
    >
      <Mail className="w-4 h-4 shrink-0 text-[var(--coral)]" aria-hidden="true" />
      <span className="break-words">
        {user} [at] {domain} [dot] {tld}
      </span>
    </button>
  );
}
