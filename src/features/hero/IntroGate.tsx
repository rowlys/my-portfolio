"use client";

import { Suspense, useCallback, useEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import { usePathname } from "next/navigation";
import { useReducedMotion } from "framer-motion";
import { useGLTF } from "@react-three/drei";
import { markIntroDone } from "./intro";

const MODEL_URL = "/models/glasses-optimized.glb";
const MIN_HOLD_MS = 450;
const REVEAL_MS = 700;
const LOAD_TIMEOUT_MS = 2500;
const COLUMNS = 16;
const ROWS = 11;

const DOTS = Array.from({ length: COLUMNS * ROWS }, (_, index) => ({
  key: index,
  col: index % COLUMNS,
}));

/**
 * Reads the model through the same cache entry the canvas uses, so the file is
 * fetched once and the intro can wait for the exact moment it is ready.
 */
function ModelProbe({ onReady }: { onReady: () => void }) {
  useGLTF(MODEL_URL);

  useEffect(() => {
    onReady();
  }, [onReady]);

  return null;
}

/**
 * True only after hydration, so the model probe never runs during server
 * rendering (where a relative asset URL cannot be fetched).
 */
const subscribeToClient = () => () => {};
function useHydrated() {
  return useSyncExternalStore(
    subscribeToClient,
    () => true,
    () => false,
  );
}

export function IntroGate() {
  const pathname = usePathname();
  const prefersReducedMotion = useReducedMotion();
  const [play] = useState(() => pathname === "/");
  const mounted = useHydrated();
  const [fontsReady, setFontsReady] = useState(false);
  const [modelReady, setModelReady] = useState(false);
  const [timedOut, setTimedOut] = useState(false);
  const [visible, setVisible] = useState(play);
  const [revealing, setRevealing] = useState(false);
  const startedAt = useRef(0);

  useEffect(() => {
    if (!play) {
      markIntroDone();
      return;
    }

    startedAt.current = performance.now();
    let cancelled = false;

    document.fonts?.ready.then(() => {
      if (!cancelled) setFontsReady(true);
    });

    const timer = window.setTimeout(() => setTimedOut(true), LOAD_TIMEOUT_MS);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [play]);

  const loaded = timedOut || (fontsReady && modelReady);

  useEffect(() => {
    if (!play || !visible || !loaded) return;

    const remaining = Math.max(0, MIN_HOLD_MS - (performance.now() - startedAt.current));
    const revealTimer = window.setTimeout(() => setRevealing(true), remaining);
    const doneTimer = window.setTimeout(
      () => {
        setVisible(false);
        markIntroDone();
      },
      remaining + (prefersReducedMotion ? 0 : REVEAL_MS),
    );

    return () => {
      window.clearTimeout(revealTimer);
      window.clearTimeout(doneTimer);
    };
  }, [play, visible, loaded, prefersReducedMotion]);

  const handleModelReady = useCallback(() => setModelReady(true), []);

  if (!visible) return null;

  return (
    <>
      {mounted && !modelReady && (
        <Suspense fallback={null}>
          <ModelProbe onReady={handleModelReady} />
        </Suspense>
      )}
      <div className={revealing ? "intro is-revealing" : "intro"} aria-hidden>
        <div className="intro-dots">
          {DOTS.map(({ key, col }) => (
            <span key={key} className="intro-dot" style={{ "--col": col } as CSSProperties} />
          ))}
        </div>
      </div>
    </>
  );
}
