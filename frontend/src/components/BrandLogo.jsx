export function BrandLogo({ size = "md", inverse = false, darkOnLime = false, showTagline = false, hideWordmarkOnCompact = false }) {
  const sizes = {
    sm: { dot: "h-6 w-6", svg: "h-3.5 w-3.5", title: "text-[15px]" },
    md: { dot: "h-7 w-7", svg: "h-4 w-4", title: "text-[17px]" },
    lg: { dot: "h-9 w-9", svg: "h-5 w-5", title: "text-xl" },
  };
  const s = sizes[size] || sizes.md;

  const badgeTone = darkOnLime
    ? "bg-neutral-950 text-accent-lime"
    : inverse
      ? "bg-accent-lime text-neutral-950"
      : "bg-ink text-frame";

  const titleTone = darkOnLime
    ? "text-neutral-950"
    : inverse
      ? "text-white"
      : "text-ink";

  const taglineTone = darkOnLime
    ? "text-neutral-900/70"
    : inverse
      ? "text-neutral-300"
      : "text-ink-muted";

  return (
    <span className="inline-flex items-center gap-2.5">
      <span
        className={`inline-flex shrink-0 items-center justify-center rounded-full ${s.dot} ${badgeTone}`}
        aria-hidden="true"
      >
        <svg viewBox="0 0 24 24" fill="none" className={s.svg}>
          <path
            d="M5 13.5C5 17.3 8.13 19.5 12 19.5s7-2.2 7-6H5Z"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M12.2 10.7c0-2.9 2-5.2 5-5.7-.2 3-2.2 5.4-5 5.7Z"
            fill={darkOnLime || inverse ? "currentColor" : "#a8d946"}
          />
        </svg>
      </span>
      <span className={`flex flex-col leading-tight ${hideWordmarkOnCompact ? "hidden min-[1201px]:flex max-[850px]:flex" : ""}`}>
        <span className={`font-semibold tracking-tight ${s.title} ${titleTone}`}>
          AnnYojak
        </span>
        {showTagline && (
          <span className={`text-[11px] font-medium ${taglineTone}`}>
            Rescuing Food. Connecting Communities.
          </span>
        )}
      </span>
    </span>
  );
}
