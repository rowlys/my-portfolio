"use client";

import { useCallback, useState, type ReactNode } from "react";
import Image from "next/image";
import { AnimatePresence, motion, useReducedMotion, type Easing } from "framer-motion";
import type { Project } from "@/lib/types";
import { ImageLightbox, type LightboxRect } from "@/components/ui/ImageLightbox";
import { ArrowUpRightIcon, ChevronDownIcon, ExpandIcon } from "./Icons";

const EASE: Easing = [0.22, 1, 0.36, 1];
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
        className="text-accent underline decoration-accent/40 underline-offset-4 transition-colors duration-150 hover:decoration-accent"
      >
        {link[1]}
      </a>
    );
  });
}

export function ProjectRow({
  project,
  rendered,
}: {
  project: Project;
  rendered: ReactNode;
}) {
  const prefersReducedMotion = useReducedMotion();
  const [expanded, setExpanded] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);
  const [originRect, setOriginRect] = useState<LightboxRect | null>(null);

  const hasImages = project.images.length > 0;
  const year = project.date.slice(0, 4);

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
      setLightboxIndex((current) => (current + direction + project.images.length) % project.images.length);
    },
    [project.images.length],
  );

  return (
    <article className="group rounded-2xl border border-foreground/10 bg-panel transition-colors duration-200 hover:border-foreground/20">
      <div className="p-5 sm:p-6">
        <div
          className={
            hasImages
              ? "grid grid-cols-1 gap-5 md:grid-cols-[240px_1fr] md:items-start md:gap-7"
              : "flex flex-col"
          }
        >
          {hasImages && (
            <button
              type="button"
              onClick={(event) => openImage(0, event.currentTarget)}
              aria-label={`View ${project.title} screenshot enlarged`}
              className="group/thumb relative aspect-[16/10] w-full cursor-pointer overflow-hidden rounded-xl border border-foreground/10 bg-background-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              <Image
                src={project.images[0]}
                alt={`${project.title} preview`}
                fill
                sizes="(min-width: 768px) 240px, 100vw"
                className="object-cover transition-transform duration-300 ease-out group-hover/thumb:scale-[1.03]"
              />
              <span
                aria-hidden
                className="pointer-events-none absolute bottom-2 right-2 inline-flex h-7 w-7 items-center justify-center rounded-full bg-background/85 text-foreground opacity-0 transition-opacity duration-150 group-hover/thumb:opacity-100 group-focus-visible/thumb:opacity-100"
              >
                <ExpandIcon />
              </span>
            </button>
          )}

          <div className="flex min-w-0 flex-col gap-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="text-xl font-semibold tracking-[-0.02em] text-foreground sm:text-2xl">
                {project.title}
              </h3>
              <span className="font-mono text-xs tabular-nums text-foreground/50">{year}</span>
            </div>

            <p className="max-w-[65ch] text-pretty text-[0.95rem] leading-relaxed text-foreground/75">
              {renderSummary(project.summary)}
            </p>

            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              {project.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full border border-foreground/10 bg-background-deep/70 px-2.5 py-0.5 text-xs font-medium text-foreground/75"
                >
                  {tag}
                </span>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                aria-expanded={expanded}
                onClick={() => setExpanded((open) => !open)}
                className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full border border-foreground/15 bg-background px-3.5 py-1.5 text-xs font-medium text-foreground transition-colors duration-150 hover:border-accent hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                <span>{expanded ? "Hide details" : "Read details"}</span>
                <ChevronDownIcon
                  className={`h-3.5 w-3.5 transition-transform duration-200 ${expanded ? "rotate-180" : ""}`}
                />
              </button>

              {project.links?.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-accent/10 px-3.5 py-1.5 text-xs font-medium text-accent transition-colors duration-150 hover:bg-accent hover:text-background focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                >
                  <span>{link.label}</span>
                  <ArrowUpRightIcon className="h-3.5 w-3.5" />
                </a>
              ))}
            </div>
          </div>
        </div>

        <AnimatePresence initial={false}>
          {expanded && (
            <motion.div
              key="details"
              initial={prefersReducedMotion ? false : { height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={prefersReducedMotion ? undefined : { height: 0, opacity: 0 }}
              transition={prefersReducedMotion ? { duration: 0 } : { duration: 0.28, ease: EASE }}
              className="overflow-hidden"
            >
              <div className="mt-5 border-t border-foreground/10 pt-5">
                <div className="sleek-mdx max-w-[65ch]">{rendered}</div>

                {hasImages && (
                  <div className="mt-5">
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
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
                            className="object-cover transition-transform duration-200 group-hover/shot:scale-[1.04]"
                          />
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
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
        />
      )}
    </article>
  );
}
