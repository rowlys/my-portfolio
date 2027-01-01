"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import Link from "next/link";
import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  type AnimationPlaybackControls,
} from "framer-motion";
import { GamepadIcon, MoonIcon, SunIcon } from "./Icons";

export const HUD_SECTIONS = [
  { id: "about", label: "About" },
  { id: "projects", label: "Projects" },
  { id: "experience", label: "Experience" },
  { id: "stack", label: "Stack" },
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

const THEME_CHANGE_EVENT = "portfolio-theme-change";

function readEffectiveTheme(): "light" | "dark" {
  if (typeof window === "undefined") return "dark";
  const explicit = document.documentElement.dataset.theme;
  if (explicit === "light" || explicit === "dark") return explicit;
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function subscribeTheme(onStoreChange: () => void): () => void {
  const media = window.matchMedia("(prefers-color-scheme: dark)");
  media.addEventListener("change", onStoreChange);
  window.addEventListener(THEME_CHANGE_EVENT, onStoreChange);
  return () => {
    media.removeEventListener("change", onStoreChange);
    window.removeEventListener(THEME_CHANGE_EVENT, onStoreChange);
  };
}

function getServerTheme(): "light" | "dark" {
  return "dark";
}

export function FloatingHud({
  activeSection,
  onSelectSection,
}: {
  activeSection: HudSectionId;
  onSelectSection: (id: HudSectionId) => void;
}) {
  const prefersReducedMotion = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 280,
    damping: 34,
    restDelta: 0.001,
  });

  const theme = useSyncExternalStore(subscribeTheme, readEffectiveTheme, getServerTheme);

  const toggleTheme = useCallback(() => {
    const next = readEffectiveTheme() === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem("portfolio-theme", next);
    } catch {
      // Ignore private-mode storage errors
    }
    window.dispatchEvent(new Event(THEME_CHANGE_EVENT));
  }, []);

  const trackRef = useRef<HTMLDivElement>(null);
  const buttonRefs = useRef<Record<HudSectionId, HTMLButtonElement | null>>({
    about: null,
    projects: null,
    experience: null,
    stack: null,
  });

  const leftMV = useMotionValue(0);
  const rightMV = useMotionValue(0);
  const trackWidthMV = useMotionValue(0);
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

  // Paint-only clip-path inset avoids animating layout width while keeping true pill corners
  const clipPathMV = useTransform([leftMV, rightMV, trackWidthMV], ([l, r, tw]: number[]) => {
    if (tw <= 0) return "inset(0px 100% 0px 0px round 9999px)";
    const leftInset = Math.max(0, l);
    const rightInset = Math.max(0, tw - r);
    return `inset(0px ${rightInset}px 0px ${leftInset}px round 9999px)`;
  });

  // Subtle squash-and-stretch tied to horizontal stretch/compression
  const scaleYMV = useTransform([leftMV, rightMV], ([l, r]: number[]) => {
    const rest = restWidthRef.current;
    if (rest <= 0 || prefersReducedMotion) return 1;
    const width = Math.max(20, r - l);
    const ratio = width / rest;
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
    const track = trackRef.current;
    if (!btn || !track) return null;
    return {
      left: btn.offsetLeft,
      right: btn.offsetLeft + btn.offsetWidth,
      width: btn.offsetWidth,
      trackWidth: track.scrollWidth,
    };
  }, []);

  // Snap immediately on first mount and whenever the container resizes
  useLayoutEffect(() => {
    const syncImmediate = () => {
      const box = measureButton(activeSectionRef.current);
      if (!box) return;
      clearInFlight();
      restWidthRef.current = box.width;
      trackWidthMV.jump(box.trackWidth);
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
    trackWidthMV.jump(target.trackWidth);

    if (prefersReducedMotion) {
      leftMV.jump(target.left);
      rightMV.jump(target.right);
      return;
    }

    const currentLeft = leftMV.get();
    const currentRight = rightMV.get();
    const movingRight = target.left + target.right >= currentLeft + currentRight;

    if (movingRight) {
      rightAnimRef.current = animate(rightMV, target.right, LEADING_SPRING);
      trailingTimerRef.current = window.setTimeout(() => {
        trailingTimerRef.current = null;
        leftAnimRef.current = animate(leftMV, target.left, TRAILING_SPRING);
      }, TRAILING_DELAY_MS);
    } else {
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
  }, [activeSection, clearInFlight, leftMV, measureButton, prefersReducedMotion, rightMV, trackWidthMV]);

  return (
    <>
      {/* Continuous scroll-linked reading hairline (GPU-composited scaleX) */}
      <motion.div
        aria-hidden
        style={{ scaleX: prefersReducedMotion ? scrollYProgress : smoothProgress }}
        className="pointer-events-none fixed inset-x-0 top-0 z-50 h-[2px] origin-left bg-accent"
      />

      <header className="pointer-events-none fixed inset-x-0 top-[max(0.75rem,env(safe-area-inset-top))] z-40 px-2 min-[380px]:px-3 sm:top-5 sm:px-8">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-1.5 min-[380px]:gap-2">
          {/* Main floating navigation capsule */}
          <nav
            aria-label="Page sections"
            className="scrollbar-hide pointer-events-auto min-w-0 overflow-x-auto rounded-full bg-panel/92 p-0.5 shadow-[var(--shadow-hud)] ring-1 ring-foreground/12 backdrop-blur-md min-[380px]:p-1 sm:p-1.5"
          >
            <div ref={trackRef} className="relative flex w-max items-center gap-0 min-[380px]:gap-0.5 sm:gap-1">
              {/* Solid accented liquid capsule indicator (paint-only clip-path, zero layout reflow) */}
              <motion.span
                aria-hidden
                style={{
                  clipPath: clipPathMV,
                  scaleY: scaleYMV,
                  opacity: ready ? 1 : 0,
                }}
                className="pointer-events-none absolute inset-0 bg-accent"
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
                    data-hud-section={section.id}
                    aria-current={isActive ? "location" : undefined}
                    onClick={() => onSelectSection(section.id)}
                    className={`relative z-10 inline-flex min-h-11 cursor-pointer items-center whitespace-nowrap rounded-full px-1.5 py-1.5 text-[11px] font-medium transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent min-[380px]:px-2.5 min-[380px]:text-xs sm:min-h-9 sm:px-4 sm:text-[0.8125rem] [@media(pointer:coarse)]:min-h-11 ${
                      isActive
                        ? "text-background"
                        : "text-foreground-muted hover:text-foreground"
                    }`}
                  >
                    {section.label}
                  </button>
                );
              })}
            </div>
          </nav>

          {/* Right control cluster: Theme toggle + unified Arcade Mode trigger */}
          <div className="pointer-events-auto flex shrink-0 items-center gap-1 min-[380px]:gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
              title={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
              className="inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-full bg-panel/92 text-foreground-muted shadow-[var(--shadow-hud)] ring-1 ring-foreground/12 backdrop-blur-md transition-[color,transform] duration-150 hover:text-foreground hover:ring-accent/60 active:scale-[0.96] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent motion-reduce:transform-none"
            >
              {theme === "light" ? (
                <MoonIcon className="h-4 w-4" />
              ) : (
                <SunIcon className="h-4 w-4" />
              )}
            </button>

            <Link
              href="/arcade"
              aria-label="Gamify — open interactive 3D portfolio"
              className="group/arcade inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-2 rounded-full bg-panel/92 px-2.5 text-xs font-medium text-foreground shadow-[var(--shadow-hud)] ring-1 ring-foreground/12 backdrop-blur-md transition-[color,transform] duration-150 hover:text-accent hover:ring-accent active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent motion-reduce:transform-none min-[440px]:px-3.5 sm:px-4"
            >
              <GamepadIcon className="h-4 w-5 text-accent transition-transform duration-200 group-hover/arcade:-rotate-12 motion-reduce:transform-none" />
              <span className="hidden min-[440px]:inline">Gamify</span>
            </Link>
          </div>
        </div>
      </header>
    </>
  );
}
