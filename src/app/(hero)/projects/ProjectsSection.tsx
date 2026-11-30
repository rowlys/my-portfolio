"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, useReducedMotion } from "framer-motion";
import type { Project } from "@/lib/types";
import { Halftone, RegMark } from "@/components/ui/Print";
import { ScrollRail } from "@/components/ui/ScrollRail";
import { ProjectNavScroller } from "./_components/ProjectNavScroller";
import { ProjectDossier } from "./_components/ProjectDossier";

export function ProjectsSection({
  projects,
  renderedContent,
}: {
  projects: Project[];
  renderedContent: Record<string, ReactNode>;
}) {
  const prefersReducedMotion = useReducedMotion();
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [activeSlug, setActiveSlug] = useState(projects[0]?.slug ?? "");
  const activeProject = projects.find((project) => project.slug === activeSlug) ?? projects[0];

  useEffect(() => {
    scrollerRef.current?.scrollTo({ top: 0 });
  }, [activeSlug]);

  useEffect(() => {
    if (projects.length <= 1) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented) return;
      if (document.querySelector('[role="dialog"]')) return;
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)) {
        return;
      }

      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        setActiveSlug((current) => {
          const index = projects.findIndex((p) => p.slug === current);
          const safeIndex = index === -1 ? 0 : index;
          const delta = event.key === "ArrowDown" ? 1 : -1;
          return projects[(safeIndex + delta + projects.length) % projects.length].slug;
        });
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [projects]);

  if (projects.length === 0) {
    return (
      <div className="flex flex-1 items-center justify-center p-8">
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-foreground/70">
          Inventory is empty.
        </p>
      </div>
    );
  }

  return (
    <div className="relative flex h-full min-h-0 w-full flex-1 flex-col overflow-hidden">
      {/* Top HUD bar aligned with SectionOverlay's ← Menu link */}
      <header className="relative z-10 flex h-14 shrink-0 items-center justify-between border-b border-foreground/15 bg-background/95 pl-28 pr-4 sm:h-16 sm:pl-36 sm:pr-8">
        <div className="flex items-center gap-4 border-l border-foreground/15 pl-4 sm:pl-6">
          <h1 className="font-display text-2xl uppercase leading-none tracking-[-0.02em] text-foreground sm:text-4xl">
            Projects
          </h1>
          <span className="hidden font-mono text-[0.7rem] uppercase tracking-[0.2em] text-foreground/55 sm:inline">
            Inventory · {projects.length} Items
          </span>
        </div>

        {activeProject && (
          <div className="flex items-center gap-3">
            <span className="bg-foreground px-2.5 py-1 font-mono text-[0.7rem] uppercase leading-none tracking-[0.18em] text-background tabular-nums">
              Acq. {activeProject.date}
            </span>
          </div>
        )}
      </header>

      {/* Main split workspace */}
      <div className="relative flex min-h-0 flex-1 flex-col lg:grid lg:grid-cols-[280px_minmax(0,1fr)] xl:grid-cols-[310px_minmax(0,1fr)]">
        <ProjectNavScroller
          projects={projects}
          activeSlug={activeProject?.slug ?? ""}
          onSelect={setActiveSlug}
        />

        <div className="relative min-h-0 flex-1 overflow-hidden">
          {/* Print halftone dot field anchored to viewport */}
          <Halftone
            className="inset-0 text-foreground/[0.16] [mask-image:radial-gradient(ellipse_at_top_right,black_30%,transparent_88%)]"
          />
          <RegMark className="right-5 top-5 hidden sm:block" />
          <RegMark className="bottom-5 left-5 hidden lg:block" />

          <div ref={scrollerRef} className="scroll-sleek relative h-full w-full overflow-y-auto overflow-x-hidden">
            <AnimatePresence initial={false} mode="wait">
              {activeProject && (
                <ProjectDossier
                  key={activeProject.slug}
                  project={activeProject}
                  rendered={renderedContent[activeProject.slug]}
                  prefersReducedMotion={prefersReducedMotion}
                />
              )}
            </AnimatePresence>
          </div>

          <ScrollRail target={scrollerRef} contentKey={activeProject?.slug} />
        </div>
      </div>
    </div>
  );
}
