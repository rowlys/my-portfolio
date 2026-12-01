"use client";

import { useRef } from "react";
import { motion, useReducedMotion, type Easing } from "framer-motion";
import type { Profile } from "@/lib/types";
import { Halftone, RegMark } from "@/components/ui/Print";
import { ScrollRail } from "@/components/ui/ScrollRail";

const GPA_SCALE = 4.0;
const EASE_OUT_EXPO: Easing = [0.16, 1, 0.3, 1];
const CLASS_CLIP = "polygon(0 0, 100% 0, calc(100% - 10px) 100%, 0 100%)";
const ACTION_WIPE_CLIP = "polygon(0 0, 100% 0, calc(100% - 14px) 100%, 0 100%)";

function splitDisplayName(fullName: string): { first: string; rest: string } {
  const parts = fullName.trim().split(/\s+/);
  if (parts.length <= 1) return { first: fullName.trim(), rest: "" };
  return { first: parts[0], rest: parts.slice(1).join(" ") };
}

function parseClasses(tagline: string): string[] {
  return tagline
    .split("|")
    .map((part) => part.trim())
    .filter(Boolean);
}

function ArrowUpRightIcon({ className = "" }: { className?: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="square"
      strokeLinejoin="miter"
      className={className}
    >
      <path d="M4.5 11.5L11.5 4.5" />
      <path d="M5.5 4.5H11.5V10.5" />
    </svg>
  );
}

function PortraitPlate({ name }: { name: string }) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <motion.figure
      initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={
        prefersReducedMotion
          ? { duration: 0 }
          : { duration: 0.55, delay: 0.08, ease: EASE_OUT_EXPO }
      }
      className="mx-auto w-full max-w-[270px] sm:max-w-[320px] lg:mx-0 lg:max-w-none"
    >
      <div className="relative border-2 border-foreground bg-[#e6dfd0] shadow-[8px_8px_0_var(--accent)] dark:bg-[#1c221d] sm:shadow-[10px_10px_0_var(--accent)]">
        {/* Inner stage */}
        <div className="relative aspect-[4/5] w-full overflow-hidden">
          <Halftone className="inset-0 text-foreground/[0.08] dark:text-foreground/[0.11]" />

          {/* Subtle corner registration ticks */}
          <span
            aria-hidden
            className="pointer-events-none absolute left-3 top-3 z-20 h-3 w-3 border-l-2 border-t-2 border-foreground/45"
          />
          <span
            aria-hidden
            className="pointer-events-none absolute right-3 top-3 z-20 h-3 w-3 border-r-2 border-t-2 border-foreground/45"
          />
          <span
            aria-hidden
            className="pointer-events-none absolute bottom-3 left-3 z-20 h-3 w-3 border-b-2 border-l-2 border-foreground/45"
          />
          <span
            aria-hidden
            className="pointer-events-none absolute bottom-3 right-3 z-20 h-3 w-3 border-b-2 border-r-2 border-foreground/45"
          />

          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/about/portrait.svg"
            alt={`Illustrated self-portrait of ${name}`}
            width={1020}
            height={1900}
            className="relative z-10 h-full w-full scale-[1.02] object-cover object-[50%_6%] select-none"
          />
        </div>
      </div>
    </motion.figure>
  );
}

