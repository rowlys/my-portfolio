"use client";

import { useRef } from "react";
import { motion, useReducedMotion, type Easing } from "framer-motion";
import type { Project } from "@/lib/types";
import { NavArrowButton } from "@/components/ui/NavArrowButton";

const SCROLL_STEP = 240;
const EASE: Easing = [0.16, 1, 0.3, 1];

const TAB_OUTER_CLIP =
  "polygon(0 0, calc(100% - 14px) 0, 100% 14px, 100% 100%, 10px 100%, 0 calc(100% - 10px))";
const TAB_INNER_CLIP =
  "polygon(0 0, calc(100% - 13px) 0, 100% 13px, 100% 100%, 9px 100%, 0 calc(100% - 9px))";

function ProjectTabButton({
  project,
  isActive,
  prefersReducedMotion,
  layoutId,
  variant,
  onSelect,
}: {
  project: Project;
  isActive: boolean;
  prefersReducedMotion: boolean | null;
  layoutId: string;
  variant: "rail" | "strip";
  onSelect: () => void;
}) {
  const year = project.date.slice(0, 4);
  const primaryTag = project.tags[0] ?? "";
  const isRail = variant === "rail";

  return (
    <button
      type="button"
      aria-pressed={isActive}
      onClick={onSelect}
      className={`group relative block cursor-pointer text-left transition-transform duration-150 ease-out focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-accent ${
        isRail
          ? `w-full ${isActive ? "translate-x-2.5" : "hover:translate-x-2"}`
          : `min-w-[10rem] sm:min-w-[11.5rem] ${isActive ? "translate-x-1" : "hover:translate-x-1"}`
      }`}
    >
      <span
        className={`relative block p-[1.5px] transition-colors duration-150 ${
          isActive
            ? "bg-accent"
            : "bg-foreground/20 group-hover:bg-accent/80 group-focus-visible:bg-accent"
        }`}
        style={{ clipPath: TAB_OUTER_CLIP }}
      >
        <span
          className={`relative flex flex-col justify-between gap-1.5 overflow-hidden bg-panel ${
            isRail ? "min-h-[4.5rem] px-4 py-3" : "min-h-[3.75rem] px-3.5 py-2.5"
          }`}
          style={{ clipPath: TAB_INNER_CLIP }}
        >
          {isActive && (
            <motion.span
              layoutId={prefersReducedMotion ? undefined : layoutId}
              aria-hidden
              className="pointer-events-none absolute inset-0 bg-accent"
              transition={prefersReducedMotion ? { duration: 0 } : { duration: 0.26, ease: EASE }}
            />
          )}

          {/* Folded corner dog-ear */}
          <span
            aria-hidden
            className={`pointer-events-none absolute right-0 top-0 h-3.5 w-3.5 transition-opacity duration-150 ${
              isActive
                ? "bg-background/25 opacity-100"
                : "bg-accent/25 opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100"
            }`}
            style={{ clipPath: "polygon(0 0, 100% 100%, 0 100%)" }}
          />

          <span
            className={`relative z-10 flex items-center justify-between gap-3 font-mono text-[0.65rem] uppercase leading-none tracking-[0.16em] transition-colors duration-150 ${
              isActive ? "text-background" : "text-foreground/55 group-hover:text-foreground/80"
            }`}
          >
            <span className="truncate">{primaryTag}</span>
            <span className="shrink-0 tabular-nums">{year}</span>
          </span>

          <span
            className={`relative z-10 truncate font-display uppercase leading-none tracking-[-0.02em] transition-colors duration-150 ${
              isRail ? "text-[1.75rem]" : "text-2xl"
            } ${isActive ? "text-background" : "text-foreground/85 group-hover:text-foreground"}`}
          >
            {project.title}
          </span>
        </span>
      </span>
    </button>
  );
}

export function ProjectNavScroller({
  projects,
  activeSlug,
  onSelect,
}: {
  projects: Project[];
  activeSlug: string;
  onSelect: (slug: string) => void;
}) {
  const prefersReducedMotion = useReducedMotion();
  const scrollerRef = useRef<HTMLUListElement>(null);

  const scrollByStep = (direction: "left" | "right") => {
    scrollerRef.current?.scrollBy({
      left: direction === "left" ? -SCROLL_STEP : SCROLL_STEP,
      behavior: prefersReducedMotion ? "auto" : "smooth",
    });
  };

  return (
    <>
      {/* Mobile / tablet horizontal strip */}
      <div className="flex w-full shrink-0 items-center gap-1.5 border-b border-foreground/15 bg-background-deep/50 px-2 py-2 lg:hidden">
        <NavArrowButton
          direction="left"
          onClick={() => scrollByStep("left")}
          ariaLabel="Scroll inventory left"
          size="text-3xl"
        />
        <ul ref={scrollerRef} className="scrollbar-hide flex flex-1 gap-2.5 overflow-x-auto px-1 py-1">
          {projects.map((project) => (
            <li key={project.slug} className="shrink-0">
              <ProjectTabButton
                project={project}
                isActive={project.slug === activeSlug}
                prefersReducedMotion={prefersReducedMotion}
                layoutId="project-strip-active-plate"
                variant="strip"
                onSelect={() => onSelect(project.slug)}
              />
            </li>
          ))}
        </ul>
        <NavArrowButton
          direction="right"
          onClick={() => scrollByStep("right")}
          ariaLabel="Scroll inventory right"
          size="text-3xl"
        />
      </div>

      {/* Desktop docked vertical inventory rail */}
      <aside
        aria-label="Project inventory list"
        className="hidden min-h-0 flex-col border-r border-foreground/15 bg-background-deep/45 lg:flex"
      >
        <div className="flex items-center justify-between border-b border-foreground/15 px-5 py-3">
          <span className="font-mono text-[0.7rem] uppercase tracking-[0.22em] text-foreground/60">
            Key Items
          </span>
          <span className="font-mono text-[0.7rem] uppercase tracking-[0.18em] text-accent tabular-nums">
            {projects.length} Items
          </span>
        </div>

        <ul className="scroll-sleek flex flex-1 flex-col gap-2.5 overflow-y-auto py-4 pl-4 pr-6">
          {projects.map((project) => (
            <li key={project.slug}>
              <ProjectTabButton
                project={project}
                isActive={project.slug === activeSlug}
                prefersReducedMotion={prefersReducedMotion}
                layoutId="project-rail-active-plate"
                variant="rail"
                onSelect={() => onSelect(project.slug)}
              />
            </li>
          ))}
        </ul>

        <div className="border-t border-foreground/15 px-5 py-3 font-mono text-[0.65rem] uppercase tracking-[0.2em] text-foreground/50">
          ↑ / ↓ Browse · ESC Menu
        </div>
      </aside>
    </>
  );
}
