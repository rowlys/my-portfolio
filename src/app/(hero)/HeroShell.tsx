"use client";

import { useEffect, useLayoutEffect, type ReactNode } from "react";
import { Hero } from "@/features/hero/Hero";
import { IntroGate } from "@/features/hero/IntroGate";
import { profile } from "@/content/profile";
import { markWarm } from "@/features/transitions/coldLoad";

export function HeroShell({
  fontClassName,
  children,
}: {
  fontClassName: string;
  children: ReactNode;
}) {
  useEffect(() => {
    markWarm();
  }, []);

  // Expose Arcade Mode font variables on <html> so portals (e.g. ImageLightbox) inherit them
  useLayoutEffect(() => {
    const tokens = fontClassName.split(/\s+/).filter(Boolean);
    document.documentElement.classList.add(...tokens);
    return () => {
      document.documentElement.classList.remove(...tokens);
    };
  }, [fontClassName]);

  return (
    <div className={`${fontClassName} contents`}>
      <Hero profile={profile} />
      <IntroGate />
      {children}
    </div>
  );
}
