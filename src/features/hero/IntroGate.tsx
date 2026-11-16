"use client";

import {
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { usePathname } from "next/navigation";
import { useReducedMotion } from "framer-motion";
import { useGLTF } from "@react-three/drei";
import { IntroDots } from "./IntroDots";
import { markIntroFalling, markIntroSettled } from "./intro";
import { SETTLE_TIME } from "../transitions/menuTiming";

const MODEL_URL = "/models/glasses-optimized.glb";
const MIN_HOLD_MS = 450;
const LOAD_TIMEOUT_MS = 2500;
const SINK_WATCHDOG_MS = SETTLE_TIME * 1000 + 1500;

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
      markIntroSettled();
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
    if (!play || !visible || !loaded || revealing) return;

    const remaining = Math.max(0, MIN_HOLD_MS - (performance.now() - startedAt.current));
    const timer = window.setTimeout(() => setRevealing(true), remaining);
    return () => window.clearTimeout(timer);
  }, [play, visible, loaded, revealing]);

  // The dot field calls this once its holes have grown over the whole screen.
  const handleRevealed = useCallback(() => {
    setVisible(false);

    if (prefersReducedMotion) {
      markIntroSettled();
      return;
    }

    markIntroFalling();
    // Safety net: if the canvas never runs (no WebGL, failed model), the menu
    // must not stay locked away forever.
    window.setTimeout(markIntroSettled, SINK_WATCHDOG_MS);
  }, [prefersReducedMotion]);

  const handleModelReady = useCallback(() => setModelReady(true), []);

  if (!visible) return null;

  return (
    <>
      {mounted && !modelReady && (
        <Suspense fallback={null}>
          <ModelProbe onReady={handleModelReady} />
        </Suspense>
      )}
      <div className={mounted ? "intro is-live" : "intro"} aria-hidden>
        {mounted && <IntroDots revealing={revealing} onRevealed={handleRevealed} />}
      </div>
    </>
  );
}
