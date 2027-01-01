"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion, type Easing } from "framer-motion";
import type { SkillCategory } from "@/lib/types";
import { Halftone, RegMark } from "@/components/ui/Print";

const EASE_OUT_EXPO: Easing = [0.16, 1, 0.3, 1];
const TAB_CLIP = "polygon(0 0, 100% 0, calc(100% - 10px) 100%, 0 100%)";

type BookTone = "stone" | "ink" | "paper" | "accent";

type BookSpec = {
  heightPx: number;
  widthPx: number;
  stackWidthPct: number;
  stackOffsetPx: number;
  tone: BookTone;
  bandStyle: "double" | "block" | "frame";
};

const TONES: readonly BookTone[] = ["stone", "ink", "paper", "accent"];
const BAND_STYLES: readonly BookSpec["bandStyle"][] = ["double", "block", "frame"];
const HEIGHT_STEPS = [356, 316, 380, 332, 368, 308, 344, 374, 326] as const;
const WIDTH_STEPS = [74, 66, 84, 70, 78, 64, 76, 82, 68] as const;
const STACK_WIDTH_STEPS = [96, 90, 100, 92, 98, 88, 95, 99, 91] as const;
const STACK_OFFSET_STEPS = [-4, 6, 0, -6, 4, -2, 5, -5, 2] as const;

function hashString(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return Math.abs(hash);
}

/** Deterministic physical book proportions & binding palette from skill name + slot. */
function bookSpecFor(skill: string, index: number, shelfCount: number): BookSpec {
  const hash = hashString(skill);
  const tone = TONES[(index + (hash % 2)) % TONES.length];
  // Give shorter shelves (e.g. 5 volumes) slightly thicker spines so they command the bay.
  const widthBoost = shelfCount <= 5 ? 12 : shelfCount <= 7 ? 6 : 0;
  const heightPx = HEIGHT_STEPS[(hash + index * 3) % HEIGHT_STEPS.length];
  const widthPx = WIDTH_STEPS[(hash + index * 5) % WIDTH_STEPS.length] + widthBoost;
  const stackWidthPct = STACK_WIDTH_STEPS[(hash + index * 2) % STACK_WIDTH_STEPS.length];
  const stackOffsetPx = STACK_OFFSET_STEPS[(hash + index * 3) % STACK_OFFSET_STEPS.length];
  const bandStyle = BAND_STYLES[(hash + index) % BAND_STYLES.length];
  return { heightPx, widthPx, stackWidthPct, stackOffsetPx, tone, bandStyle };
}

