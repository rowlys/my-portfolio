"use client";

import { useEffect, useState, type RefObject } from "react";

type Metrics = { progress: number; size: number };

/**
 * A thin overlay scrollbar drawn next to a scroll container. The thumb colour
 * shifts from light to deep accent as you move through the content.
 */
export function ScrollRail({ target }: { target: RefObject<HTMLElement | null> }) {
  const [metrics, setMetrics] = useState<Metrics>({ progress: 0, size: 0 });

  useEffect(() => {
    const el = target.current;
    if (!el) return;

    const update = () => {
      const max = el.scrollHeight - el.clientHeight;
      const size = max > 0 ? el.clientHeight / el.scrollHeight : 0;
      const progress = max > 0 ? el.scrollTop / max : 0;
      setMetrics((prev) =>
        prev.size === size && prev.progress === progress ? prev : { progress, size },
      );
    };

    const frame = requestAnimationFrame(update);
    const observer = new ResizeObserver(update);
    observer.observe(el);
    if (el.firstElementChild) observer.observe(el.firstElementChild);
    el.addEventListener("scroll", update, { passive: true });

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      el.removeEventListener("scroll", update);
    };
  }, [target]);

  if (metrics.size <= 0 || metrics.size >= 1) return null;

  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-y-2 right-1.5 w-1 rounded-full bg-foreground/10"
    >
      <div
        className="absolute w-full rounded-full"
        style={{
          height: `${metrics.size * 100}%`,
          top: `${metrics.progress * (1 - metrics.size) * 100}%`,
          background: `color-mix(in oklab, var(--accent), var(--accent-soft) ${Math.round(
            (1 - metrics.progress) * 100,
          )}%)`,
        }}
      />
    </div>
  );
}
