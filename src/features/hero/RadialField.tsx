"use client";

import { useMemo, type RefObject } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Halftone, RegMark } from "@/components/ui/Print";

export function GlassesDisc({
  show = true,
  discStageRef,
}: {
  show?: boolean;
  discStageRef?: RefObject<HTMLDivElement | null>;
}) {
  const prefersReducedMotion = useReducedMotion();
  const visible = Boolean(prefersReducedMotion) || show;

  // Start off the top edge (where the glasses begin their fall) so it never flashes
  // at center before CameraRig projects the first frame.
  const initialStageStyle = useMemo(
    () => ({
      transform: prefersReducedMotion
        ? "translate3d(-50%, -50%, 0)"
        : "translate3d(-50%, -220%, 0)",
    }),
    [prefersReducedMotion],
  );

  const fadeTransition = prefersReducedMotion
    ? { duration: 0 }
    : visible
      ? { duration: 0.25, ease: [0.22, 1, 0.36, 1] as const }
      : { duration: 0.2 };

  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
      {/* Circular Stage centered directly behind the glasses (follows live NDC from CameraRig) */}
      <div
        ref={discStageRef}
        className="absolute left-1/2 top-1/2 h-[28vh] w-[28vh] will-change-transform md:h-[min(38vw,54vh)] md:w-[min(38vw,54vh)]"
        style={initialStageStyle}
      >
        <div className="relative h-full w-full">
          {/* Main disc with bold graphic green offset shadow */}
          <motion.div
            className="absolute inset-0 overflow-hidden rounded-full border-2 border-foreground/80 bg-[#e6dfd0] shadow-[8px_8px_0_var(--accent)] dark:bg-[#1c221d] md:shadow-[14px_14px_0_var(--accent)]"
            initial={false}
            animate={visible ? { opacity: 1 } : { opacity: 0 }}
            transition={fadeTransition}
          >
            {/* Subtle inner halftone texture */}
            <div className="absolute inset-0 bg-halftone text-foreground/[0.12] [mask-image:radial-gradient(circle_at_26%_26%,black_5%,transparent_72%)]" />
          </motion.div>
        </div>
      </div>
    </div>
  );
}

export function RadialField() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      {/* Base ambient ground */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(120% 120% at 30% 50%, var(--background) 45%, var(--background-deep) 100%)",
        }}
      />

      {/* Subtle ambient halftone wash */}
      <Halftone className="inset-0 text-foreground/[0.12] [mask-image:radial-gradient(ellipse_75%_75%_at_80%_20%,black_10%,transparent_75%)]" />
      <Halftone className="inset-0 text-foreground/[0.09] [mask-image:radial-gradient(ellipse_60%_60%_at_18%_82%,black_10%,transparent_72%)]" />

      {/* Oversized ghosted marquee watermark */}
      <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 select-none overflow-hidden opacity-[0.045]">
        <div
          className="animate-marquee-rtl flex w-max whitespace-nowrap font-hero-menu text-[clamp(8rem,22vw,20rem)] font-black italic uppercase leading-none tracking-[-0.03em] text-foreground"
          style={{ animationDuration: "48s" }}
        >
          <span className="pr-24">BASTEN ANDIKA SALIM</span>
          <span className="pr-24">BASTEN ANDIKA SALIM</span>
          <span className="pr-24">BASTEN ANDIKA SALIM</span>
          <span className="pr-24">BASTEN ANDIKA SALIM</span>
        </div>
      </div>

      {/* Corner registration marks */}
      <RegMark className="left-3 top-3 text-foreground/30 sm:left-4 sm:top-4" />
      <RegMark className="right-3 top-3 text-foreground/30 sm:right-4 sm:top-4" />
      <RegMark className="bottom-3 left-3 text-foreground/30 sm:bottom-4 sm:left-4" />
      <RegMark className="bottom-3 right-3 text-foreground/30 sm:bottom-4 sm:right-4" />
    </div>
  );
}
