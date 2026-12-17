"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
  type AnimationPlaybackControls,
} from "framer-motion";

export const HUD_SECTIONS = [
  { id: "about", label: "About" },
  { id: "stack", label: "Stack" },
  { id: "experience", label: "Experience" },
  { id: "projects", label: "Projects" },
] as const;

export type HudSectionId = (typeof HUD_SECTIONS)[number]["id"];

const LEADING_SPRING = {
  type: "spring" as const,
  stiffness: 360,
  damping: 34,
  mass: 0.85,
};

const TRAILING_SPRING = {
  type: "spring" as const,
  stiffness: 250,
  damping: 23,
  mass: 0.95,
};

const TRAILING_DELAY_MS = 50;

export function FloatingHud({
  activeSection,
  onSelectSection,
}: {
  activeSection: HudSectionId;
  onSelectSection: (id: HudSectionId) => void;
}) {
  const prefersReducedMotion = useReducedMotion();
  const trackRef = useRef<HTMLDivElement>(null);
  const buttonRefs = useRef<Record<HudSectionId, HTMLButtonElement | null>>({
    about: null,
    stack: null,
    experience: null,
    projects: null,
  });

  const leftMV = useMotionValue(0);
  const rightMV = useMotionValue(0);
  const restWidthRef = useRef(0);
  const activeSectionRef = useRef(activeSection);
  const hasMeasuredRef = useRef(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    activeSectionRef.current = activeSection;
  }, [activeSection]);

  const leftAnimRef = useRef<AnimationPlaybackControls | null>(null);
  const rightAnimRef = useRef<AnimationPlaybackControls | null>(null);
  const trailingTimerRef = useRef<number | null>(null);

  const widthMV = useTransform([leftMV, rightMV], ([l, r]: number[]) => Math.max(20, r - l));

  // Subtle squash-and-stretch tied to horizontal stretch/compression
  const scaleYMV = useTransform(widthMV, (w) => {
    const rest = restWidthRef.current;
    if (rest <= 0 || prefersReducedMotion) return 1;
    const ratio = w / rest;
    const squash = Math.pow(Math.max(0.6, ratio), -0.12);
    return Math.min(1.035, Math.max(0.96, squash));
  });

  const clearInFlight = useCallback(() => {
    if (trailingTimerRef.current !== null) {
      window.clearTimeout(trailingTimerRef.current);
      trailingTimerRef.current = null;
    }
    leftAnimRef.current?.stop();
    rightAnimRef.current?.stop();
  }, []);

  const measureButton = useCallback((id: HudSectionId) => {
    const btn = buttonRefs.current[id];
    if (!btn) return null;
    return {
      left: btn.offsetLeft,
      right: btn.offsetLeft + btn.offsetWidth,
      width: btn.offsetWidth,
    };
  }, []);

  // Snap immediately on first mount and whenever the container resizes
  useLayoutEffect(() => {
    const syncImmediate = () => {
      const box = measureButton(activeSectionRef.current);
      if (!box) return;
      clearInFlight();
      restWidthRef.current = box.width;
      leftMV.jump(box.left);
      rightMV.jump(box.right);
      if (!hasMeasuredRef.current) {
        hasMeasuredRef.current = true;
        setReady(true);
      }
    };

    syncImmediate();

    const track = trackRef.current;
    if (!track) return;
    const observer = new ResizeObserver(syncImmediate);
    observer.observe(track);
    return () => observer.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Fluid leading-first / trailing-squish transition when activeSection changes
  useEffect(() => {
    if (!hasMeasuredRef.current) return;
    const target = measureButton(activeSection);
    if (!target) return;

    clearInFlight();
    restWidthRef.current = target.width;

    if (prefersReducedMotion) {
      leftMV.jump(target.left);
      rightMV.jump(target.right);
      return;
    }

    const currentLeft = leftMV.get();
    const currentRight = rightMV.get();
    const movingRight = target.left + target.right >= currentLeft + currentRight;

    if (movingRight) {
      // Right edge leads and stops crisply; left edge lags behind then squishes into place
      rightAnimRef.current = animate(rightMV, target.right, LEADING_SPRING);
      trailingTimerRef.current = window.setTimeout(() => {
        trailingTimerRef.current = null;
        leftAnimRef.current = animate(leftMV, target.left, TRAILING_SPRING);
      }, TRAILING_DELAY_MS);
    } else {
      // Left edge leads and stops crisply; right edge lags behind then squishes into place
      leftAnimRef.current = animate(leftMV, target.left, LEADING_SPRING);
      trailingTimerRef.current = window.setTimeout(() => {
        trailingTimerRef.current = null;
        rightAnimRef.current = animate(rightMV, target.right, TRAILING_SPRING);
      }, TRAILING_DELAY_MS);
    }

    return () => {
      if (trailingTimerRef.current !== null) {
        window.clearTimeout(trailingTimerRef.current);
        trailingTimerRef.current = null;
      }
    };
  }, [activeSection, clearInFlight, leftMV, measureButton, prefersReducedMotion, rightMV]);

  return (
    <header className="pointer-events-none fixed inset-x-0 top-4 z-40 px-3 sm:top-5 sm:px-6">
      <div className="relative flex items-center justify-between gap-2 sm:justify-center">
        {/* Main floating navigation capsule */}
        <nav
          aria-label="Page sections"
          className="pointer-events-auto rounded-full border border-foreground/12 bg-panel/85 p-1.5 shadow-[0_8px_30px_rgba(0,0,0,0.08)] backdrop-blur-md dark:shadow-[0_10px_32px_rgba(0,0,0,0.45)]"
        >
          <div ref={trackRef} className="relative flex items-center gap-0.5 sm:gap-1">
            {/* Solid accented liquid capsule indicator */}
            <motion.span
              aria-hidden
              style={{
                x: leftMV,
                width: widthMV,
                scaleY: scaleYMV,
                opacity: ready ? 1 : 0,
              }}
              className="pointer-events-none absolute inset-y-0 left-0 rounded-full bg-accent will-change-transform"
            />

            {HUD_SECTIONS.map((section) => {
              const isActive = activeSection === section.id;
              return (
                <button
                  key={section.id}
                  ref={(el) => {
                    buttonRefs.current[section.id] = el;
                  }}
                  type="button"
                  aria-current={isActive ? "true" : undefined}
                  onClick={() => onSelectSection(section.id)}
                  className={`relative z-10 min-h-9 cursor-pointer whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:px-4 sm:text-[0.8125rem] ${
                    isActive
                      ? "text-background"
                      : "text-foreground/70 hover:text-foreground"
                  }`}
                >
                  {section.label}
                </button>
              );
            })}
          </div>
        </nav>

        {/* Top-right switch to the 3D Game Menu */}
        <Link
          href="/arcade"
          className="pointer-events-auto inline-flex min-h-[44px] shrink-0 items-center rounded-full border border-foreground/12 bg-panel/85 px-3.5 text-xs font-medium text-foreground shadow-[0_8px_30px_rgba(0,0,0,0.08)] backdrop-blur-md transition-colors duration-150 hover:border-accent hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent dark:shadow-[0_10px_32px_rgba(0,0,0,0.45)] sm:absolute sm:right-0 sm:min-h-[48px] sm:px-4"
        >
          3D Menu
        </Link>
      </div>
    </header>
  );
}
