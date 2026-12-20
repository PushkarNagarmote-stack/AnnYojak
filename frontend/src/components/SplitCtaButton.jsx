import { ArrowDownRight } from "lucide-react";
import { Link } from "react-router-dom";

/**
 * Signature split CTA button: solid text body joined to a square electric lime
 * (#a8d946) arrow box whose diagonal icon rotates -45deg into a right arrow on hover.
 */
export function SplitCtaButton({
  to,
  href,
  onClick,
  children,
  size = "md",
  forceLight = false,
  className = "",
  fullWidthMobile = false,
}) {
  const isLg = size === "lg";
  const bodyHeight = isLg ? "h-12 px-6 text-[15px]" : "h-10 px-4 text-sm";
  const iconBox = isLg ? "h-12 w-12" : "h-10 w-10";
  const iconSize = isLg ? "h-5 w-5" : "h-4 w-4";

  const bodyColors = forceLight
    ? "bg-neutral-950 text-white"
    : "bg-ink text-frame";

  const content = (
    <>
      {/* Underlying lime bridge eliminates sub-pixel seam between halves */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 right-2 left-2 rounded-xl bg-accent-lime"
      />
      <span
        className={`relative z-10 inline-flex flex-1 items-center justify-center rounded-xl font-medium tracking-tight transition-opacity group-hover:opacity-90 ${bodyHeight} ${bodyColors}`}
      >
        {children}
      </span>
      <span
        aria-hidden="true"
        className={`relative z-10 -ml-px inline-flex shrink-0 items-center justify-center rounded-xl bg-accent-lime text-neutral-950 ${iconBox}`}
      >
        <ArrowDownRight
          className={`${iconSize} transition-transform duration-200 group-hover:-rotate-45`}
        />
      </span>
    </>
  );

  const wrapperClass = `group relative inline-flex items-center no-underline ${
    fullWidthMobile ? "w-full sm:w-auto" : ""
  } ${className}`;

  if (to) {
    return (
      <Link to={to} className={wrapperClass}>
        {content}
      </Link>
    );
  }

  if (href) {
    return (
      <a href={href} className={wrapperClass}>
        {content}
      </a>
    );
  }

  return (
    <button type="button" onClick={onClick} className={wrapperClass}>
      {content}
    </button>
  );
}
