"use client";

export function NavArrowButton({
  direction,
  onClick,
  ariaLabel,
  size = "text-2xl",
}: {
  direction: "left" | "right";
  onClick: () => void;
  ariaLabel: string;
  size?: string;
}) {
  return (
    <button
      type="button"
      aria-label={ariaLabel}
      onClick={onClick}
      className={`inline-flex min-h-11 min-w-11 shrink-0 cursor-pointer items-center justify-center font-display ${size} leading-none text-accent transition-colors duration-150 hover:text-accent-strong focus-visible:text-accent-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent`}
    >
      <span aria-hidden>{direction === "left" ? "<" : ">"}</span>
    </button>
  );
}
