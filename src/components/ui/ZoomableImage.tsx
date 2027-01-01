"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import Image from "next/image";

const MIN_SCALE = 1;
const MAX_SCALE = 4;
const ZOOM_STEP = 1.35;
const DOUBLE_CLICK_SCALE = 2.5;
const WHEEL_SENSITIVITY = 0.0015;
const DOUBLE_TAP_MS = 300;
const DOUBLE_TAP_DIST = 28;
const TAP_MOVE_THRESHOLD = 10;

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function applyZoom(
  prev: { scale: number; offset: { x: number; y: number } },
  point: { x: number; y: number },
  targetScale: number,
) {
  const newScale = clamp(targetScale, MIN_SCALE, MAX_SCALE);
  if (newScale <= MIN_SCALE) {
    return prev.scale === MIN_SCALE && prev.offset.x === 0 && prev.offset.y === 0
      ? prev
      : { scale: MIN_SCALE, offset: { x: 0, y: 0 } };
  }
  if (newScale === prev.scale) return prev;
  const ratio = newScale / prev.scale;
  return {
    scale: newScale,
    offset: {
      x: point.x - (point.x - prev.offset.x) * ratio,
      y: point.y - (point.y - prev.offset.y) * ratio,
    },
  };
}

export function ZoomableImage({
  src,
  alt,
  variant = "arcade",
}: {
  src: string;
  alt: string;
  variant?: "arcade" | "scroll";
}) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const [transform, setTransform] = useState({ scale: 1, offset: { x: 0, y: 0 } });
  const [isDragging, setIsDragging] = useState(false);
  const pointersRef = useRef(new Map<number, { x: number; y: number }>());
  const dragRef = useRef<{
    startOffset: { x: number; y: number };
    startPoint: { x: number; y: number };
  } | null>(null);
  const pinchRef = useRef<{ startScale: number; startDistance: number } | null>(null);
  const pointerDownPosRef = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const lastTouchTapRef = useRef<{ time: number; x: number; y: number } | null>(null);

  const zoomAt = useCallback((point: { x: number; y: number }, targetScale: number) => {
    setTransform((prev) => applyZoom(prev, point, targetScale));
  }, []);

  const zoomCenter = useCallback((factor: number) => {
    const el = viewportRef.current;
    const center = el
      ? { x: el.clientWidth / 2, y: el.clientHeight / 2 }
      : { x: 0, y: 0 };
    setTransform((prev) => applyZoom(prev, center, prev.scale * factor));
  }, []);

  const resetZoom = useCallback(() => {
    setTransform({ scale: 1, offset: { x: 0, y: 0 } });
  }, []);

  const resetGestures = useCallback(() => {
    pointersRef.current.clear();
    dragRef.current = null;
    pinchRef.current = null;
    pointerDownPosRef.current = null;
    setIsDragging(false);
  }, []);

  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const handleWheel = (event: WheelEvent) => {
      event.preventDefault();
      const rect = el.getBoundingClientRect();
      const point = { x: event.clientX - rect.left, y: event.clientY - rect.top };
      const factor = Math.exp(-event.deltaY * WHEEL_SENSITIVITY);
      setTransform((prev) => applyZoom(prev, point, prev.scale * factor));
    };
    el.addEventListener("wheel", handleWheel, { passive: false });
    return () => el.removeEventListener("wheel", handleWheel);
  }, []);

  // Reset gestures if the window loses focus mid-drag and support keyboard zoom
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.key === "+" || event.key === "=") {
        event.preventDefault();
        zoomCenter(ZOOM_STEP);
      } else if (event.key === "-" || event.key === "_") {
        event.preventDefault();
        zoomCenter(1 / ZOOM_STEP);
      } else if (event.key === "0") {
        event.preventDefault();
        resetZoom();
      }
    };

    window.addEventListener("blur", resetGestures);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("blur", resetGestures);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [resetGestures, resetZoom, zoomCenter]);

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    pointersRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY });

    if (pointersRef.current.size === 1) {
      pointerDownPosRef.current = { x: event.clientX, y: event.clientY, moved: false };
    } else {
      pointerDownPosRef.current = null;
      lastTouchTapRef.current = null;
    }

    if (pointersRef.current.size === 2) {
      const [a, b] = Array.from(pointersRef.current.values());
      pinchRef.current = {
        startScale: transform.scale,
        startDistance: Math.hypot(a.x - b.x, a.y - b.y),
      };
      dragRef.current = null;
      setIsDragging(false);
    } else if (pointersRef.current.size === 1 && transform.scale > 1) {
      dragRef.current = {
        startOffset: transform.offset,
        startPoint: { x: event.clientX, y: event.clientY },
      };
      setIsDragging(true);
    }
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!pointersRef.current.has(event.pointerId)) return;
    pointersRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY });

    if (pointerDownPosRef.current) {
      const dist = Math.hypot(
        event.clientX - pointerDownPosRef.current.x,
        event.clientY - pointerDownPosRef.current.y,
      );
      if (dist > TAP_MOVE_THRESHOLD) {
        pointerDownPosRef.current.moved = true;
      }
    }

    if (pointersRef.current.size === 2 && pinchRef.current) {
      if (pinchRef.current.startDistance === 0) return;
      const [a, b] = Array.from(pointersRef.current.values());
      const distance = Math.hypot(a.x - b.x, a.y - b.y);
      const rect = viewportRef.current?.getBoundingClientRect();
      if (!rect) return;
      const midpoint = { x: (a.x + b.x) / 2 - rect.left, y: (a.y + b.y) / 2 - rect.top };
      zoomAt(midpoint, pinchRef.current.startScale * (distance / pinchRef.current.startDistance));
    } else if (pointersRef.current.size === 1 && dragRef.current) {
      const drag = dragRef.current;
      const dx = event.clientX - drag.startPoint.x;
      const dy = event.clientY - drag.startPoint.y;
      setTransform((prev) => ({
        ...prev,
        offset: { x: drag.startOffset.x + dx, y: drag.startOffset.y + dy },
      }));
    }
  };

  const endPointer = (event: ReactPointerEvent<HTMLDivElement>) => {
    const isCompletedTap =
      event.type === "pointerup" &&
      event.pointerType === "touch" &&
      pointersRef.current.size === 1 &&
      pointerDownPosRef.current &&
      !pointerDownPosRef.current.moved;

    pointersRef.current.delete(event.pointerId);
    if (pointersRef.current.size < 2) pinchRef.current = null;
    if (pointersRef.current.size === 0) {
      dragRef.current = null;
      pointerDownPosRef.current = null;
      setIsDragging(false);
    }

    if (isCompletedTap) {
      const now = performance.now();
      const prevTap = lastTouchTapRef.current;
      if (
        prevTap &&
        now - prevTap.time <= DOUBLE_TAP_MS &&
        Math.hypot(event.clientX - prevTap.x, event.clientY - prevTap.y) <= DOUBLE_TAP_DIST
      ) {
        lastTouchTapRef.current = null;
        const rect = viewportRef.current?.getBoundingClientRect();
        if (rect) {
          if (transform.scale > 1) {
            resetZoom();
          } else {
            zoomAt(
              { x: event.clientX - rect.left, y: event.clientY - rect.top },
              DOUBLE_CLICK_SCALE,
            );
          }
        }
      } else {
        lastTouchTapRef.current = { time: now, x: event.clientX, y: event.clientY };
      }
    }
  };

  const handleDoubleClick = (event: ReactMouseEvent<HTMLDivElement>) => {
    const rect = viewportRef.current?.getBoundingClientRect();
    if (!rect) return;
    if (transform.scale > 1) {
      resetZoom();
    } else {
      zoomAt({ x: event.clientX - rect.left, y: event.clientY - rect.top }, DOUBLE_CLICK_SCALE);
    }
  };

  const zoomed = transform.scale > 1;
  const atMin = transform.scale <= MIN_SCALE;
  const atMax = transform.scale >= MAX_SCALE;
  const isScroll = variant === "scroll";

  const toolbarClass = isScroll
    ? "flex items-center gap-0.5 rounded-full border border-foreground/12 bg-panel/90 p-1 shadow-[var(--shadow-hud)] backdrop-blur-md"
    : "flex items-center gap-0.5 border border-foreground/20 bg-background/95 p-0.5";

  const btnBase = isScroll
    ? "inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-full text-foreground transition-colors duration-150 hover:bg-foreground/8 hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-40"
    : "inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center text-foreground transition-colors duration-150 hover:bg-accent hover:text-background focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-40";

  return (
    <div className="relative h-full w-full overflow-hidden">
      <div
        ref={viewportRef}
        className="absolute inset-0 touch-none select-none"
        style={{ cursor: zoomed ? (isDragging ? "grabbing" : "grab") : "zoom-in" }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={endPointer}
        onPointerCancel={endPointer}
        onLostPointerCapture={endPointer}
        onDoubleClick={handleDoubleClick}
      >
        <div
          className="relative h-full w-full"
          style={{
            transform: `translate3d(${transform.offset.x}px, ${transform.offset.y}px, 0) scale(${transform.scale})`,
            transformOrigin: "0 0",
          }}
        >
          <Image src={src} alt={alt} fill sizes="98vw" style={{ objectFit: "contain" }} draggable={false} />
        </div>
      </div>

      {/* Accessible zoom controls for keyboard and single-pointer users */}
      <div
        role="group"
        aria-label="Zoom controls"
        className={`absolute bottom-3 left-3 z-10 ${toolbarClass}`}
        onClick={(event) => event.stopPropagation()}
      >
        <button
          type="button"
          onClick={() => zoomCenter(1 / ZOOM_STEP)}
          disabled={atMin}
          aria-label="Zoom out"
          className={btnBase}
        >
          <svg
            aria-hidden
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            className="h-4 w-4"
          >
            <path d="M3.5 8h9" />
          </svg>
        </button>

        <button
          type="button"
          onClick={resetZoom}
          disabled={atMin}
          aria-label={`Reset zoom, currently ${Math.round(transform.scale * 100)} percent`}
          className={`inline-flex min-h-11 cursor-pointer items-center justify-center px-2 font-mono text-xs tabular-nums text-foreground-muted transition-colors duration-150 hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-default ${
            isScroll ? "rounded-full" : ""
          }`}
        >
          {Math.round(transform.scale * 100)}%
        </button>

        <button
          type="button"
          onClick={() => zoomCenter(ZOOM_STEP)}
          disabled={atMax}
          aria-label="Zoom in"
          className={btnBase}
        >
          <svg
            aria-hidden
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            className="h-4 w-4"
          >
            <path d="M8 3.5v9M3.5 8h9" />
          </svg>
        </button>
      </div>
    </div>
  );
}
