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
const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

function getTargetRect(vw: number, vh: number, hasMultiple: boolean): LightboxRect {
  const padX = vw < 640 ? 12 : 24;
  const padTop = vw < 640 ? 64 : 72;
  const padBottom = hasMultiple ? (vw < 640 ? 68 : 76) : padX;
  return {
    left: padX,
    top: padTop,
    width: Math.max(0, vw - padX * 2),
    height: Math.max(0, vh - padTop - padBottom),
  };
}

function getStageTransform(from: LightboxRect, to: LightboxRect) {
  if (to.width <= 0 || to.height <= 0) return { x: 0, y: 0, scale: 1 };
  const fromCx = from.left + from.width / 2;
  const fromCy = from.top + from.height / 2;
  const toCx = to.left + to.width / 2;
  const toCy = to.top + to.height / 2;
  const scale = Math.max(0.15, Math.min(1, Math.min(from.width / to.width, from.height / to.height)));
  return {
    x: fromCx - toCx,
    y: fromCy - toCy,
    scale,
  };
}

function CloseIcon() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      className="h-4 w-4"
    >
      <path d="M4 4l8 8M12 4l-8 8" />
    </svg>
  );
}

function StepChevronIcon({ direction }: { direction: "left" | "right" }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-4 w-4"
    >
      {direction === "left" ? <path d="M10 3.5 5.5 8 10 12.5" /> : <path d="M6 3.5 10.5 8 6 12.5" />}
    </svg>
  );
}

