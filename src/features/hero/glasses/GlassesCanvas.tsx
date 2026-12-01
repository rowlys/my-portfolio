"use client";

import { Suspense, useRef, type RefObject } from "react";
import * as THREE from "three";
import { Canvas } from "@react-three/fiber";
import { FALL_START_Y_OFFSET, GlassesModel, type LensTarget } from "./GlassesModel";
import { GlassesGlyph } from "./GlassesGlyph";
import { CanvasBoundary } from "./CanvasBoundary";
import { CameraRig, type DiscNdc } from "./CameraRig";
import { useIntroPhase } from "../intro";

export function GlassesCanvas({
  active = false,
  centered = false,
  hoveredIndex = null,
  discNdcRef,
  discStageRef,
  onLanded,
  onMoveStart,
}: {
  active?: boolean;
  centered?: boolean;
  hoveredIndex?: number | null;
  discNdcRef?: RefObject<DiscNdc>;
  discStageRef?: RefObject<HTMLDivElement | null>;
  onLanded?: () => void;
  onMoveStart?: () => void;
}) {
  const lensRef = useRef<LensTarget | null>(null);
  const modelRadiusRef = useRef(1);
  const glassesPosRef = useRef(new THREE.Vector3(0, FALL_START_Y_OFFSET, 0));
  const phase = useIntroPhase();

  return (
    <div className="pointer-events-none relative h-full w-full">
      <CanvasBoundary
        fallback={
          <div className="flex h-full w-full items-center justify-center p-8">
            <GlassesGlyph />
          </div>
        }
      >
        <Canvas
          dpr={[1, 2]}
          frameloop={phase === "boot" ? "never" : "always"}
          gl={{ antialias: true, alpha: true, stencil: true }}
          camera={{ position: [0, 0, 6], fov: 32 }}
          style={{ pointerEvents: "none" }}
        >
          <ambientLight intensity={0.65} />
          <directionalLight position={[3, 4, 5]} intensity={2.4} />
          <directionalLight position={[-4, -2, -3]} intensity={0.4} />
          <Suspense fallback={null}>
            <GlassesModel
              active={active}
              centered={centered}
              hoveredIndex={hoveredIndex}
              lensRef={lensRef}
              modelRadiusRef={modelRadiusRef}
              glassesPosRef={glassesPosRef}
              discNdcRef={discNdcRef}
            />
          </Suspense>
          <CameraRig
            active={active}
            centered={centered}
            lensRef={lensRef}
            modelRadiusRef={modelRadiusRef}
            glassesPosRef={glassesPosRef}
            discNdcRef={discNdcRef}
            discStageRef={discStageRef}
            onLanded={onLanded}
            onMoveStart={onMoveStart}
          />
        </Canvas>
      </CanvasBoundary>
    </div>
  );
}
