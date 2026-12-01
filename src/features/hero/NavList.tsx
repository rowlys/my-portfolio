"use client";

import { useEffect, useState, type CSSProperties } from "react";
import Link from "next/link";
import { motion, useReducedMotion, type Easing } from "framer-motion";
import { NAV_ITEMS, type Section } from "@/lib/navigation";
import { ZOOM_NAV_EXIT_DURATION } from "../transitions/menuTiming";

const EASE_OUT_EXPO = [0.16, 1, 0.3, 1] as const;
const EXIT_TRANSITION = { duration: ZOOM_NAV_EXIT_DURATION, ease: [0.32, 0, 0.2, 1] as Easing };
const SCRAMBLE_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/#%&*+";
const SCRAMBLE_TICK_MS = 42;
const SCRAMBLE_DURATION_MS = 760;

function ScrambleText({
  text,
  active,
  delayMs,
  prefersReducedMotion,
}: {
  text: string;
  active: boolean;
  delayMs: number;
  prefersReducedMotion: boolean;
}) {
  const [display, setDisplay] = useState(text);

  useEffect(() => {
    if (!active || prefersReducedMotion) return;

    let rafId = 0;
    let startTime = 0;
    let lastTick = -SCRAMBLE_TICK_MS;

    const tick = (now: number) => {
      if (startTime === 0) startTime = now;
      const elapsed = now - startTime;

      if (elapsed >= delayMs + SCRAMBLE_DURATION_MS) {
        setDisplay(text);
        return;
      }

      if (now - lastTick >= SCRAMBLE_TICK_MS) {
        lastTick = now;
        const progress = Math.max(0, (elapsed - delayMs) / SCRAMBLE_DURATION_MS);
        const lockedCount = Math.floor(progress * text.length);
        let next = "";
        for (let i = 0; i < text.length; i++) {
          if (i < lockedCount || text[i] === " ") {
            next += text[i];
          } else {
            next += SCRAMBLE_CHARS[Math.floor(Math.random() * SCRAMBLE_CHARS.length)];
          }
        }
        setDisplay(next);
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [active, delayMs, prefersReducedMotion, text]);

  const shown = active && !prefersReducedMotion ? display : text;

  return (
    <span className="relative inline-block">
      <span className="invisible">{text}</span>
      <span aria-hidden className="absolute inset-0">
        {shown}
      </span>
    </span>
  );
}

/**
 * Right-hand radial arc around the glasses (-28deg to +28deg).
 * Each item fans outward around its left edge so its local +X axis points away
 * from the glasses, while the inner 3D plane tilts the right side toward the viewer.
 */
const FAN_SLOTS = [
  { cos: 0.883, sin: -0.469, rot: "-7.5deg" },
  { cos: 0.988, sin: -0.156, rot: "-2.5deg" },
  { cos: 0.988, sin: 0.156, rot: "2.5deg" },
  { cos: 0.883, sin: 0.469, rot: "7.5deg" },
] as const;

const CLIP_HIDDEN = "inset(-25% 100% -25% -10%)";
const CLIP_VISIBLE = "inset(-25% -20% -25% -10%)";
const RIBBON_CLIP = "polygon(10px 0, 100% 0, calc(100% - 14px) 100%, 0 100%)";

type FanCSSVars = CSSProperties & {
  "--fan-x": string;
  "--fan-y": string;
  "--fan-rot": string;
};

function NavLink({
  label,
  section,
  index,
  ready,
  isActive,
  prefersReducedMotion,
  onHoverChange,
}: {
  label: string;
  section: Section;
  index: number;
  ready: boolean;
  isActive: boolean;
  prefersReducedMotion: boolean;
  onHoverChange?: (index: number | null) => void;
}) {
  const slot = FAN_SLOTS[index] ?? FAN_SLOTS[0];
  const indexCode = String(index + 1).padStart(2, "0");
  const fanStyle: FanCSSVars = {
    "--fan-x": `calc(var(--fan-rx) * ${slot.cos})`,
    "--fan-y": `calc(var(--fan-ry) * ${slot.sin})`,
    "--fan-rot": slot.rot,
  };

  const hiddenState = { opacity: 0, x: -56, clipPath: CLIP_HIDDEN };
  const visibleState = { opacity: 1, x: 0, clipPath: CLIP_VISIBLE };
  // Keep items visible while exiting into a section so the parent ul's exit slide plays cleanly.
  const showItem = prefersReducedMotion || ready || isActive;

  return (
    <li
      style={fanStyle}
      className="w-full md:w-auto md:absolute md:left-0 md:top-0 md:origin-left md:[transform:translate(var(--fan-x),calc(var(--fan-y)-50%))_rotate(var(--fan-rot))]"
    >
      <div className="md:origin-left md:[transform:perspective(620px)_rotateY(-28deg)]">
        <motion.div
          initial={prefersReducedMotion ? visibleState : hiddenState}
          animate={showItem ? visibleState : hiddenState}
          transition={
            prefersReducedMotion || !ready
              ? { duration: 0 }
              : {
                  duration: 0.85,
                  delay: 0.08 + index * 0.09,
                  ease: EASE_OUT_EXPO,
                }
          }
        >
          <Link
            href={`/${section}`}
            aria-label={label}
            aria-controls="section-panel"
            onMouseEnter={() => onHoverChange?.(index)}
            onMouseLeave={() => onHoverChange?.(null)}
            onFocus={() => onHoverChange?.(index)}
            onBlur={() => onHoverChange?.(null)}
            className="group pointer-events-auto relative flex w-full items-center justify-between overflow-hidden border border-foreground/15 bg-panel/80 px-4 py-2.5 backdrop-blur-xs transition-colors duration-200 hover:border-accent focus-visible:border-accent focus-visible:outline-none md:inline-flex md:w-auto md:justify-start md:overflow-visible md:border-0 md:bg-transparent md:px-0 md:py-1 md:backdrop-blur-none"
          >
            {/* Mobile left accent bar */}
            <span
              aria-hidden
              className="absolute inset-y-0 left-0 w-1 bg-accent transition-all duration-200 group-hover:w-full group-focus-visible:w-full md:hidden"
            />

            {/* Desktop slashed chamfered accent ribbon */}
            <span
              aria-hidden
              style={{ clipPath: RIBBON_CLIP }}
              className="hidden md:block pointer-events-none absolute -inset-y-0.5 -left-2.5 -right-6 origin-left scale-x-0 bg-accent transition-transform duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-x-100 group-focus-visible:scale-x-100"
            />

            {/* Desktop hover index prefix */}
            <span
              aria-hidden
              className="hidden md:inline-block relative z-10 mr-2.5 -translate-x-2 font-mono text-[11px] font-semibold tracking-[0.2em] text-background opacity-0 transition-all duration-200 group-hover:translate-x-0 group-hover:opacity-90 group-focus-visible:translate-x-0 group-focus-visible:opacity-90"
            >
              {indexCode}
            </span>

            {/* Label */}
            <span className="relative z-10 inline-block origin-left whitespace-nowrap pl-2 font-hero-menu text-3xl font-black italic leading-[0.88] uppercase tracking-[-0.02em] text-foreground transition-[transform,color] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:text-background group-focus-visible:text-background motion-safe:md:group-hover:translate-x-2.5 motion-safe:md:group-focus-visible:translate-x-2.5 md:pl-0 md:pr-2 md:text-[clamp(3rem,5.6vw,6rem)]">
              <ScrambleText
                text={label}
                active={ready && !isActive}
                delayMs={(0.08 + index * 0.09) * 1000}
                prefersReducedMotion={prefersReducedMotion}
              />
            </span>

            {/* Mobile right index */}
            <span
              aria-hidden
              className="relative z-10 font-mono text-[10px] font-medium tracking-[0.25em] text-foreground/45 transition-colors duration-200 group-hover:text-background/85 group-focus-visible:text-background/85 md:hidden"
            >
              {indexCode}
            </span>

            {/* Focus ring */}
            <span
              aria-hidden
              className="pointer-events-none absolute -inset-x-3 -inset-y-1 rounded-sm opacity-0 ring-2 ring-accent transition-opacity duration-150 group-focus-visible:opacity-100"
            />
          </Link>
        </motion.div>
      </div>
    </li>
  );
}

export function NavList({
  isActive,
  ready,
  onHoverChange,
}: {
  isActive: boolean;
  ready: boolean;
  onHoverChange?: (index: number | null) => void;
}) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const interactive = !isActive && (prefersReducedMotion || ready);

  return (
    <motion.ul
      aria-hidden={!interactive}
      inert={!interactive || undefined}
      style={
        {
          // Circle outer radius is 27vmin + 14px shadow, so anchoring the fan at
          // 32vmin + 24px guarantees a consistent clearance gap at every viewport size.
          "--fan-rx": "calc(32vmin + 24px)",
          "--fan-ry": "calc(31vmin + 16px)",
        } as CSSProperties
      }
      className={`relative flex w-full origin-center flex-col items-stretch gap-y-2.5 sm:gap-y-3 md:block md:h-0 md:w-0 md:origin-left ${
        !interactive ? "pointer-events-none" : ""
      }`}
      animate={{
        x: prefersReducedMotion || !isActive ? "0vw" : "14vw",
        scale: prefersReducedMotion || !isActive ? 1 : 1.05,
        opacity: prefersReducedMotion || !isActive ? 1 : 0,
      }}
      transition={prefersReducedMotion || !isActive ? { duration: 0 } : EXIT_TRANSITION}
    >
      {NAV_ITEMS.map((item, index) => (
        <NavLink
          key={item.section}
          index={index}
          section={item.section}
          label={item.label}
          ready={ready}
          isActive={isActive}
          prefersReducedMotion={prefersReducedMotion}
          onHoverChange={onHoverChange}
        />
      ))}
    </motion.ul>
  );
}
