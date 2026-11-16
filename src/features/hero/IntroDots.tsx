"use client";

import { useCallback, useEffect, useLayoutEffect, useRef } from "react";
import { useReducedMotion } from "framer-motion";
import { useThemeColors } from "@/hooks/useThemeColors";

const TAU = Math.PI * 2;
const MAX_DPR = 2;
const TARGET_DOTS = 1400;
const PULSE_SPEED = 2.1;
const PULSE_AMOUNT = 0.32;
const REVEAL_SECONDS = 0.9;
const REVEAL_SPREAD = 0.4;

type Dot = { x: number; y: number; phase: number; delay: number };

type Scene = {
  width: number;
  height: number;
  spacing: number;
  dots: Dot[];
};

/**
 * A square lattice turned 45°, so the dot lines run diagonally. Sizes come from
 * the viewport, so the field stays dense on any screen.
 */
function buildScene(width: number, height: number): Scene {
  const spacing = Math.max(20, Math.min(44, Math.sqrt((width * height) / TARGET_DOTS)));
  const steps = Math.ceil(Math.hypot(width, height) / spacing) + 2;
  const cx = width / 2;
  const cy = height / 2;
  const dots: Dot[] = [];

  for (let i = -steps; i <= steps; i++) {
    for (let j = -steps; j <= steps; j++) {
      const x = cx + (i - j) * spacing * Math.SQRT1_2;
      const y = cy + (i + j) * spacing * Math.SQRT1_2;
      if (x < -spacing || x > width + spacing || y < -spacing || y > height + spacing) continue;

      const travel = (x + y) / (width + height);
      dots.push({ x, y, phase: travel * 7, delay: travel * REVEAL_SPREAD });
    }
  }

  return { width, height, spacing, dots };
}

/**
 * The overlaying green sheet with dot-shaped holes in it. The holes are real
 * transparency, so the page underneath is what shows through; growing them past
 * the lattice spacing is what reveals that page at the end.
 */
export function IntroDots({
  revealing,
  onRevealed,
}: {
  revealing: boolean;
  onRevealed: () => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<Scene | null>(null);
  const revealStartRef = useRef<number | null>(null);
  const finishedRef = useRef(false);

  const { accent } = useThemeColors();
  const prefersReducedMotion = useReducedMotion();
  const accentRef = useRef(accent);
  const reducedRef = useRef(false);
  const onRevealedRef = useRef(onRevealed);

  useEffect(() => {
    accentRef.current = accent;
  }, [accent]);

  useEffect(() => {
    reducedRef.current = Boolean(prefersReducedMotion);
  }, [prefersReducedMotion]);

  useEffect(() => {
    onRevealedRef.current = onRevealed;
  }, [onRevealed]);

  const draw = useCallback((now: number) => {
    const canvas = canvasRef.current;
    const scene = sceneRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !scene || !ctx) return true;

    const { width, height, spacing, dots } = scene;
    const reduced = reducedRef.current;
    const baseRadius = spacing * 0.21;
    const coverRadius = spacing * 0.75;
    const revealStart = revealStartRef.current;
    const t = now / 1000;
    let covered = revealStart !== null;

    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = accentRef.current;
    ctx.fillRect(0, 0, width, height);

    // One path, one fill: every dot is a hole punched through the green sheet.
    ctx.globalCompositeOperation = "destination-out";
    ctx.beginPath();

    for (const dot of dots) {
      const pulse = reduced ? 1 : 1 + Math.sin(t * PULSE_SPEED - dot.phase) * PULSE_AMOUNT;
      let radius = baseRadius * pulse;

      if (revealStart !== null) {
        const elapsed = (now - revealStart) / 1000 - dot.delay;
        const progress = reduced ? 1 : Math.min(1, Math.max(0, elapsed / REVEAL_SECONDS));
        if (progress < 1) covered = false;
        radius += (coverRadius - radius) * (progress * progress * (3 - 2 * progress));
      }

      ctx.moveTo(dot.x + radius, dot.y);
      ctx.arc(dot.x, dot.y, radius, 0, TAU);
    }

    ctx.fill();
    return covered;
  }, []);

  const paint = useCallback(
    (now: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
      const width = window.innerWidth;
      const height = window.innerHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.getContext("2d")?.setTransform(dpr, 0, 0, dpr, 0, 0);
      sceneRef.current = buildScene(width, height);
      draw(now);
    },
    [draw],
  );

  useLayoutEffect(() => {
    paint(performance.now());
  }, [paint]);

  useEffect(() => {
    const handleResize = () => paint(performance.now());
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [paint]);

  useEffect(() => {
    let frame = 0;
    let stopped = false;

    const loop = (now: number) => {
      if (stopped) return;
      const covered = draw(now);
      if (covered && revealStartRef.current !== null) {
        if (!finishedRef.current) {
          finishedRef.current = true;
          onRevealedRef.current();
        }
        return;
      }
      frame = requestAnimationFrame(loop);
    };

    frame = requestAnimationFrame(loop);
    return () => {
      stopped = true;
      cancelAnimationFrame(frame);
    };
  }, [draw]);

  useEffect(() => {
    if (!revealing || revealStartRef.current !== null) return;
    revealStartRef.current = performance.now();
    if (prefersReducedMotion) onRevealedRef.current();
  }, [revealing, prefersReducedMotion]);

  return <canvas ref={canvasRef} className="intro-canvas" aria-hidden />;
}
