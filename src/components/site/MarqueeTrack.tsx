/**
 * Seamless scrolling ticker text (QA 12/12 #6).
 *
 * The track holds the text twice and the `marquee` keyframes move it by
 * exactly -50%, so the second copy lands where the first started and the loop
 * has no jump. That only holds when the two copies are the whole track — no
 * gap between them and no padding on the track (the old markup had both and
 * jumped ~16 px every loop) — so each copy carries its own trailing separator.
 *
 * Short texts are repeated inside each copy until it is wider than a wide
 * screen; otherwise the second half of the cycle showed an empty bar. The
 * duration grows with the copy so the speed stays the same for any text.
 * `prefers-reduced-motion`: no animation (styles.css).
 */
const SEPARATOR = "\u00a0·\u00a0"; // non-breaking: a flex item drops trailing plain spaces
/** Characters per copy: wider than a 2560 px screen at the site's 0.75 zoom. */
const MIN_COPY_CHARS = 280;
/** The previous speed: about 60 s for the default header text (150 characters). */
const SECONDS_PER_CHAR = 0.4;

/** The text of one copy: trimmed of its own leading / trailing dots, repeated
 *  to fill wide screens, each repeat followed by the separator. */
export function marqueeCopy(text: string, minChars = MIN_COPY_CHARS): string {
  const clean = text.replace(/^[\s·•]+|[\s·•]+$/g, "");
  if (!clean) return "";
  const unit = `${clean}${SEPARATOR}`;
  const repeats = Math.max(1, Math.ceil(minChars / unit.length));
  return unit.repeat(repeats);
}

export function marqueeDurationSeconds(copy: string): number {
  return Math.max(20, Math.round(copy.length * SECONDS_PER_CHAR));
}

export function MarqueeTrack({
  text,
  paused = false,
  className = "",
}: {
  text: string;
  paused?: boolean;
  className?: string;
}) {
  const copy = marqueeCopy(text);
  if (!copy) return null;
  return (
    <>
      {/* Read once by screen readers; the moving copies are decoration. */}
      <span className="sr-only">{text}</span>
      <div
        aria-hidden
        className={`marquee-track ${className}`}
        style={
          paused
            ? { gap: 0, animation: "none" }
            : { gap: 0, animationDuration: `${marqueeDurationSeconds(copy)}s` }
        }
      >
        <span>{copy}</span>
        <span>{copy}</span>
      </div>
    </>
  );
}
