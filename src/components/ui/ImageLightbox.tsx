"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion, type Easing } from "framer-motion";
import { Panel, LABEL_CLASS } from "./Panel";
import { ZoomableImage } from "./ZoomableImage";
import { NavArrowButton } from "./NavArrowButton";

export type LightboxRect = {
  left: number;
  top: number;
  width: number;
  height: number;
};

const EASE: Easing = [0.16, 1, 0.3, 1];
const CROSSFADE = { duration: 0.22 };

function getTargetRect(vw: number, vh: number, hasMultiple: boolean): LightboxRect {
  const padX = vw < 640 ? 12 : 24;
  const padTop = vw < 640 ? 52 : 60;
  const padBottom = hasMultiple ? (vw < 640 ? 56 : 64) : padX;
  return {
    left: padX,
    top: padTop,
    width: Math.max(0, vw - padX * 2),
    height: Math.max(0, vh - padTop - padBottom),
  };
}

export function ImageLightbox({
  isOpen = true,
  originRect = null,
  images,
  title,
  index,
  onStep,
  onClose,
}: {
  isOpen?: boolean;
  originRect?: LightboxRect | null;
  images: string[];
  title: string;
  index: number;
  onStep: (direction: 1 | -1) => void;
  onClose: () => void;
}) {
  const prefersReducedMotion = useReducedMotion();
  const closeRef = useRef<HTMLButtonElement>(null);
  const hasMultiple = images.length > 1;

  const [viewport, setViewport] = useState({ width: 0, height: 0 });
  useEffect(() => {
    const update = () => setViewport({ width: window.innerWidth, height: window.innerHeight });
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  useEffect(() => {
    if (isOpen) {
      closeRef.current?.focus();
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        onClose();
      } else if (event.key === "ArrowLeft" && hasMultiple) {
        event.stopPropagation();
        onStep(-1);
      } else if (event.key === "ArrowRight" && hasMultiple) {
        event.stopPropagation();
        onStep(1);
      }
    };
    window.addEventListener("keydown", handleKeyDown, true);
    return () => window.removeEventListener("keydown", handleKeyDown, true);
  }, [isOpen, onClose, onStep, hasMultiple]);

  if (viewport.width === 0) return null;

  const targetRect = getTargetRect(viewport.width, viewport.height, hasMultiple);
  const startRect = originRect ?? targetRect;
  const openTransition = prefersReducedMotion ? { duration: 0 } : { duration: 0.36, ease: EASE };
  const closeTransition = prefersReducedMotion ? { duration: 0 } : { duration: 0.32, ease: EASE };
  const fadeTransition = prefersReducedMotion ? { duration: 0 } : { duration: 0.26, ease: EASE };

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={`${title} image viewer`}
          className="fixed inset-0 z-[100] overflow-hidden"
          initial={{ opacity: 1 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 1, transition: { duration: prefersReducedMotion ? 0 : 0.32 } }}
        >
          {/* Smoothly fading backdrop */}
          <motion.div
            className="absolute inset-0 bg-background"
            initial={prefersReducedMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0 }}
            transition={fadeTransition}
            onClick={onClose}
          />

          {/* Top HUD controls */}
          <motion.div
            className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-center justify-between px-3 py-3 sm:px-6 sm:py-4"
            initial={prefersReducedMotion ? false : { opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0, transition: prefersReducedMotion ? { duration: 0 } : { duration: 0.22, delay: 0.1, ease: EASE } }}
            exit={prefersReducedMotion ? undefined : { opacity: 0, y: -4, transition: { duration: 0.12 } }}
          >
            <span
              aria-hidden
              className="hidden font-mono text-[0.65rem] uppercase tracking-[0.2em] text-foreground/60 sm:block"
            >
              Scroll or pinch to zoom · drag to pan
            </span>
            <button
              ref={closeRef}
              type="button"
              onClick={onClose}
              className="pointer-events-auto ml-auto inline-flex cursor-pointer items-center gap-1.5 border border-foreground/25 bg-background px-3 py-1.5 font-mono text-xs font-medium uppercase tracking-[0.25em] text-foreground transition-colors duration-150 hover:border-accent hover:bg-accent hover:text-background focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              <span aria-hidden>✕</span>
              Close
            </button>
          </motion.div>

          {/* Expanding & shrinking image stage — pixel-aligned to thumbnail rect */}
          <motion.div
            className="fixed z-10"
            initial={
              prefersReducedMotion
                ? targetRect
                : {
                    left: startRect.left,
                    top: startRect.top,
                    width: startRect.width,
                    height: startRect.height,
                    opacity: 1,
                  }
            }
            animate={{
              left: targetRect.left,
              top: targetRect.top,
              width: targetRect.width,
              height: targetRect.height,
              opacity: 1,
              transition: openTransition,
            }}
            exit={
              prefersReducedMotion
                ? undefined
                : {
                    left: startRect.left,
                    top: startRect.top,
                    width: startRect.width,
                    height: startRect.height,
                    opacity: 0,
                    transition: {
                      left: closeTransition,
                      top: closeTransition,
                      width: closeTransition,
                      height: closeTransition,
                      opacity: { duration: 0.08, delay: 0.24 },
                    },
                  }
            }
            onClick={(event) => event.stopPropagation()}
          >
            <Panel className="relative h-full w-full overflow-hidden bg-background-deep">
              <AnimatePresence initial={false} mode="wait">
                <motion.div
                  key={images[index]}
                  className="absolute inset-0"
                  initial={prefersReducedMotion ? false : { opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={prefersReducedMotion ? undefined : { opacity: 0 }}
                  transition={prefersReducedMotion ? { duration: 0 } : CROSSFADE}
                >
                  <ZoomableImage
                    src={images[index]}
                    alt={`${title} screenshot ${index + 1} of ${images.length}, enlarged`}
                  />
                </motion.div>
              </AnimatePresence>
            </Panel>
          </motion.div>

          {/* Bottom step controls */}
          {hasMultiple && (
            <motion.div
              className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex items-center justify-center pb-3 sm:pb-4"
              initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0, transition: prefersReducedMotion ? { duration: 0 } : { duration: 0.22, delay: 0.1, ease: EASE } }}
              exit={prefersReducedMotion ? undefined : { opacity: 0, y: 4, transition: { duration: 0.12 } }}
            >
              <div
                className="pointer-events-auto flex items-center justify-center gap-4"
                onClick={(event) => event.stopPropagation()}
              >
                <NavArrowButton
                  direction="left"
                  onClick={() => onStep(-1)}
                  ariaLabel="Previous image"
                  size="text-3xl"
                />
                <span className={LABEL_CLASS} aria-live="polite">
                  {String(index + 1).padStart(2, "0")} / {String(images.length).padStart(2, "0")}
                </span>
                <NavArrowButton
                  direction="right"
                  onClick={() => onStep(1)}
                  ariaLabel="Next image"
                  size="text-3xl"
                />
              </div>
            </motion.div>
          )}
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
