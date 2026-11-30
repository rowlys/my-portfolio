import type { ReactNode } from "react";

export function Halftone({ className = "" }: { className?: string }) {
  return <div aria-hidden className={`pointer-events-none absolute bg-halftone ${className}`} />;
}

export function Sticker({
  children,
  className = "",
  tone = "ink",
}: {
  children: ReactNode;
  className?: string;
  tone?: "ink" | "accent" | "signal";
}) {
  const tones = {
    ink: "border-foreground bg-background text-foreground",
    accent: "border-accent bg-accent text-background",
    signal: "border-signal bg-signal text-background",
  } as const;

  return (
    <span
      className={`inline-flex items-center gap-1.5 border px-2 py-1 font-mono text-[0.7rem] uppercase leading-none tracking-[0.16em] ${tones[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

/** A printer's registration crosshair: the mark that proves the plates line up. */
export function RegMark({ className = "" }: { className?: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      className={`pointer-events-none absolute h-4 w-4 text-foreground/45 ${className}`}
    >
      <circle cx="12" cy="12" r="6" fill="none" stroke="currentColor" strokeWidth="1" />
      <path d="M12 1v22M1 12h22" stroke="currentColor" strokeWidth="1" />
    </svg>
  );
}

/** Flat cut-paper parallelogram used as a collage layer. */
export function Shard({
  className = "",
  tone = "accent",
}: {
  className?: string;
  tone?: "accent" | "signal" | "ink" | "panel";
}) {
  const tones = {
    accent: "bg-accent",
    signal: "bg-signal",
    ink: "bg-foreground",
    panel: "bg-panel",
  } as const;

  return <div aria-hidden className={`pointer-events-none absolute ${tones[tone]} ${className}`} />;
}
