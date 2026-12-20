import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";

/**
 * 2-column "How it works" section mirroring the reference template:
 * left heading + subtitle + solid button; right vertical steps with circular
 * lime (#a8d946) icon badges connected by a scroll-filled electric lime line.
 */
export function HowItWorksTimeline({
  title,
  subtitle,
  ctaLabel,
  ctaTo,
  steps,
}) {
  const trackRef = useRef(null);
  const [fillPct, setFillPct] = useState(100);

  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    if (prefersReduced) {
      setFillPct(100);
      return;
    }

    let rafId = 0;
    const update = () => {
      const el = trackRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 900;
      const start = vh * 0.82;
      const end = vh * 0.28;
      const raw = (start - rect.top) / (rect.height + (start - end) * 0.4);
      setFillPct(Math.max(0, Math.min(100, raw * 100)));
    };

    const onScroll = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-16">
      <div className="lg:col-span-5">
        <h2 className="text-4xl font-semibold leading-[1.03] tracking-[-0.025em] text-ink sm:text-5xl lg:text-6xl">
          {title}
        </h2>
        <p className="mt-5 max-w-sm text-base leading-6 text-ink-muted">
          {subtitle}{" "}
          <Link to="/login?mode=register" className="font-semibold text-ink underline decoration-accent-lime decoration-2 underline-offset-4 hover:opacity-80">
            Donor &amp; NGO signup
          </Link>
          .
        </p>
        <div className="mt-8">
          <Link to={ctaTo} className="btn-primary rounded-xl px-6 py-3 text-[15px]">
            {ctaLabel}
          </Link>
        </div>
      </div>

      <div ref={trackRef} className="relative lg:col-span-7">
        {/* Vertical base line + scroll-filled electric lime stroke */}
        <div
          aria-hidden="true"
          className="absolute bottom-8 left-6 top-8 w-[2px] -translate-x-1/2 bg-border"
        >
          <div
            className="w-full bg-accent-lime transition-[height] duration-150"
            style={{ height: `${fillPct}%` }}
          />
        </div>

        <ol className="relative space-y-10">
          {steps.map((step) => {
            const Icon = step.icon;
            return (
              <li key={step.number} className="flex items-start gap-6">
                <span className="relative z-10 flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-accent-lime text-neutral-950 shadow-sm ring-4 ring-canvas">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <div className="pt-1">
                  <p className="font-mono text-xs font-medium uppercase tracking-wider text-ink-muted">
                    STEP {step.number}
                  </p>
                  <h3 className="mt-1 text-xl font-semibold tracking-tight text-ink sm:text-2xl">
                    {step.title}
                  </h3>
                  <p className="mt-2 max-w-lg text-[15px] leading-6 text-ink-muted">
                    {step.description}
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}