function GpaGauge({ gpa }: { gpa: number }) {
  const prefersReducedMotion = useReducedMotion();
  const fraction = Math.min(Math.max(gpa / GPA_SCALE, 0), 1);
  const fillPercent = `${(fraction * 100).toFixed(1)}%`;

  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex items-baseline justify-between gap-4">
        <span className="font-mono text-[0.7rem] uppercase tracking-[0.2em] text-foreground/55">
          GPA
        </span>
        <span className="font-mono text-sm font-semibold tabular-nums tracking-[0.06em] text-foreground">
          {gpa.toFixed(2)}
          <span className="text-foreground/45"> / {GPA_SCALE.toFixed(2)}</span>
        </span>
      </div>

      <div
        role="meter"
        aria-label="Grade point average"
        aria-valuemin={0}
        aria-valuemax={GPA_SCALE}
        aria-valuenow={gpa}
        aria-valuetext={`${gpa.toFixed(2)} out of ${GPA_SCALE.toFixed(2)}`}
        className="relative h-3.5 w-full overflow-hidden border border-foreground/30 bg-background-deep p-[2px]"
      >
        <motion.div
          className="h-full bg-accent"
          initial={{ width: prefersReducedMotion ? fillPercent : "0%" }}
          animate={{ width: fillPercent }}
          transition={
            prefersReducedMotion
              ? { duration: 0 }
              : { duration: 0.9, delay: 0.25, ease: EASE_OUT_EXPO }
          }
        />
        {/* Scale quarter ticks (1.0, 2.0, 3.0) */}
        <span aria-hidden className="pointer-events-none absolute inset-y-0 left-1/4 w-px bg-background/70" />
        <span aria-hidden className="pointer-events-none absolute inset-y-0 left-1/2 w-px bg-background/70" />
        <span aria-hidden className="pointer-events-none absolute inset-y-0 left-3/4 w-px bg-background/70" />
      </div>
    </div>
  );
}

