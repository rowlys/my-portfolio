"use client";

import { useCallback, useState, type ReactNode } from "react";
import Image from "next/image";
import type { Project } from "@/lib/types";
import { ImageLightbox, type LightboxRect } from "@/components/ui/ImageLightbox";
import { ArrowUpRightIcon, ChevronDownIcon, ExpandIcon, ImagesIcon } from "./Icons";

const INLINE_LINK = /^\[([^\]]+)\]\(([^)]+)\)$/;

function renderSummary(summary: string) {
  return summary.split(/(\[[^\]]+\]\([^)]+\))/g).map((part, index) => {
    const link = INLINE_LINK.exec(part);
    if (!link) return part;

    return (
      <a
        key={index}
        href={link[2]}
        target="_blank"
        rel="noreferrer"
        onClick={(event) => event.stopPropagation()}
        className="text-accent-strong underline decoration-accent/45 underline-offset-4 transition-colors duration-150 hover:decoration-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        {link[1]}
      </a>
    );
  });
}

type SpecPlateConfig = {
  metaLeft: string;
  metaRight: string;
  statement: string;
  facts: readonly [string, string];
};

const SPEC_PLATES: Record<string, SpecPlateConfig> = {
  varstego: {
    metaLeft: "NCC Laboratory · ITS",
    metaRight: "Tech Science Press (CMC)",
    statement: "Local Variance + Huffman Embedding",
    facts: ["Adaptive pixel density", "Peer-reviewed steganography"],
  },
  "panjang-umur": {
    metaLeft: "Flutter · Go / Gin",
    metaRight: "Social Habit Platform",
    statement: "Challenges, Chat & Mini Economy",
    facts: ["Friend accountability", "In-app reward shop"],
  },
};

