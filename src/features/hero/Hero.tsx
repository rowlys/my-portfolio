"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import { GlassesDisc, RadialField } from "./RadialField";
import { NavList } from "./NavList";
import { GlassesCanvas } from "./glasses/GlassesCanvas";
import { RIPPLE_DELAY, RIPPLE_DURATION, ZOOM_NAV_EXIT_DURATION } from "../transitions/menuTiming";
import { useSectionExiting } from "../transitions/sectionExit";
import { useIntroPhase } from "./intro";
import { useIsDesktopLayout } from "@/hooks/useIsDesktopLayout";
import { NAV_ITEMS } from "@/lib/navigation";
import type { Profile } from "@/lib/types";

const STAGE_CLASSES = "pointer-events-none absolute inset-0 z-30 h-full w-full";
const TAG_CLIP = "polygon(0 0, 100% 0, calc(100% - 10px) 100%, 0 100%)";

function isSectionRoute(pathname: string): boolean {
  const segment = pathname.replace(/^\//, "");
  return NAV_ITEMS.some((item) => item.section === segment);
}

function splitName(fullName: string): { first: string; rest: string } {
  const parts = fullName.trim().split(/\s+/);
  if (parts.length <= 1) return { first: fullName, rest: "" };
  return { first: parts[0], rest: parts.slice(1).join(" ") };
}

export function Hero({ profile }: { profile: Profile }) {
  const prefersReducedMotion = useReducedMotion();
  const pathname = usePathname();
  const isActive = isSectionRoute(pathname);
  const isExiting = useSectionExiting();
  const introPhase = useIntroPhase();
  const settled = introPhase === "settled";
  const stageVisible = !isActive || isExiting;
  const isDesktop = useIsDesktopLayout();
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [discShown, setDiscShown] = useState(false);
  const [menuStarted, setMenuStarted] = useState(false);
  const [prevIsActive, setPrevIsActive] = useState(isActive);
  const discStageRef = useRef<HTMLDivElement>(null);
  const discNdcRef = useRef({ x: 0, y: 0, diameterPx: 0 });

  if (isActive !== prevIsActive) {
    setPrevIsActive(isActive);
    if (isActive) {
      setDiscShown(false);
      setMenuStarted(false);
      setHoveredIndex(null);
    }
  }

  // Safety net: if WebGL never renders (fallback glyph), don't lock the disc or menu away.
  useEffect(() => {
    if (!settled || isActive || menuStarted) return;
    const timer = window.setTimeout(() => {
      setDiscShown(true);
      setMenuStarted(true);
    }, 2400);
    return () => window.clearTimeout(timer);
  }, [settled, isActive, menuStarted]);

  const handleLanded = useCallback(() => {
    setDiscShown(true);
  }, []);

  const handleMoveStart = useCallback(() => {
    setDiscShown(true);
    setMenuStarted(true);
  }, []);

  const discVisible =
    introPhase !== "boot" && !isActive && (introPhase !== "settled" || Boolean(prefersReducedMotion) || discShown);
  const menuReady = settled && !isActive && (Boolean(prefersReducedMotion) || menuStarted);
  const { first, rest } = splitName(profile.name);
  const chromeVisible = prefersReducedMotion ? !isActive : menuReady;
  const chromeTransition =
    prefersReducedMotion || !isActive
      ? { duration: 0.45, ease: [0.22, 1, 0.36, 1] as const }
      : { duration: ZOOM_NAV_EXIT_DURATION };

  return (
    <main
      inert={!settled || undefined}
      className="relative flex min-h-dvh flex-col overflow-hidden bg-background text-foreground"
    >
      <RadialField />

      {/* Switch back to sleek scrollable default */}
      <motion.div
        aria-hidden={isActive}
        inert={isActive || undefined}
        className={`absolute right-5 top-5 z-40 sm:right-8 sm:top-8 ${
          isActive ? "pointer-events-none" : ""
        }`}
        initial={false}
        animate={{ opacity: chromeVisible ? 1 : 0, y: chromeVisible ? 0 : -8 }}
        transition={prefersReducedMotion ? { duration: 0 } : chromeTransition}
      >
        <Link
          href="/"
          className="inline-flex min-h-10 items-center gap-2 border border-foreground/25 bg-panel/90 px-3.5 py-2 font-mono text-[11px] font-medium uppercase tracking-[0.18em] text-foreground transition-colors duration-150 hover:border-accent hover:bg-accent hover:text-background focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          <span>Scroll View</span>
        </Link>
      </motion.div>

      {/* Desktop Title-Screen Nameplate (top-left) */}
      <motion.header
        aria-hidden={isActive}
        inert={isActive || undefined}
        className={`hidden md:flex md:flex-col md:items-start absolute left-8 top-8 z-40 select-none ${
          isActive ? "pointer-events-none" : ""
        }`}
        initial={false}
        animate={{ opacity: chromeVisible ? 1 : 0, y: chromeVisible ? 0 : -10 }}
        transition={prefersReducedMotion ? { duration: 0 } : chromeTransition}
      >
        <h1 className="font-display text-[clamp(2rem,3vw,2.75rem)] leading-[0.86] uppercase tracking-[0.04em] text-foreground">
          <span className="block">{first}</span>
          {rest && <span className="block text-foreground/75">{rest}</span>}
        </h1>
        <p
          style={{ clipPath: TAG_CLIP }}
          className="mt-2.5 bg-foreground py-1 pl-2.5 pr-4 font-mono text-[10px] font-medium uppercase tracking-[0.18em] text-background"
        >
          {profile.tagline}
        </p>
      </motion.header>

      {/* Desktop Bottom-Left HUD Quick Links */}
      <motion.footer
        aria-hidden={isActive}
        inert={isActive || undefined}
        className={`hidden md:flex md:flex-col md:gap-2 absolute bottom-8 left-8 z-40 ${
          isActive ? "pointer-events-none" : ""
        }`}
        initial={false}
        animate={{ opacity: chromeVisible ? 1 : 0, y: chromeVisible ? 0 : 10 }}
        transition={prefersReducedMotion ? { duration: 0 } : chromeTransition}
      >
        <div className="flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.2em]">
          {profile.links.map((link, i) => (
            <span key={link.label} className="inline-flex items-center gap-3">
              {i > 0 && (
                <span aria-hidden className="text-foreground/25">
                  /
                </span>
              )}
              <a
                href={link.href}
                target={link.href.startsWith("http") ? "_blank" : undefined}
                rel={link.href.startsWith("http") ? "noreferrer noopener" : undefined}
                className="text-foreground/65 transition-colors duration-150 hover:text-accent focus-visible:text-accent focus-visible:outline-none focus-visible:underline"
              >
                {link.label}
              </a>
            </span>
          ))}
        </div>
      </motion.footer>

      {/* Main Navigation Stage (behind the circular disc so buttons emerge out from under it) */}
      <div className="relative z-10 flex flex-1 flex-col items-center px-5 pb-7 pt-[37vh] sm:px-8 md:pointer-events-none md:absolute md:inset-0 md:p-0">
        {/* Mobile Nameplate (directly under glasses stage) */}
        <motion.header
          aria-hidden={isActive}
          inert={isActive || undefined}
          className={`mb-5 flex w-full max-w-sm flex-col items-center text-center md:hidden ${
            isActive ? "pointer-events-none" : ""
          }`}
          initial={false}
          animate={{ opacity: chromeVisible ? 1 : 0, y: chromeVisible ? 0 : 8 }}
          transition={prefersReducedMotion ? { duration: 0 } : chromeTransition}
        >
          <p className="font-display text-3xl leading-[0.9] uppercase tracking-[0.05em] text-foreground">
            {profile.name}
          </p>
          <p
            style={{ clipPath: TAG_CLIP }}
            className="mt-1.5 bg-foreground py-0.5 pl-2.5 pr-4 font-mono text-[9.5px] uppercase tracking-[0.16em] text-background"
          >
            {profile.tagline}
          </p>
        </motion.header>

        <nav
          aria-label="Main menu"
          className="w-full max-w-sm md:pointer-events-none md:absolute md:left-[30%] md:top-1/2 md:w-auto md:max-w-none"
        >
          <NavList isActive={isActive} ready={menuReady} onHoverChange={setHoveredIndex} />
        </nav>

        {/* Mobile Bottom HUD Quick Links */}
        <motion.footer
          aria-hidden={isActive}
          inert={isActive || undefined}
          className={`mt-auto flex items-center gap-3 pt-6 font-mono text-[10px] uppercase tracking-[0.2em] md:hidden ${
            isActive ? "pointer-events-none" : ""
          }`}
          initial={false}
          animate={{ opacity: chromeVisible ? 1 : 0 }}
          transition={prefersReducedMotion ? { duration: 0 } : chromeTransition}
        >
          {profile.links.map((link, i) => (
            <span key={link.label} className="inline-flex items-center gap-3">
              {i > 0 && (
                <span aria-hidden className="text-foreground/25">
                  /
                </span>
              )}
              <a
                href={link.href}
                target={link.href.startsWith("http") ? "_blank" : undefined}
                rel={link.href.startsWith("http") ? "noreferrer noopener" : undefined}
                className="text-foreground/65 transition-colors duration-150 hover:text-accent focus-visible:text-accent focus-visible:outline-none focus-visible:underline"
              >
                {link.label}
              </a>
            </span>
          ))}
        </motion.footer>
      </div>

      {/* Circular Disc Stage (above buttons, below 3D glasses) */}
      <GlassesDisc show={discVisible} discStageRef={discStageRef} />

      {/* 3D Glasses Stage */}
      <motion.div
        aria-hidden
        className={STAGE_CLASSES}
        animate={{ opacity: prefersReducedMotion || stageVisible ? 1 : 0 }}
        transition={
          prefersReducedMotion || stageVisible
            ? { duration: 0 }
            : { delay: RIPPLE_DELAY + RIPPLE_DURATION, duration: 0 }
        }
      >
        <GlassesCanvas
          active={isActive}
          centered={!isDesktop}
          hoveredIndex={isDesktop && !isActive ? hoveredIndex : null}
          discNdcRef={discNdcRef}
          discStageRef={discStageRef}
          onLanded={handleLanded}
          onMoveStart={handleMoveStart}
        />
      </motion.div>
    </main>
  );
}