function ChannelLinks({ links }: { links: Profile["links"] }) {
  if (links.length === 0) return null;

  return (
    <nav aria-label="Contact and profile links" className="w-full">
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {links.map((link) => {
          const isExternal = link.href.startsWith("http");
          return (
            <li key={link.href}>
              <a
                href={link.href}
                target={isExternal ? "_blank" : undefined}
                rel={isExternal ? "noreferrer" : undefined}
                className="group relative flex min-h-[48px] w-full items-center justify-between overflow-hidden border-2 border-foreground bg-panel px-4 py-3 font-mono text-xs font-medium uppercase tracking-[0.2em] text-foreground transition-colors duration-200 hover:border-accent focus-visible:border-accent focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-accent"
              >
                <span
                  aria-hidden
                  style={{ clipPath: ACTION_WIPE_CLIP }}
                  className="pointer-events-none absolute -inset-y-1 -left-1 -right-4 origin-left scale-x-0 bg-accent transition-transform duration-200 ease-out group-hover:scale-x-100 group-focus-visible:scale-x-100"
                />
                <span className="relative z-10 transition-colors duration-200 group-hover:text-background group-focus-visible:text-background">
                  {link.label}
                </span>
                <ArrowUpRightIcon className="relative z-10 h-4 w-4 text-accent transition-[color,transform] duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-background group-focus-visible:text-background" />
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export function AboutSection({ profile }: { profile: Profile }) {
  const prefersReducedMotion = useReducedMotion();
  const scrollerRef = useRef<HTMLDivElement>(null);
  const { first, rest } = splitDisplayName(profile.name);
  const classes = parseClasses(profile.tagline);

  return (
    <div className="relative flex h-full min-h-0 w-full flex-1 flex-col overflow-hidden bg-background">
      {/* Subtle print atmosphere */}
      <Halftone
        className="right-0 top-14 h-64 w-64 text-foreground/[0.045] [mask-image:radial-gradient(circle_at_top_right,black,transparent_72%)] sm:h-80 sm:w-80"
      />
      <Halftone
        className="bottom-0 left-0 h-56 w-56 text-accent/[0.07] [mask-image:radial-gradient(circle_at_bottom_left,black,transparent_70%)] sm:h-72 sm:w-72"
      />
      <RegMark className="bottom-4 right-5 hidden sm:block" />

      {/* Top HUD bar aligned with SectionOverlay's ← Menu link */}
      <header className="relative z-10 flex h-14 shrink-0 items-center justify-between border-b border-foreground/15 bg-background/95 pl-28 pr-4 sm:h-16 sm:pl-36 sm:pr-8">
        <div className="flex items-center gap-4 border-l border-foreground/15 pl-4 sm:pl-6">
          <h1 className="font-display text-2xl uppercase leading-none tracking-[-0.02em] text-foreground sm:text-4xl">
            About
          </h1>
          <span className="hidden font-mono text-[0.7rem] uppercase tracking-[0.2em] text-foreground/55 sm:inline">
            Character Status
          </span>
        </div>

        <span className="bg-foreground px-2.5 py-1 font-mono text-[0.7rem] uppercase leading-none tracking-[0.18em] text-background">
          {profile.education.program}
        </span>
      </header>

      {/* Main scrollable dossier stage */}
      <div className="relative z-10 flex min-h-0 flex-1 overflow-hidden">
        <div
          ref={scrollerRef}
          className="scroll-sleek h-full w-full overflow-y-auto"
        >
          <div className="mx-auto flex min-h-full w-full max-w-6xl items-center px-5 py-8 sm:px-10 sm:py-10 lg:px-14">
            <div className="grid w-full grid-cols-1 items-center gap-10 lg:grid-cols-[minmax(280px,370px)_1fr] lg:gap-14 xl:gap-16">
              {/* Left: Portrait Plate */}
              <PortraitPlate name={profile.name} />

              {/* Right: Identity, Classes, Bio, Specs, Links */}
              <motion.div
                initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={
                  prefersReducedMotion
                    ? { duration: 0 }
                    : { duration: 0.55, delay: 0.14, ease: EASE_OUT_EXPO }
                }
                className="flex min-w-0 flex-col gap-6 sm:gap-7"
              >
                {/* Monumental Nameplate */}
                <div className="flex flex-col gap-3">
                  <h2 className="flex flex-col">
                    <span className="font-hero-menu text-[clamp(3.25rem,8vw,5.5rem)] font-black uppercase italic leading-[0.84] tracking-[-0.02em] text-foreground">
                      {first}
                    </span>
                    {rest && (
                      <span className="mt-1 font-display text-[clamp(1.75rem,3.6vw,3rem)] uppercase leading-[0.9] tracking-[-0.015em] text-foreground/80">
                        {rest}
                      </span>
                    )}
                  </h2>

                  {/* Class badges */}
                  {classes.length > 0 && (
                    <ul
                      aria-label="Disciplines"
                      className="mt-1 flex flex-wrap items-center gap-2"
                    >
                      {classes.map((role) => (
                        <li
                          key={role}
                          style={{ clipPath: CLASS_CLIP }}
                          className="bg-foreground py-1.5 pl-3 pr-5 font-mono text-[0.7rem] font-medium uppercase leading-none tracking-[0.18em] text-background"
                        >
                          {role}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {/* Bio */}
                <p className="max-w-[58ch] text-pretty font-sans text-base leading-relaxed text-foreground/90 sm:text-[1.0625rem]">
                  {profile.about}
                </p>

                {/* Education & Standing Spec Strip */}
                <div className="grid grid-cols-1 gap-5 border-y border-foreground/15 py-5 sm:grid-cols-[1.25fr_1fr] sm:items-center sm:gap-8">
                  <div className="flex flex-col gap-1">
                    <span className="font-mono text-[0.7rem] uppercase tracking-[0.2em] text-foreground/55">
                      Education
                    </span>
                    <span className="font-sans text-[0.95rem] font-semibold leading-snug text-foreground">
                      {profile.education.program}
                    </span>
                    <span className="font-sans text-sm leading-snug text-foreground/70">
                      {profile.education.school}
                    </span>
                  </div>

                  <GpaGauge gpa={profile.education.gpa} />
                </div>

                {/* Channel links */}
                <ChannelLinks links={profile.links} />
              </motion.div>
            </div>
          </div>
        </div>

        <ScrollRail target={scrollerRef} />
      </div>
    </div>
  );
}