function ProjectMediaStage({
  project,
  featured,
  onOpenImage,
}: {
  project: Project;
  featured: boolean;
  onOpenImage: (index: number, el: HTMLElement | null) => void;
}) {
  const hasImages = project.images.length > 0;
  const shotLabel = `${project.images.length} ${project.images.length === 1 ? "shot" : "shots"}`;
  const borderClass = featured
    ? "border-b border-foreground/10 lg:border-b-0 lg:border-r"
    : "border-b border-foreground/10";

  // Dual vertical mobile-screen showcase for CitaCheck (no harsh unframed white wall, no nested card)
  if (project.slug === "citacheck" && project.images.length >= 2) {
    return (
      <div
        className={`relative flex aspect-[16/10] w-full items-center justify-center gap-3 overflow-hidden bg-background-deep px-5 py-4 sm:gap-4 sm:px-7 ${borderClass}`}
      >
        <div
          aria-hidden
          className="bg-halftone pointer-events-none absolute inset-0 text-foreground/[0.045] [mask-image:radial-gradient(circle_at_center,black,transparent_78%)]"
        />
        {project.images.slice(0, 2).map((src, idx) => (
          <button
            key={src}
            type="button"
            onClick={(event) => onOpenImage(idx, event.currentTarget)}
            aria-label={`Inspect ${project.title} mobile screen ${idx + 1} of ${project.images.length}`}
            className={`relative z-10 h-full w-[42%] max-w-[144px] cursor-pointer overflow-hidden rounded-lg bg-white ring-1 ring-foreground/20 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent motion-reduce:transform-none motion-reduce:transition-none ${
              idx === 1 ? "translate-y-2" : "-translate-y-1"
            }`}
          >
            <Image
              src={src}
              alt={`${project.title} screen ${idx + 1}`}
              fill
              sizes="(min-width: 768px) 150px, 40vw"
              className="object-cover object-top"
            />
          </button>
        ))}

        <span
          aria-hidden
          className="pointer-events-none absolute bottom-3 left-3 z-20 inline-flex items-center gap-1.5 rounded-full bg-background/90 px-2.5 py-1 font-mono text-xs font-medium text-foreground ring-1 ring-foreground/12 backdrop-blur-sm"
        >
          <ImagesIcon className="h-3.5 w-3.5 text-accent" />
          <span>{shotLabel}</span>
        </span>
      </div>
    );
  }

  // Wide uncropped obsidian stage for Diner so "DIGITAL SIGNATURE PROTOCOL" is never sliced
  if (project.slug === "diner" && hasImages) {
    return (
      <div
        className={`relative aspect-[16/10] w-full shrink-0 overflow-hidden bg-[#050705] ${borderClass}`}
      >
        <button
          type="button"
          onClick={(event) => onOpenImage(0, event.currentTarget)}
          aria-label={`View ${project.title} screenshots (${shotLabel})`}
          className="group/thumb absolute inset-0 block h-full w-full cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-accent"
        >
          <span className="absolute inset-3 block overflow-hidden">
            <Image
              src={project.images[0]}
              alt={`${project.title} interface preview`}
              fill
              sizes="(min-width: 768px) 460px, 100vw"
              className="object-contain transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/thumb:scale-[1.03] motion-reduce:scale-100 motion-reduce:transition-none"
            />
          </span>

          <span
            aria-hidden
            className="pointer-events-none absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-background/90 px-2.5 py-1 font-mono text-xs font-medium text-foreground ring-1 ring-foreground/12 backdrop-blur-sm"
          >
            <ImagesIcon className="h-3.5 w-3.5 text-accent" />
            <span>{shotLabel}</span>
          </span>

          <span
            aria-hidden
            className="pointer-events-none absolute bottom-3 right-3 inline-flex h-8 w-8 items-center justify-center rounded-full bg-background/90 text-foreground ring-1 ring-foreground/12 backdrop-blur-sm transition-[color,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/thumb:scale-105 group-hover/thumb:text-accent motion-reduce:transform-none motion-reduce:transition-none"
          >
            <ExpandIcon />
          </span>
        </button>
      </div>
    );
  }

  // Full-bleed game/app artwork stage (Deucery, X-XIV, etc.)
  if (hasImages) {
    return (
      <div
        className={`relative aspect-[16/10] w-full shrink-0 overflow-hidden bg-background-deep lg:h-full ${borderClass}`}
      >
        <button
          type="button"
          onClick={(event) => onOpenImage(0, event.currentTarget)}
          aria-label={`View ${project.title} screenshots (${shotLabel})`}
          className="group/thumb absolute inset-0 block h-full w-full cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-accent"
        >
          <Image
            src={project.images[0]}
            alt={`${project.title} preview`}
            fill
            sizes={featured ? "(min-width: 1024px) 560px, 100vw" : "(min-width: 768px) 460px, 100vw"}
            className="object-cover transition-transform duration-350 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/thumb:scale-[1.035] motion-reduce:scale-100 motion-reduce:transition-none"
          />

          <span
            aria-hidden
            className="pointer-events-none absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-background/90 px-2.5 py-1 font-mono text-xs font-medium text-foreground ring-1 ring-foreground/12 backdrop-blur-sm"
          >
            <ImagesIcon className="h-3.5 w-3.5 text-accent" />
            <span>{shotLabel}</span>
          </span>

          <span
            aria-hidden
            className="pointer-events-none absolute bottom-3 right-3 inline-flex h-8 w-8 items-center justify-center rounded-full bg-background/90 text-foreground ring-1 ring-foreground/12 backdrop-blur-sm transition-[color,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/thumb:scale-105 group-hover/thumb:text-accent motion-reduce:transform-none motion-reduce:transition-none"
          >
            <ExpandIcon />
          </span>
        </button>
      </div>
    );
  }

  // Edge-to-edge typographic spec plate for image-less entries (VARStego, Panjang Umur) — zero nested card
  const plate = SPEC_PLATES[project.slug] ?? {
    metaLeft: project.tags.slice(0, 2).join(" · "),
    metaRight: project.date.slice(0, 4),
    statement: project.title,
    facts: [project.tags[0] ?? "Engineering", project.date.slice(0, 4)] as const,
  };

  return (
    <div
      className={`relative flex min-h-[196px] w-full flex-col justify-between gap-4 overflow-hidden bg-background-deep p-4 sm:aspect-[16/10] sm:p-6 lg:h-full ${borderClass}`}
    >
      <div
        aria-hidden
        className="bg-halftone pointer-events-none absolute right-0 top-0 h-44 w-44 text-accent/[0.09] [mask-image:radial-gradient(circle_at_top_right,black,transparent_72%)]"
      />
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b border-foreground/10 pb-2.5 font-mono text-xs text-foreground-subtle">
        <span>{plate.metaLeft}</span>
        <span className="text-accent-strong">{plate.metaRight}</span>
      </div>

      <p
        className={`relative z-10 font-heading text-balance font-semibold leading-tight tracking-[-0.025em] text-foreground ${
          featured ? "text-xl sm:text-[1.75rem]" : "text-lg sm:text-2xl"
        }`}
      >
        {plate.statement}
      </p>

      <div className="relative z-10 flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-foreground/10 pt-2.5 font-mono text-xs text-foreground-muted">
        <span className="inline-flex items-center gap-1.5">
          <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-accent" />
          {plate.facts[0]}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-foreground/35" />
          {plate.facts[1]}
        </span>
      </div>
    </div>
  );
}

