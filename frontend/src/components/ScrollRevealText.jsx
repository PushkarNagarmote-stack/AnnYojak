import { useEffect, useRef, useState } from "react";

/**
 * Editorial statement paragraph where words progressively sharpen from dim/blurred
 * to full contrast as the user scrolls through the section (reduced-motion safe).
 */
export function ScrollRevealText({ text, className = "" }) {
  const containerRef = useRef(null);
  const words = text.split(" ");
  const [progress, setProgress] = useState(1);

  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    if (prefersReduced) {
      setProgress(1);
      return;
    }

    let rafId = 0;
    const update = () => {
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 900;
      const start = vh * 0.92;
      const end = vh * 0.3;
      const raw = (start - rect.top) / (start - end);
      setProgress(Math.max(0, Math.min(1, raw)));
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
    <p ref={containerRef} className={className}>
      {words.map((word, idx) => {
        const threshold = idx / Math.max(1, words.length);
        const wordProg = Math.max(0, Math.min(1, (progress - threshold * 0.85) / 0.25));
        const opacity = 0.22 + wordProg * 0.78;
        const blur = (1 - wordProg) * 3;
        return (
          <span
            key={`${word}-${idx}`}
            className="mr-[0.26em] inline-block transition-[opacity,filter] duration-100"
            style={{
              opacity,
              filter: blur > 0.15 ? `blur(${blur.toFixed(1)}px)` : "none",
            }}
          >
            {word}
          </span>
        );
      })}
    </p>
  );
}
