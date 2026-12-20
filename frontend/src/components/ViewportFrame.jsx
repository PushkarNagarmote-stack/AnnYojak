/**
 * Signature desktop viewport bezel frame inspired by the reference SaaS template:
 * 10px fixed outer frame + 4 concave 50x50px SVG corner fillets (>850px viewports).
 */
function CornerFillet({ className }) {
  return (
    <svg
      width="50"
      height="50"
      viewBox="0 0 50 50"
      fill="none"
      aria-hidden="true"
      className={`pointer-events-none fixed z-[9998] hidden min-[851px]:block ${className}`}
    >
      <path d="M0 0H50C22.3858 0 0 22.3858 0 50V0Z" fill="var(--frame)" />
    </svg>
  );
}

export function ViewportFrame() {
  return (
    <div aria-hidden="true" className="pointer-events-none">
      {/* 10px outer frame strips */}
      <div className="fixed inset-x-0 top-0 z-[9999] hidden h-2.5 bg-frame min-[851px]:block" />
      <div className="fixed inset-x-0 bottom-0 z-[9999] hidden h-2.5 bg-frame min-[851px]:block" />
      <div className="fixed inset-y-0 left-0 z-[9999] hidden w-2.5 bg-frame min-[851px]:block" />
      <div className="fixed inset-y-0 right-0 z-[9999] hidden w-2.5 bg-frame min-[851px]:block" />

      {/* 4 concave rounded inner corner fillets */}
      <CornerFillet className="left-2.5 top-2.5" />
      <CornerFillet className="right-2.5 top-2.5 rotate-90" />
      <CornerFillet className="bottom-2.5 right-2.5 rotate-180" />
      <CornerFillet className="bottom-2.5 left-2.5 -rotate-90" />
    </div>
  );
}
