"use client";

import type { ReactNode } from "react";
import { motion, type Easing } from "framer-motion";
import type { Project } from "@/lib/types";
import { GalleryStage } from "@/components/ui/GalleryStage";

const EASE: Easing = [0.22, 1, 0.36, 1];
const INLINE_LINK = /^\[([^\]]+)\]\(([^)]+)\)$/;
const CTA_CLIP = "polygon(0 0, calc(100% - 10px) 0, 100% 10px, 100% 100%, 0 100%)";
const MARQUEE_REPEATS = [0, 1, 2, 3] as const;
const MARQUEE_ROWS = [
  { direction: "rtl", duration: "26s", opacity: "opacity-100" },
  { direction: "ltr", duration: "31s", opacity: "opacity-85" },
  { direction: "rtl", duration: "28s", opacity: "opacity-70" },
  { direction: "ltr", duration: "34s", opacity: "opacity-55" },
  { direction: "rtl", duration: "30s", opacity: "opacity-40" },
] as const;

function renderSummary(summary: string) {
  return summary.split(/(\[[^\]]+\]\([^)]+\))/g).map((part, index) => {
    const link = INLINE_LINK.exec(part);

    if (!link) {
      return part;
    }

    return (
      <a
        key={index}
        href={link[2]}
        target="_blank"
        rel="noreferrer"
        className="text-accent underline decoration-accent/50 underline-offset-4 transition-colors duration-150 hover:decoration-accent"
      >
        {link[1]}
      </a>
    );
  });
}

function ProjectLinks({ links }: { links?: Project["links"] }) {
  if (!links || links.length === 0) return null;

  return (
    <ul className="flex flex-wrap gap-3 pt-1">
      {links.map((link) => (
        <li key={link.href}>
          <a
            href={link.href}
            target="_blank"
            rel="noreferrer"
            className="group inline-flex min-h-11 items-center gap-2.5 bg-foreground px-5 py-2.5 font-mono text-xs uppercase tracking-[0.2em] text-background transition-colors duration-150 hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-accent"
            style={{ clipPath: CTA_CLIP }}
          >
            <span>{link.label}</span>
            <span
              aria-hidden
              className="transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
            >
              ↗
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}

function TitleMarquee({
  title,
  prefersReducedMotion,
}: {
  title: string;
  prefersReducedMotion: boolean | null;
}) {
  const renderSegment = (rowIdx: number, prefix: string) => (
    <div className="flex shrink-0 items-center">
      {MARQUEE_REPEATS.map((item) => (
        <span
          key={`${rowIdx}-${prefix}-${item}`}
          className="inline-flex shrink-0 items-center whitespace-nowrap pr-10 font-display text-[clamp(4.25rem,10vw,8.75rem)] uppercase leading-[0.84] tracking-[-0.02em] text-foreground/[0.08]"
        >
          {title}
          <span className="pl-10 text-accent/25">·</span>
        </span>
      ))}
    </div>
  );

  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-x-0 top-2 flex select-none flex-col gap-1 overflow-hidden [mask-image:linear-gradient(to_bottom,black_0%,black_55%,transparent_100%)]"
    >
      {MARQUEE_ROWS.map((row, rowIdx) => (
        <div key={rowIdx} className={`overflow-hidden ${row.opacity}`}>
          <div
            className={`flex w-max ${
              prefersReducedMotion
                ? ""
                : row.direction === "rtl"
                  ? "animate-marquee-rtl"
                  : "animate-marquee-ltr"
            }`}
            style={prefersReducedMotion ? undefined : { animationDuration: row.duration }}
          >
            {renderSegment(rowIdx, "a")}
            {renderSegment(rowIdx, "b")}
          </div>
        </div>
      ))}
    </div>
  );
}

export function ProjectDossier({
  project,
  rendered,
  prefersReducedMotion,
}: {
  project: Project;
  rendered: ReactNode;
  prefersReducedMotion: boolean | null;
}) {
  const hasImages = project.images.length > 0;
  const reduced = Boolean(prefersReducedMotion);

  const reveal = (delay: number, y = 16) =>
    reduced
      ? {}
      : {
          initial: { opacity: 0, y },
          animate: { opacity: 1, y: 0, transition: { duration: 0.44, delay, ease: EASE } },
        };

  return (
    <motion.article
      className="relative w-full overflow-x-clip px-5 py-7 sm:px-8 sm:py-10 lg:px-10 lg:py-10"
      initial={reduced ? false : { opacity: 0 }}
      animate={{ opacity: 1, transition: reduced ? { duration: 0 } : { duration: 0.35, ease: EASE } }}
      exit={reduced ? undefined : { opacity: 0, y: -6, transition: { duration: 0.16, ease: EASE } }}
    >
      <TitleMarquee title={project.title} prefersReducedMotion={prefersReducedMotion} />

      {hasImages ? (
        <div className="relative z-10 mx-auto grid w-full max-w-6xl gap-8 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,0.95fr)] xl:items-start xl:gap-12">
          <motion.div
            className="xl:sticky xl:top-8"
            initial={reduced ? false : { opacity: 0, y: 18, scale: 0.985 }}
            animate={{
              opacity: 1,
              y: 0,
              scale: 1,
              transition: reduced ? { duration: 0 } : { duration: 0.44, ease: EASE },
            }}
          >
            <GalleryStage images={project.images} title={project.title} />
          </motion.div>

          <div className="flex flex-col gap-6 text-left">
            <motion.header className="flex flex-col gap-3" {...reveal(0.06, 16)}>
              <p className="font-mono text-[0.7rem] uppercase tracking-[0.22em] text-accent">
                {project.tags.join(" · ")}
              </p>
              <h2 className="font-display text-5xl uppercase leading-[0.88] tracking-[-0.02em] text-foreground sm:text-6xl">
                {project.title}
              </h2>
              <p className="max-w-[60ch] text-sm normal-case leading-relaxed tracking-normal text-foreground/85 sm:text-base">
                {renderSummary(project.summary)}
              </p>
            </motion.header>

            <motion.div className="flex flex-col gap-6" {...reveal(0.13, 14)}>
              <ProjectLinks links={project.links} />

              <div className="h-px w-full bg-foreground/15" />

              <div className="mdx-dossier max-w-[62ch]">{rendered}</div>
            </motion.div>
          </div>
        </div>
      ) : (
        <div className="relative z-10 mx-auto flex w-full max-w-[65ch] flex-col gap-6 py-4 text-left sm:py-8">
          <motion.header className="flex flex-col gap-3" {...reveal(0.04, 16)}>
            <p className="font-mono text-[0.7rem] uppercase tracking-[0.22em] text-accent">
              {project.tags.join(" · ")}
            </p>
            <h2 className="font-display text-5xl uppercase leading-[0.88] tracking-[-0.02em] text-foreground sm:text-6xl">
              {project.title}
            </h2>
            <p className="text-sm normal-case leading-relaxed tracking-normal text-foreground/85 sm:text-base">
              {renderSummary(project.summary)}
            </p>
          </motion.header>

          <motion.div className="flex flex-col gap-6" {...reveal(0.11, 14)}>
            <ProjectLinks links={project.links} />

            <div className="h-px w-full bg-foreground/15" />

            <div className="mdx-dossier">{rendered}</div>
          </motion.div>
        </div>
      )}
    </motion.article>
  );
}