export function ProjectRow({
  project,
  rendered,
  variant = "card",
}: {
  project: Project;
  rendered: ReactNode;
  variant?: "featured" | "card";
}) {
  const [expanded, setExpanded] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);
  const [originRect, setOriginRect] = useState<LightboxRect | null>(null);

  const hasImages = project.images.length > 0;
  const isFeatured = variant === "featured";
  const year = project.date.slice(0, 4);
  const detailsId = `project-details-${project.slug}`;

  const openImage = useCallback((index: number, el: HTMLElement | null) => {
    if (el) {
      const rect = el.getBoundingClientRect();
      setOriginRect({ left: rect.left, top: rect.top, width: rect.width, height: rect.height });
    } else {
      setOriginRect(null);
    }
    setLightboxIndex(index);
    setLightboxOpen(true);
  }, []);

  const stepImage = useCallback(
    (direction: 1 | -1) => {
      setLightboxIndex(
        (current) => (current + direction + project.images.length) % project.images.length,
      );
    },
    [project.images.length],
  );

  return (
    <article
      id={`project-${project.slug}`}
      data-project-card={project.slug}
      className="surface-card group scroll-mt-28 overflow-hidden rounded-2xl border border-foreground/12 bg-panel transition-colors duration-250 hover:border-accent/45 motion-reduce:duration-[120ms]"
    >
      <div
        className={
          isFeatured
            ? "grid grid-cols-1 lg:grid-cols-[1.15fr_1fr] lg:items-stretch"
            : "flex flex-col"
        }
      >
        <ProjectMediaStage project={project} featured={isFeatured} onOpenImage={openImage} />

        <div
          className={`flex min-w-0 flex-col justify-center gap-3 ${
            isFeatured ? "p-5 sm:p-7" : "p-5 sm:p-6"
          }`}
        >
          <div className="flex items-baseline justify-between gap-3">
            <h3
              className={`font-heading font-semibold tracking-[-0.025em] text-foreground ${
                isFeatured ? "text-2xl sm:text-[1.75rem]" : "text-xl sm:text-2xl"
              }`}
            >
              {project.title}
            </h3>
            <span className="shrink-0 font-mono text-xs tabular-nums text-foreground-subtle">
              {year}
            </span>
          </div>

          <p className="max-w-[65ch] text-pretty text-[0.95rem] leading-relaxed text-foreground-muted">
            {renderSummary(project.summary)}
          </p>

          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
            {project.tags.map((tag) => (
              <span
                key={tag}
                className="rounded-full border border-foreground/10 bg-background-deep/80 px-2.5 py-0.5 text-xs font-medium text-foreground-muted"
              >
                {tag}
              </span>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-1.5">
            {project.links?.map((link) => (
              <a
                key={link.href}
                href={link.href}
                target="_blank"
                rel="noreferrer"
                className="group/link inline-flex min-h-11 items-center gap-1.5 rounded-full bg-accent px-4 py-1.5 text-xs font-medium text-background transition-[opacity,transform] duration-150 hover:opacity-92 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent motion-reduce:transform-none sm:min-h-9 sm:px-4 [@media(pointer:coarse)]:min-h-11"
              >
                <span>{link.label}</span>
                <ArrowUpRightIcon className="h-3.5 w-3.5 transition-transform duration-150 ease-out group-hover/link:translate-x-0.5 group-hover/link:-translate-y-0.5 motion-reduce:translate-x-0 motion-reduce:translate-y-0 motion-reduce:transition-none" />
              </a>
            ))}

            <button
              type="button"
              data-project-toggle={project.slug}
              aria-expanded={expanded}
              aria-controls={detailsId}
              onClick={() => setExpanded((open) => !open)}
              className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full border border-foreground/15 bg-background px-4 py-1.5 text-xs font-medium text-foreground transition-[color,border-color,transform] duration-150 hover:border-accent hover:text-accent active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent motion-reduce:transform-none motion-reduce:duration-[120ms] sm:min-h-9 sm:px-3.5 [@media(pointer:coarse)]:min-h-11"
            >
              <span className="inline-grid text-left">
                <span aria-hidden className="invisible col-start-1 row-start-1">
                  Read details
                </span>
                <span className="col-start-1 row-start-1">
                  {expanded ? "Hide details" : "Read details"}
                </span>
              </span>
              <ChevronDownIcon
                className={`h-3.5 w-3.5 transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
                  expanded ? "rotate-180" : ""
                }`}
              />
            </button>
          </div>
        </div>
      </div>

      {/* CSS grid-template-rows disclosure: 300ms smooth open, faster 200ms close, clean instant swap in reduced motion */}
      <div
        id={detailsId}
        aria-hidden={!expanded}
        inert={!expanded}
        className={`grid transition-[grid-template-rows,opacity] motion-reduce:transition-none ${
          expanded
            ? "grid-rows-[1fr] opacity-100 duration-[300ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
            : "grid-rows-[0fr] opacity-0 duration-[200ms] ease-[cubic-bezier(0.4,0,1,1)]"
        }`}
      >
        <div className="min-h-0 overflow-hidden">
          <div
            className={`border-t border-foreground/10 px-5 py-5 transition-transform motion-reduce:translate-y-0 motion-reduce:transition-none sm:px-7 sm:py-6 ${
              expanded
                ? "translate-y-0 duration-[300ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
                : "-translate-y-1.5 duration-[180ms] ease-[cubic-bezier(0.4,0,1,1)]"
            }`}
          >
            <div className="sleek-mdx max-w-[65ch]">{rendered}</div>

            {hasImages && (
              <div className="mt-5">
                <div className={`grid gap-3 ${isFeatured ? "grid-cols-2 sm:grid-cols-4" : "grid-cols-2"}`}>
                  {project.images.map((src, idx) => (
                    <button
                      key={src}
                      type="button"
                      onClick={(event) => openImage(idx, event.currentTarget)}
                      aria-label={`Inspect ${project.title} screenshot ${idx + 1} of ${project.images.length}`}
                      className="group/shot relative aspect-[16/10] w-full cursor-pointer overflow-hidden rounded-xl border border-foreground/10 bg-background-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                    >
                      <Image
                        src={src}
                        alt={`${project.title} screenshot ${idx + 1}`}
                        fill
                        sizes="(min-width: 768px) 220px, 48vw"
                        className={`${
                          project.slug === "citacheck" || project.slug === "diner"
                            ? "object-contain p-1"
                            : "object-cover"
                        } transition-transform duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/shot:scale-[1.04] motion-reduce:scale-100 motion-reduce:transition-none`}
                      />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {hasImages && (
        <ImageLightbox
          isOpen={lightboxOpen}
          originRect={originRect}
          images={project.images}
          title={project.title}
          index={lightboxIndex}
          onStep={stepImage}
          onClose={() => setLightboxOpen(false)}
          variant="scroll"
        />
      )}
    </article>
  );
}
