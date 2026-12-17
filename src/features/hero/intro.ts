"use client";

import { useSyncExternalStore } from "react";

/**
 * boot     — loading screen up, nothing but dots
 * falling  — dots cleared, the glasses are sinking into the middle
 * settled  — glasses at rest, the menu and name are allowed in
 */
export type IntroPhase = "boot" | "falling" | "settled";

let phase: IntroPhase = "boot";
const listeners = new Set<() => void>();

function setPhase(next: IntroPhase) {
  if (phase === next) return;
  phase = next;
  listeners.forEach((listener) => listener());
}

export function markIntroFalling() {
  if (phase === "boot") setPhase("falling");
}

export function markIntroSettled() {
  if (phase !== "settled") setPhase("settled");
}

function subscribe(onStoreChange: () => void) {
  listeners.add(onStoreChange);
  return () => listeners.delete(onStoreChange);
}

function getSnapshot() {
  return phase;
}

function getServerSnapshot(): IntroPhase {
  return "boot";
}

export function getIntroPhase(): IntroPhase {
  return phase;
}

export function useIntroPhase() {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
