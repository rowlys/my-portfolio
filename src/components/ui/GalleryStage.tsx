"use client";

import { useCallback, useRef, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { CornerTicks } from "./CornerTicks";
import { ImageLightbox, type LightboxRect } from "./ImageLightbox";

const CROSSFADE = { duration: 0.22 };

function readRect(el: HTMLElement | null): LightboxRect | null {
  if (!el) return null;
  const rect = el.getBoundingClientRect();
  return { left: rect.left, top: rect.top, width: rect.width, height: rect.height };
}

export function GalleryStage({ images, title }: { images: string[]; title: string }) {
  const prefersReducedMotion = useReducedMotion();
  const imageWrapRef = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [originRect, setOriginRect] = useState<LightboxRect | null>(null);
  const hasMultiple = images.length > 1;

  const step = (direction: 1 | -1) => setIndex((current) => (current + direction + images.length) % images.length);

  const openLightbox = useCallback(() => {
    setOriginRect(readRect(imageWrapRef.current));
    setLightboxOpen(true);
  }, []);

  const closeLightbox = useCallback(() => {
    setOriginRect(readRect(imageWrapRef.current));
    setLightboxOpen(false);
  }, []);

  return (
    <div className="flex flex-col">
      <div className="relative border border-foreground/30 bg-background-deep shadow-[6px_6px_0_var(--accent)]">
        <CornerTicks />

        <button
          type="button"
          onClick={openLightbox}
          aria-label={`View ${title} screenshots enlarged`}
          className="group relative block aspect-[16/10] w-full cursor-pointer overflow-hidden bg-background-deep p-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:aspect-[16/11] sm:p-4"
        >
          <div ref={imageWrapRef} className="relative h-full w-full">
            <AnimatePresence initial={false} mode="wait">
              <motion.div
                key={images[index]}
                className="absolute inset-0"
                initial={prefersReducedMotion ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={prefersReducedMotion ? undefined : { opacity: 0 }}
                transition={prefersReducedMotion ? { duration: 0 } : CROSSFADE}
              >
                <Image
                  src={images[index]}
                  alt={`${title} screenshot ${index + 1} of ${images.length}`}
                  fill
                  sizes="(min-width: 1280px) 45vw, (min-width: 768px) 60vw, 100vw"
                  style={{ objectFit: "contain" }}
                  priority={index === 0}
                />
              </motion.div>
            </AnimatePresence>
          </div>
        </button>

        {/* Integrated stage footer bar */}
        <div className="flex items-center justify-between border-t border-foreground/20 bg-panel px-3 py-1.5">
          <div className="flex items-center gap-1">
            {hasMultiple ? (
              <>
                <button
                  type="button"
                  onClick={() => step(-1)}
                  aria-label="Previous image"
                  className="inline-flex h-9 w-9 cursor-pointer items-center justify-center border border-foreground/20 font-mono text-xs text-foreground transition-colors duration-150 hover:border-accent hover:bg-accent hover:text-background focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                >
                  ←
                </button>
                <button
                  type="button"
                  onClick={() => step(1)}
                  aria-label="Next image"
                  className="inline-flex h-9 w-9 cursor-pointer items-center justify-center border border-foreground/20 font-mono text-xs text-foreground transition-colors duration-150 hover:border-accent hover:bg-accent hover:text-background focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                >
                  →
                </button>
                <span
                  className="ml-2 font-mono text-[0.7rem] uppercase tracking-[0.2em] text-foreground/70 tabular-nums"
                  aria-live="polite"
                >
                  {String(index + 1).padStart(2, "0")} / {String(images.length).padStart(2, "0")}
                </span>
              </>
            ) : (
              <span className="font-mono text-[0.7rem] uppercase tracking-[0.2em] text-foreground/60">
                01 / 01
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={openLightbox}
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 px-2.5 font-mono text-[0.7rem] uppercase tracking-[0.18em] text-foreground/75 transition-colors duration-150 hover:bg-foreground hover:text-background focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            <span>Examine</span>
            <span aria-hidden>↗</span>
          </button>
        </div>
      </div>

      <ImageLightbox
        isOpen={lightboxOpen}
        originRect={originRect}
        images={images}
        title={title}
        index={index}
        onStep={step}
        onClose={closeLightbox}
      />
    </div>
  );
}
