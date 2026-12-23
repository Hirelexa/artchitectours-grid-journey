/**
 * Small logo space in the footer bar (client request 23/12).
 *
 * Put the file in /public/images and fill in FOOTER_LOGO below; until then the
 * slot shows an empty outlined box so the position and size can be approved.
 * Same slot, same size on the trips site (grid-journey).
 */
const FOOTER_LOGO: { src: string; alt: string; href?: string } = {
  src: "", // e.g. "/images/footer-logo.svg"
  alt: "",
  href: undefined,
};

export function FooterLogoSlot({ className = "" }: { className?: string }) {
  const box = "h-8 md:h-10 w-[72px] md:w-[96px] shrink-0 flex items-center justify-center";
  if (!FOOTER_LOGO.src) {
    return (
      <div
        data-testid="footer-logo-slot"
        aria-hidden="true"
        className={`${box} rounded border border-dashed border-neutral-600 text-[9px] uppercase tracking-wider text-neutral-500 ${className}`}
      >
        Logo
      </div>
    );
  }
  const img = (
    <img src={FOOTER_LOGO.src} alt={FOOTER_LOGO.alt} className="max-h-full max-w-full object-contain" />
  );
  return (
    <div data-testid="footer-logo-slot" className={`${box} ${className}`}>
      {FOOTER_LOGO.href ? (
        <a href={FOOTER_LOGO.href} target="_blank" rel="noopener noreferrer" className="flex h-full w-full items-center justify-center">
          {img}
        </a>
      ) : (
        img
      )}
    </div>
  );
}