export function ImageLightbox({
  isOpen = true,
  originRect = null,
  images,
  title,
  index,
  onStep,
  onClose,
  variant = "arcade",
}: {
  isOpen?: boolean;
  originRect?: LightboxRect | null;
  images: string[];
  title: string;
  index: number;
  onStep: (direction: 1 | -1) => void;
  onClose: () => void;
  variant?: "arcade" | "scroll";
}) {
  const prefersReducedMotion = useReducedMotion();
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const hasMultiple = images.length > 1;
  const isScroll = variant === "scroll";

  const [viewport, setViewport] = useState({ width: 0, height: 0 });
  useEffect(() => {
    const update = () => setViewport({ width: window.innerWidth, height: window.innerHeight });
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  // Save/restore focus and mark background content inert while modal is open
  useEffect(() => {
    if (!isOpen) return;

    previousFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;

    const inerted: HTMLElement[] = [];
    const dialogEl = dialogRef.current;
    if (dialogEl) {
      for (const child of Array.from(document.body.children)) {
        if (child instanceof HTMLElement && child !== dialogEl && !child.contains(dialogEl) && !child.inert) {
          child.inert = true;
          inerted.push(child);
        }
      }
    }

    const focusFrame = window.requestAnimationFrame(() => {
      closeRef.current?.focus();
    });

    return () => {
      window.cancelAnimationFrame(focusFrame);
      for (const el of inerted) {
        el.inert = false;
      }
      const prev = previousFocusRef.current;
      previousFocusRef.current = null;
      if (prev && prev.isConnected) {
        prev.focus();
      }
    };
  }, [isOpen]);

  // Keyboard shortcuts + Tab focus trap inside modal
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        onClose();
        return;
      }
      if (event.key === "ArrowLeft" && hasMultiple) {
        event.stopPropagation();
        onStep(-1);
        return;
      }
      if (event.key === "ArrowRight" && hasMultiple) {
        event.stopPropagation();
        onStep(1);
        return;
      }
      if (event.key === "Tab") {
        const container = dialogRef.current;
        if (!container) return;
        const focusables = Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
          (el) => el.offsetParent !== null,
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const active = document.activeElement;
        if (event.shiftKey) {
          if (active === first || !container.contains(active)) {
            event.preventDefault();
            last.focus();
          }
        } else if (active === last || !container.contains(active)) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown, true);
    return () => window.removeEventListener("keydown", handleKeyDown, true);
  }, [isOpen, onClose, onStep, hasMultiple]);

  if (viewport.width === 0) return null;

  const targetRect = getTargetRect(viewport.width, viewport.height, hasMultiple);
  const startTransform = originRect
    ? getStageTransform(originRect, targetRect)
    : { x: 0, y: 12, scale: 0.96 };
  const openTransition = prefersReducedMotion ? { duration: 0 } : { duration: 0.34, ease: EASE };
  const closeTransition = prefersReducedMotion ? { duration: 0 } : { duration: 0.26, ease: EASE };
  const fadeTransition = prefersReducedMotion ? { duration: 0 } : { duration: 0.24, ease: EASE };

  const stageContent = (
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
          variant={variant}
        />
      </motion.div>
    </AnimatePresence>
  );

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <motion.div
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-label={`${title} image viewer`}
          className="fixed inset-0 z-[100] overflow-hidden"
          initial={{ opacity: 1 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 1, transition: { duration: prefersReducedMotion ? 0 : 0.26 } }}
        >
          {/* Smoothly fading backdrop */}
          <motion.div
            className={isScroll ? "absolute inset-0 bg-background/95 backdrop-blur-md" : "absolute inset-0 bg-background"}
            initial={prefersReducedMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0 }}
            transition={fadeTransition}
            onClick={onClose}
          />

          {/* Top HUD controls */}
          <motion.div
            className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-center justify-between gap-3 px-3 py-2.5 sm:px-6 sm:py-3.5"
            initial={prefersReducedMotion ? false : { opacity: 0, y: -6 }}
            animate={{
              opacity: 1,
              y: 0,
              transition: prefersReducedMotion ? { duration: 0 } : { duration: 0.22, delay: 0.08, ease: EASE },
            }}
            exit={prefersReducedMotion ? undefined : { opacity: 0, y: -4, transition: { duration: 0.12 } }}
          >
            {isScroll ? (
              <div className="flex min-w-0 items-baseline gap-3">
                <span className="truncate font-heading text-sm font-semibold tracking-[-0.015em] text-foreground">
                  {title}
                </span>
                <span aria-hidden className="hidden text-xs text-foreground-subtle sm:inline">
                  Scroll, pinch, or use +/− to zoom · drag to pan
                </span>
              </div>
            ) : (
              <span
                aria-hidden
                className="hidden font-mono text-[0.65rem] uppercase tracking-[0.2em] text-foreground-subtle sm:block"
              >
                Scroll, pinch, or +/- to zoom · drag to pan
              </span>
            )}

            <button
              ref={closeRef}
              type="button"
              onClick={onClose}
              className={
                isScroll
                  ? "pointer-events-auto ml-auto inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-1.5 rounded-full border border-foreground/15 bg-panel px-4 py-2 text-xs font-medium text-foreground shadow-[var(--shadow-hud)] transition-colors duration-150 hover:border-accent hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                  : "pointer-events-auto ml-auto inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-1.5 border border-foreground/25 bg-background px-3.5 py-2 font-mono text-xs font-medium uppercase tracking-[0.25em] text-foreground transition-colors duration-150 hover:border-accent hover:bg-accent hover:text-background focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              }
            >
              <CloseIcon />
              <span>Close</span>
            </button>
          </motion.div>

          {/* GPU-composited expanding & shrinking image stage */}
          <motion.div
            className="fixed z-10"
            style={{
              left: targetRect.left,
              top: targetRect.top,
              width: targetRect.width,
              height: targetRect.height,
            }}
            initial={
              prefersReducedMotion
                ? false
                : {
                    x: startTransform.x,
                    y: startTransform.y,
                    scale: startTransform.scale,
                    opacity: 0.4,
                  }
            }
            animate={{
              x: 0,
              y: 0,
              scale: 1,
              opacity: 1,
              transition: openTransition,
            }}
            exit={
              prefersReducedMotion
                ? undefined
                : {
                    x: startTransform.x,
                    y: startTransform.y,
                    scale: startTransform.scale,
                    opacity: 0,
                    transition: closeTransition,
                  }
            }
            onClick={(event) => event.stopPropagation()}
          >
            {isScroll ? (
              <div className="relative h-full w-full overflow-hidden rounded-2xl border border-foreground/12 bg-panel shadow-[var(--shadow-lightbox)]">
                {stageContent}
              </div>
            ) : (
              <Panel className="relative h-full w-full overflow-hidden bg-background-deep">
                {stageContent}
              </Panel>
            )}
          </motion.div>

          {/* Bottom step controls */}
          {hasMultiple && (
            <motion.div
              className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex items-center justify-center pb-3 sm:pb-4"
              initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
              animate={{
                opacity: 1,
                y: 0,
                transition: prefersReducedMotion ? { duration: 0 } : { duration: 0.22, delay: 0.08, ease: EASE },
              }}
              exit={prefersReducedMotion ? undefined : { opacity: 0, y: 4, transition: { duration: 0.12 } }}
            >
              {isScroll ? (
                <div
                  className="pointer-events-auto flex items-center gap-1 rounded-full border border-foreground/12 bg-panel/95 p-1 shadow-[var(--shadow-hud)] backdrop-blur-md"
                  onClick={(event) => event.stopPropagation()}
                >
                  <button
                    type="button"
                    onClick={() => onStep(-1)}
                    aria-label="Previous image"
                    className="inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-full text-foreground transition-colors duration-150 hover:bg-foreground/8 hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                  >
                    <StepChevronIcon direction="left" />
                  </button>
                  <span
                    className="min-w-14 text-center font-mono text-xs tabular-nums text-foreground-muted"
                    aria-live="polite"
                  >
                    {index + 1} / {images.length}
                  </span>
                  <button
                    type="button"
                    onClick={() => onStep(1)}
                    aria-label="Next image"
                    className="inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-full text-foreground transition-colors duration-150 hover:bg-foreground/8 hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                  >
                    <StepChevronIcon direction="right" />
                  </button>
                </div>
              ) : (
                <div
                  className="pointer-events-auto flex items-center justify-center gap-3"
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
              )}
            </motion.div>
          )}
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