function monogramFor(skill: string): string {
  const words = skill
    .replace(/[^A-Za-z0-9#+ ]/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (words.length >= 2) {
    return `${words[0][0]}${words[1][0]}`.toUpperCase();
  }
  const single = words[0] ?? skill.trim();
  return single.slice(0, 2).toUpperCase();
}

const TONE_CLASSES: Record<
  BookTone,
  {
    spine: string;
    cover: string;
    band: string;
    subtext: string;
    body: string;
    well: string;
  }
> = {
  stone: {
    spine: "bg-[#e6dfd0] text-foreground border-foreground dark:bg-[#1c221d]",
    cover: "bg-[#e6dfd0] text-foreground border-foreground dark:bg-[#1c221d]",
    band: "bg-foreground/75",
    subtext: "text-foreground/60",
    body: "text-foreground/80",
    well: "bg-background/80 border-foreground/25 text-foreground",
  },
  ink: {
    spine: "bg-foreground text-background border-foreground",
    cover: "bg-foreground text-background border-foreground",
    band: "bg-accent",
    subtext: "text-background/65",
    body: "text-background/85",
    well: "bg-background/10 border-background/25 text-background",
  },
  paper: {
    spine: "bg-panel text-foreground border-foreground",
    cover: "bg-panel text-foreground border-foreground",
    band: "bg-accent",
    subtext: "text-foreground/55",
    body: "text-foreground/80",
    well: "bg-[#e6dfd0]/70 border-foreground/20 text-foreground dark:bg-[#1c221d]",
  },
  accent: {
    spine: "bg-accent text-background border-foreground",
    cover: "bg-accent text-background border-foreground",
    band: "bg-background/80",
    subtext: "text-background/80",
    body: "text-background/95",
    well: "bg-background/15 border-background/30 text-background",
  },
};

const shelfVariants = {
  enter: (direction: number) => ({
    x: direction >= 0 ? "58%" : "-58%",
    opacity: 0,
  }),
  center: {
    x: "0%",
    opacity: 1,
  },
  exit: (direction: number) => ({
    x: direction >= 0 ? "-58%" : "58%",
    opacity: 0,
  }),
};

const bookCardVariants = {
  enter: {
    x: 110,
    opacity: 0,
    zIndex: 20,
  },
  center: {
    x: 0,
    opacity: 1,
    zIndex: 20,
  },
  exit: {
    x: 110,
    opacity: 0,
    zIndex: 10,
  },
};

/** Desktop standing vertical book spine */
function BookSpine({
  skill,
  iconMarkup,
  index,
  spec,
  isSelected,
  onSelect,
  prefersReducedMotion,
}: {
  skill: string;
  iconMarkup?: string;
  index: number;
  spec: BookSpec;
  isSelected: boolean;
  onSelect: () => void;
  prefersReducedMotion: boolean | null;
}) {
  const palette = TONE_CLASSES[spec.tone];

  return (
    <motion.div
      animate={{ y: isSelected ? -30 : 0 }}
      whileHover={prefersReducedMotion ? undefined : { y: isSelected ? -30 : -18 }}
      transition={prefersReducedMotion ? { duration: 0 } : { duration: 0.28, ease: EASE_OUT_EXPO }}
      className="relative shrink-0"
      style={{ zIndex: isSelected ? 30 : 10 + index }}
    >
      <button
        type="button"
        onClick={onSelect}
        aria-pressed={isSelected}
        aria-label={skill}
        style={{
          height: `clamp(${Math.round(spec.heightPx * 0.78)}px, 46vh, ${spec.heightPx}px)`,
          width: `clamp(${Math.round(spec.widthPx * 0.86)}px, 5.8vw, ${spec.widthPx}px)`,
        }}
        className={`group relative flex flex-col items-center justify-between border-2 px-1.5 py-3.5 transition-shadow duration-150 focus-visible:outline-2 focus-visible:outline-offset-[4px] focus-visible:outline-accent ${
          palette.spine
        } ${
          isSelected
            ? "shadow-[6px_6px_0_var(--accent)] ring-2 ring-accent ring-offset-2 ring-offset-background"
            : "hover:shadow-[5px_5px_0_var(--accent)]"
        }`}
      >
        {/* Top angled paper page-edges */}
        <span
          aria-hidden
          style={{ clipPath: "polygon(5px 0, 100% 0, calc(100% - 5px) 100%, 0 100%)" }}
          className="pointer-events-none absolute -top-[9px] left-[1px] right-[-4px] h-[7px] border border-foreground/60 bg-background-deep"
        />

        {/* Subtle vertical spine highlight & hinge crease */}
        <span
          aria-hidden
          className="pointer-events-none absolute inset-y-0 left-1 w-px bg-background/20"
        />
        <span
          aria-hidden
          className="pointer-events-none absolute inset-y-0 right-1 w-px bg-foreground/15"
        />

        {/* Top binding bands */}
        <div aria-hidden className="flex w-full flex-col gap-1">
          <span className={`block h-[3px] w-full ${palette.band}`} />
          {spec.bandStyle === "double" && (
            <span className={`block h-px w-full opacity-70 ${palette.band}`} />
          )}
        </div>

        {/* Brand Icon / Monogram */}
        <div className="my-2 flex h-8 w-8 shrink-0 items-center justify-center">
          {iconMarkup ? (
            <div
              aria-hidden
              className="h-7 w-7 [&>svg]:h-full [&>svg]:w-full"
              dangerouslySetInnerHTML={{ __html: iconMarkup }}
            />
          ) : (
            <span
              aria-hidden
              className="font-hero-menu text-lg font-black italic uppercase leading-none"
            >
              {monogramFor(skill)}
            </span>
          )}
        </div>

        {/* Vertical Spine Title */}
        <div className="flex min-h-0 flex-1 items-center justify-center overflow-hidden py-1">
          <span className="max-h-full select-none truncate font-display text-2xl uppercase leading-none tracking-[0.06em] [writing-mode:vertical-rl]">
            {skill}
          </span>
        </div>

        {/* Bottom binding band */}
        <div aria-hidden className="flex w-full flex-col gap-1">
          {spec.bandStyle === "double" && (
            <span className={`block h-px w-full opacity-70 ${palette.band}`} />
          )}
          <span className={`block h-[3px] w-full ${palette.band}`} />
        </div>
      </button>
    </motion.div>
  );
}

/** Mobile / compact horizontal lying-down book spine */
function HorizontalBookRow({
  skill,
  iconMarkup,
  spec,
  isSelected,
  onSelect,
  prefersReducedMotion,
}: {
  skill: string;
  iconMarkup?: string;
  spec: BookSpec;
  isSelected: boolean;
  onSelect: () => void;
  prefersReducedMotion: boolean | null;
}) {
  const palette = TONE_CLASSES[spec.tone];

  return (
    <div
      className="flex w-full flex-col items-center"
      style={{
        width: `${spec.stackWidthPct}%`,
        transform: `translateX(${spec.stackOffsetPx}px)`,
        transition: prefersReducedMotion ? undefined : "transform 200ms ease",
      }}
    >
      <div className="relative w-full pr-1.5">
        {/* Stacked paper page-edges peeking out on the right side of the lying book */}
        <span
          aria-hidden
          className="pointer-events-none absolute bottom-1 right-0 top-1 w-2 border-y border-r border-foreground/70 bg-background-deep"
          style={{
            backgroundImage:
              "repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(0,0,0,0.16) 2px, rgba(0,0,0,0.16) 3px)",
          }}
        />

        <button
          type="button"
          onClick={onSelect}
          aria-pressed={isSelected}
          aria-label={skill}
          className={`relative flex min-h-[54px] w-full items-center gap-3 overflow-hidden border-2 px-3 py-2.5 text-left transition-shadow duration-150 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-accent ${palette.spine} ${
            isSelected ? "shadow-[5px_5px_0_var(--accent)]" : ""
          }`}
        >
          {/* Left vertical binding band */}
          <div aria-hidden className="flex h-8 shrink-0 items-center gap-1">
            <span className={`block h-full w-[3px] ${palette.band}`} />
            {spec.bandStyle === "double" && (
              <span className={`block h-full w-px opacity-70 ${palette.band}`} />
            )}
          </div>

          {/* Icon / Monogram */}
          <div className="flex h-7 w-7 shrink-0 items-center justify-center">
            {iconMarkup ? (
              <div
                aria-hidden
                className="h-6 w-6 [&>svg]:h-full [&>svg]:w-full"
                dangerouslySetInnerHTML={{ __html: iconMarkup }}
              />
            ) : (
              <span
                aria-hidden
                className="font-hero-menu text-base font-black italic uppercase leading-none"
              >
                {monogramFor(skill)}
              </span>
            )}
          </div>

          {/* Horizontal Spine Title */}
          <span className="min-w-0 flex-1 truncate font-display text-2xl uppercase leading-none tracking-[0.04em]">
            {skill}
          </span>

          {/* Right vertical binding band */}
          <span aria-hidden className={`block h-8 w-[3px] shrink-0 ${palette.band}`} />
        </button>
      </div>
    </div>
  );
}

/** Desktop pulled-out front book cover card */
function BookCoverCard({
  skill,
  description,
  categoryLabel,
  iconMarkup,
  spec,
  prefersReducedMotion,
}: {
  skill: string;
  description?: string;
  categoryLabel: string;
  iconMarkup?: string;
  spec: BookSpec;
  prefersReducedMotion: boolean | null;
}) {
  const palette = TONE_CLASSES[spec.tone];

  return (
    <motion.div
      variants={prefersReducedMotion ? undefined : bookCardVariants}
      initial={prefersReducedMotion ? false : "enter"}
      animate="center"
      exit={prefersReducedMotion ? undefined : "exit"}
      transition={
        prefersReducedMotion
          ? { duration: 0 }
          : { duration: 0.42, ease: EASE_OUT_EXPO }
      }
      className="absolute inset-0 pb-2 pr-2"
    >
      <div className="relative h-full w-full">
        {/* Stacked paper pages on the right edge */}
        <div
          aria-hidden
          className="pointer-events-none absolute -right-2 bottom-1.5 top-1.5 w-2.5 border-y-2 border-r-2 border-foreground bg-background-deep"
          style={{
            backgroundImage:
              "repeating-linear-gradient(90deg, transparent, transparent 2px, rgba(0,0,0,0.16) 2px, rgba(0,0,0,0.16) 3px)",
          }}
        />

        <div
          className={`relative flex h-full w-full flex-col justify-between overflow-hidden border-2 p-6 shadow-[8px_8px_0_var(--accent)] ${palette.cover}`}
        >
          {/* Left spine hinge crease */}
          <span
            aria-hidden
            className="pointer-events-none absolute inset-y-0 left-3 w-px bg-current opacity-20"
          />
          <span
            aria-hidden
            className="pointer-events-none absolute inset-y-0 left-[14px] w-px bg-current opacity-10"
          />

          {/* Top cover category label */}
          <div className="relative z-10 flex items-center pl-2.5 font-mono text-[0.68rem] uppercase leading-none tracking-[0.18em]">
            <span className={`truncate ${palette.subtext}`}>{categoryLabel}</span>
          </div>

          {/* Centerpiece Icon / Monogram Plate */}
          <div className="relative z-10 my-3 flex flex-1 items-center justify-center pl-2.5">
            <div
              className={`relative flex h-28 w-28 items-center justify-center border ${palette.well}`}
            >
              <Halftone className="inset-0 opacity-15" />
              <span
                aria-hidden
                className="pointer-events-none absolute left-1.5 top-1.5 h-2.5 w-2.5 border-l border-t border-current opacity-50"
              />
              <span
                aria-hidden
                className="pointer-events-none absolute bottom-1.5 right-1.5 h-2.5 w-2.5 border-b border-r border-current opacity-50"
              />
              {iconMarkup ? (
                <div
                  aria-hidden
                  className="relative z-10 h-16 w-16 [&>svg]:h-full [&>svg]:w-full"
                  dangerouslySetInnerHTML={{ __html: iconMarkup }}
                />
              ) : (
                <span
                  aria-hidden
                  className="relative z-10 font-hero-menu text-5xl font-black italic uppercase leading-none tracking-[-0.02em]"
                >
                  {monogramFor(skill)}
                </span>
              )}
            </div>
          </div>

          {/* Bottom Title + Brief Skill Explanation */}
          <div className="relative z-10 flex flex-col gap-2 pl-2.5">
            <span aria-hidden className={`block h-[3px] w-10 ${palette.band}`} />
            <h3 className="font-hero-menu text-[2.15rem] font-black italic uppercase leading-[0.88] tracking-[-0.015em]">
              {skill}
            </h3>
            {description && (
              <p className={`text-pretty font-sans text-[0.8rem] leading-relaxed ${palette.body}`}>
                {description}
              </p>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
}

export function SkillsSection({
  skillCategories,
  skillIcons,
  skillDescriptions,
}: {
  skillCategories: SkillCategory[];
  skillIcons: Record<string, string>;
  skillDescriptions: Record<string, string>;
}) {
  const prefersReducedMotion = useReducedMotion();
  const [activeId, setActiveId] = useState(skillCategories[0]?.id ?? "");
  const [direction, setDirection] = useState(1);
  const [selectedSkill, setSelectedSkill] = useState<string | null>(null);

  const activeIndex = Math.max(
    0,
    skillCategories.findIndex((category) => category.id === activeId),
  );
  const activeCategory = skillCategories[activeIndex] ?? skillCategories[0];
  const totalSkills = skillCategories.reduce((sum, category) => sum + category.skills.length, 0);

  const handleSelectCategory = (id: string) => {
    const nextIndex = skillCategories.findIndex((category) => category.id === id);
    if (nextIndex === -1 || id === activeCategory?.id) return;
    setDirection(nextIndex > activeIndex ? 1 : -1);
    setActiveId(id);
    setSelectedSkill(null);
  };

  useEffect(() => {
    if (!activeCategory) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented) return;
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }

      if (selectedSkill && event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        setSelectedSkill(null);
        return;
      }

      if (selectedSkill && (event.key === "ArrowLeft" || event.key === "ArrowRight")) {
        event.preventDefault();
        const skills = activeCategory.skills;
        const idx = skills.indexOf(selectedSkill);
        if (idx === -1) return;
        const delta = event.key === "ArrowRight" ? 1 : -1;
        setSelectedSkill(skills[(idx + delta + skills.length) % skills.length]);
        return;
      }

      if (skillCategories.length > 1 && (event.key === "ArrowUp" || event.key === "ArrowDown")) {
        event.preventDefault();
        const delta = event.key === "ArrowDown" ? 1 : -1;
        const nextIndex = (activeIndex + delta + skillCategories.length) % skillCategories.length;
        setDirection(delta);
        setActiveId(skillCategories[nextIndex].id);
        setSelectedSkill(null);
      }
    };

    window.addEventListener("keydown", handleKeyDown, true);
    return () => window.removeEventListener("keydown", handleKeyDown, true);
  }, [activeCategory, activeIndex, selectedSkill, skillCategories]);

  if (!activeCategory) {
    return (
      <div className="flex flex-1 items-center justify-center p-8">
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-foreground/70">
          Library is empty.
        </p>
      </div>
    );
  }

  const shelfCount = activeCategory.skills.length;
  const selectedIndex = selectedSkill ? activeCategory.skills.indexOf(selectedSkill) : -1;
  const activeBook =
    selectedSkill && selectedIndex !== -1
      ? {
          skill: selectedSkill,
          index: selectedIndex,
          spec: bookSpecFor(selectedSkill, selectedIndex, shelfCount),
        }
      : null;

  const stepBook = (delta: number) => {
    if (!activeBook) return;
    const skills = activeCategory.skills;
    const nextIdx = (activeBook.index + delta + skills.length) % skills.length;
    setSelectedSkill(skills[nextIdx]);
  };

  return (
    <div className="relative flex h-full min-h-0 w-full flex-1 flex-col overflow-hidden bg-background">
      {/* Subtle print atmosphere */}
      <Halftone className="right-0 top-14 h-64 w-64 text-foreground/[0.045] [mask-image:radial-gradient(circle_at_top_right,black,transparent_72%)] sm:h-80 sm:w-80" />
      <Halftone className="bottom-0 left-0 h-56 w-56 text-accent/[0.07] [mask-image:radial-gradient(circle_at_bottom_left,black,transparent_70%)] sm:h-72 sm:w-72" />
      <RegMark className="bottom-4 right-5 hidden sm:block" />

      {/* Top HUD bar aligned with SectionOverlay's ← Menu link */}
      <header className="relative z-10 flex h-14 shrink-0 items-center justify-between border-b border-foreground/15 bg-background/95 pl-28 pr-4 sm:h-16 sm:pl-36 sm:pr-8">
        <div className="flex items-center gap-4 border-l border-foreground/15 pl-4 sm:pl-6">
          <h1 className="font-display text-2xl uppercase leading-none tracking-[-0.02em] text-foreground sm:text-4xl">
            Skills
          </h1>
          <span className="hidden font-mono text-[0.7rem] uppercase tracking-[0.2em] text-foreground/55 sm:inline">
            Library · {totalSkills} Volumes
          </span>
        </div>

        <span className="bg-foreground px-2.5 py-1 font-mono text-[0.7rem] uppercase leading-none tracking-[0.18em] text-background tabular-nums">
          {String(shelfCount).padStart(2, "0")} Vols
        </span>
      </header>

      {/* Shelf Category Switcher */}
      <div className="relative z-10 shrink-0 border-b border-foreground/15 bg-background/90 px-4 py-3 sm:px-8">
        <div
          role="tablist"
          aria-label="Skill shelves"
          className="scrollbar-hide mx-auto flex max-w-6xl items-center gap-2 overflow-x-auto sm:justify-center sm:gap-2.5"
        >
          {skillCategories.map((category) => {
            const isActive = category.id === activeCategory.id;
            return (
              <button
                key={category.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => handleSelectCategory(category.id)}
                style={{ clipPath: TAB_CLIP }}
                className={`flex min-h-[42px] shrink-0 items-center gap-2.5 py-2 pl-4 pr-6 font-hero-menu text-base font-black italic uppercase leading-none tracking-[0.02em] transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-accent sm:text-lg ${
                  isActive
                    ? "bg-accent text-background"
                    : "bg-foreground/[0.07] text-foreground hover:bg-foreground hover:text-background"
                }`}
              >
                <span>{category.label}</span>
                <span
                  className={`font-mono text-[0.68rem] font-normal not-italic tabular-nums tracking-[0.12em] ${
                    isActive ? "text-background/90" : "text-foreground/55"
                  }`}
                >
                  {String(category.skills.length).padStart(2, "0")}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* MOBILE / COMPACT (< lg): Horizontal Stacked Book Pile + Full Cover Overlay */}
      <div className="relative z-10 flex min-h-0 flex-1 flex-col overflow-hidden lg:hidden">
        <div className="scroll-sleek flex min-h-0 flex-1 flex-col overflow-x-hidden overflow-y-auto px-4 py-6 sm:px-8">
          <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center">
            <AnimatePresence mode="popLayout" custom={direction} initial={false}>
              <motion.div
                key={activeCategory.id}
                custom={direction}
                variants={prefersReducedMotion ? undefined : shelfVariants}
                initial={prefersReducedMotion ? false : "enter"}
                animate="center"
                exit={prefersReducedMotion ? undefined : "exit"}
                transition={
                  prefersReducedMotion
                    ? { duration: 0 }
                    : { duration: 0.38, ease: EASE_OUT_EXPO }
                }
                role="tabpanel"
                aria-label={activeCategory.label}
                className="flex w-full flex-col items-center"
              >
                {/* Stacked Horizontal Books */}
                <div className="flex w-full flex-col items-center gap-1.5">
                  {activeCategory.skills.map((skill, index) => {
                    const spec = bookSpecFor(skill, index, shelfCount);
                    return (
                      <HorizontalBookRow
                        key={skill}
                        skill={skill}
                        iconMarkup={skillIcons[skill]}
                        spec={spec}
                        isSelected={selectedSkill === skill}
                        onSelect={() => setSelectedSkill(skill)}
                        prefersReducedMotion={prefersReducedMotion}
                      />
                    );
                  })}
                </div>

                {/* Grounding Shelf Plank under the horizontal stack */}
                <div className="mt-1.5 w-full">
                  <div className="flex items-center border-2 border-foreground bg-foreground px-4 py-2 text-background shadow-[0_7px_0_var(--accent)]">
                    <span className="font-mono text-[0.7rem] font-medium uppercase leading-none tracking-[0.22em]">
                      {activeCategory.label}
                    </span>
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>

        {/* Mobile Full Book Cover Overlay: slides in from off-screen right over the shelf */}
        <AnimatePresence>
          {activeBook && (
            <motion.div
              key="mobile-book-overlay"
              role="dialog"
              aria-modal="true"
              aria-label={`${activeBook.skill} book cover`}
              initial={prefersReducedMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0 }}
              transition={prefersReducedMotion ? { duration: 0 } : { duration: 0.28 }}
              className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-background/88 px-6 py-6"
              onClick={() => setSelectedSkill(null)}
            >
              <motion.div
                initial={prefersReducedMotion ? false : { x: "100vw", opacity: 0.6 }}
                animate={{ x: 0, opacity: 1 }}
                exit={prefersReducedMotion ? undefined : { x: "100vw", opacity: 0.6 }}
                transition={
                  prefersReducedMotion ? { duration: 0 } : { duration: 0.42, ease: EASE_OUT_EXPO }
                }
                onClick={(event) => event.stopPropagation()}
                className="flex w-full max-w-[310px] flex-col items-center gap-4"
              >
                <div className="relative aspect-[3/4] w-full">
                  <BookCoverCard
                    skill={activeBook.skill}
                    description={skillDescriptions[activeBook.skill]}
                    categoryLabel={activeCategory.label}
                    iconMarkup={skillIcons[activeBook.skill]}
                    spec={activeBook.spec}
                    prefersReducedMotion={prefersReducedMotion}
                  />
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedSkill(null)}
                  className="flex h-11 w-full items-center justify-center border-2 border-foreground bg-panel font-mono text-xs font-medium uppercase tracking-[0.2em] text-foreground transition-colors hover:bg-foreground hover:text-background focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                >
                  Shelve
                </button>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* DESKTOP (lg+): Clean Open Shelf + Smooth Book Cover Drawer */}
      <div className="relative z-10 hidden min-h-0 flex-1 items-center justify-center overflow-hidden px-8 py-6 lg:flex xl:px-14">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-center">
          {/* Standing Bookshelf — pushed smoothly left as the inspect slot expands */}
          <div className="relative flex w-full min-w-0 flex-1 flex-col items-center overflow-hidden py-4">
            <AnimatePresence mode="popLayout" custom={direction} initial={false}>
              <motion.div
                key={activeCategory.id}
                custom={direction}
                variants={prefersReducedMotion ? undefined : shelfVariants}
                initial={prefersReducedMotion ? false : "enter"}
                animate="center"
                exit={prefersReducedMotion ? undefined : "exit"}
                transition={
                  prefersReducedMotion
                    ? { duration: 0 }
                    : { duration: 0.42, ease: EASE_OUT_EXPO }
                }
                role="tabpanel"
                aria-label={activeCategory.label}
                className="flex w-full flex-col items-center"
              >
                {/* Standing Books Row */}
                <div className="relative z-10 flex w-full justify-center pt-10">
                  <div className="flex items-end gap-2">
                    {activeCategory.skills.map((skill, index) => {
                      const spec = bookSpecFor(skill, index, shelfCount);
                      return (
                        <BookSpine
                          key={skill}
                          skill={skill}
                          iconMarkup={skillIcons[skill]}
                          index={index}
                          spec={spec}
                          isSelected={selectedSkill === skill}
                          onSelect={() =>
                            setSelectedSkill((current) => (current === skill ? null : skill))
                          }
                          prefersReducedMotion={prefersReducedMotion}
                        />
                      );
                    })}
                  </div>
                </div>

                {/* Physical Graphic Shelf Plank */}
                <div className="relative z-20 w-full max-w-4xl">
                  <div className="flex items-center border-2 border-foreground bg-foreground px-6 py-2.5 text-background shadow-[0_9px_0_var(--accent)]">
                    <span className="font-mono text-[0.72rem] font-medium uppercase leading-none tracking-[0.24em]">
                      {activeCategory.label}
                    </span>
                  </div>

                  {/* Architectural shelf brackets */}
                  <div
                    aria-hidden
                    className="pointer-events-none flex justify-between px-14"
                  >
                    <span className="block h-5 w-3.5 border-x-2 border-b-2 border-foreground/45 bg-background-deep" />
                    <span className="block h-5 w-3.5 border-x-2 border-b-2 border-foreground/45 bg-background-deep" />
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Stable Inspect Slot: smoothly expands/collapses to push the bookcase left */}
          <AnimatePresence initial={false}>
            {activeBook && (
              <motion.aside
                key="book-inspect-slot"
                aria-label={`${activeBook.skill} book cover`}
                initial={
                  prefersReducedMotion
                    ? false
                    : { width: 0, marginLeft: 0, x: 90, opacity: 0 }
                }
                animate={{ width: 336, marginLeft: 44, x: 0, opacity: 1 }}
                exit={
                  prefersReducedMotion
                    ? undefined
                    : { width: 0, marginLeft: 0, x: 90, opacity: 0 }
                }
                transition={
                  prefersReducedMotion
                    ? { duration: 0 }
                    : { duration: 0.46, ease: EASE_OUT_EXPO }
                }
                className="flex shrink-0 flex-col items-center overflow-visible"
              >
                <div className="flex w-[328px] flex-col items-center gap-3.5">
                  {/* Overlapping Book Cover Deck: new enters from right on top, old exits to right below */}
                  <div className="relative aspect-[3/4] w-full">
                    <AnimatePresence initial={false}>
                      <BookCoverCard
                        key={`${activeCategory.id}:${activeBook.skill}`}
                        skill={activeBook.skill}
                        description={skillDescriptions[activeBook.skill]}
                        categoryLabel={activeCategory.label}
                        iconMarkup={skillIcons[activeBook.skill]}
                        spec={activeBook.spec}
                        prefersReducedMotion={prefersReducedMotion}
                      />
                    </AnimatePresence>
                  </div>

                  {/* Controls below the pulled-out book */}
                  <div className="flex w-full items-center justify-between gap-2 pr-2">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => stepBook(-1)}
                        aria-label="Previous book"
                        className="flex h-10 min-w-[44px] items-center justify-center border border-foreground/30 bg-panel px-2.5 font-mono text-xs uppercase text-foreground transition-colors hover:border-accent hover:bg-accent hover:text-background focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                      >
                        ←
                      </button>
                      <button
                        type="button"
                        onClick={() => stepBook(1)}
                        aria-label="Next book"
                        className="flex h-10 min-w-[44px] items-center justify-center border border-foreground/30 bg-panel px-2.5 font-mono text-xs uppercase text-foreground transition-colors hover:border-accent hover:bg-accent hover:text-background focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                      >
                        →
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => setSelectedSkill(null)}
                      className="flex h-10 items-center justify-center border border-foreground/30 bg-panel px-3.5 font-mono text-[0.7rem] uppercase tracking-[0.18em] text-foreground transition-colors hover:border-foreground hover:bg-foreground hover:text-background focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                    >
                      Shelve
                    </button>
                  </div>
                </div>
              </motion.aside>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
