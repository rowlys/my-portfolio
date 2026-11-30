"use client";

import { useRef, type RefObject } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { useReducedMotion } from "framer-motion";
import { ZOOM_LAMBDA, ZOOM_OUT_LAMBDA } from "../../transitions/menuTiming";
import { useIntroPhase } from "../intro";
import type { LensTarget } from "./GlassesModel";

const IDLE_FILL_FRACTION = 0.54;
const IDLE_NDC_X = -0.4;
const IDLE_NDC_Y = 0;
const COMPACT_IDLE_FILL_FRACTION = 0.29;
const COMPACT_IDLE_NDC_Y = 0.58;
const LANDING_FILL_FRACTION = 0.5;
const CIRCLE_STAMP_HOLD = 0.42;
const GLIDE_DURATION = 0.65;
const MENU_WAKE_OFFSET = 0.24;
const LENS_OVERSHOOT = 0.32;
const ZOOM_OUT_SETTLE_THRESHOLD = 0.055;
const MAX_DELTA = 1 / 30;

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export type DiscNdc = { x: number; y: number };

export function CameraRig({
  active,
  centered = false,
  lensRef,
  modelRadiusRef,
  discNdcRef,
  discStageRef,
  onLanded,
  onMoveStart,
}: {
  active: boolean;
  centered?: boolean;
  lensRef: RefObject<LensTarget | null>;
  modelRadiusRef: RefObject<number>;
  discNdcRef?: RefObject<DiscNdc>;
  discStageRef?: RefObject<HTMLDivElement | null>;
  onLanded?: () => void;
  onMoveStart?: () => void;
}) {
  const { camera, size } = useThree();
  const prefersReducedMotion = useReducedMotion();
  const phase = useIntroPhase();
  const progress = useRef(active ? 1 : 0);
  const landedNotifiedRef = useRef(false);
  const moveNotifiedRef = useRef(false);
  // Tracks elapsed time after landing: [0..CIRCLE_STAMP_HOLD] circle stamps in at center,
  // then [CIRCLE_STAMP_HOLD..+GLIDE_DURATION] smooth ease-in-out glide to rest.
  const postLandElapsedRef = useRef(active ? CIRCLE_STAMP_HOLD + GLIDE_DURATION : 0);

  const idlePosition = useRef(new THREE.Vector3());
  const idleLookAt = useRef(new THREE.Vector3());
  const dollyPosition = useRef(new THREE.Vector3());
  const finalPosition = useRef(new THREE.Vector3());
  const finalLookAt = useRef(new THREE.Vector3());
  const worldSphere = useRef(new THREE.Sphere());

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, MAX_DELTA);
    const perspective = camera as THREE.PerspectiveCamera;
    const verticalFov = THREE.MathUtils.degToRad(perspective.fov);
    const aspect = size.width / size.height;
    const halfTan = Math.tan(verticalFov / 2);

    const idleFillFraction = centered ? COMPACT_IDLE_FILL_FRACTION : IDLE_FILL_FRACTION;
    const idleNdcX = centered ? 0 : IDLE_NDC_X;
    const idleNdcY = centered ? COMPACT_IDLE_NDC_Y : IDLE_NDC_Y;

    const totalIntroTime = CIRCLE_STAMP_HOLD + GLIDE_DURATION;
    if (active) {
      postLandElapsedRef.current = totalIntroTime;
    } else if (phase === "settled" && postLandElapsedRef.current < totalIntroTime) {
      postLandElapsedRef.current = prefersReducedMotion
        ? totalIntroTime
        : Math.min(totalIntroTime, postLandElapsedRef.current + delta);
    }

    const glideLinear =
      phase !== "settled"
        ? 0
        : prefersReducedMotion
          ? 1
          : THREE.MathUtils.clamp((postLandElapsedRef.current - CIRCLE_STAMP_HOLD) / GLIDE_DURATION, 0, 1);
    const rest = easeInOutCubic(glideLinear);

    const fillFraction = THREE.MathUtils.lerp(LANDING_FILL_FRACTION, idleFillFraction, rest);
    const ndcX = THREE.MathUtils.lerp(0, idleNdcX, rest);
    const ndcY = THREE.MathUtils.lerp(0, idleNdcY, rest);

    if (discNdcRef?.current) {
      discNdcRef.current.x = ndcX;
      discNdcRef.current.y = ndcY;
    }
    if (discStageRef?.current) {
      discStageRef.current.style.left = `${(ndcX + 1) * 50}%`;
      discStageRef.current.style.top = `${(1 - ndcY) * 50}%`;
    }

    const modelRadius = modelRadiusRef.current;
    const idleDistance = modelRadius / (fillFraction * halfTan);
    const idleHalfHeight = idleDistance * halfTan;
    const idleHalfWidth = idleHalfHeight * aspect;

    idlePosition.current.set(0, 0, idleDistance);
    idleLookAt.current.set(-ndcX * idleHalfWidth, -ndcY * idleHalfHeight, 0);

    const targetProgress = active ? 1 : 0;
    const target = lensRef.current;

    if (!target) {
      progress.current = targetProgress;
    } else {
      progress.current = prefersReducedMotion
        ? targetProgress
        : THREE.MathUtils.damp(progress.current, targetProgress, active ? ZOOM_LAMBDA : ZOOM_OUT_LAMBDA, delta);
    }

    const readyForMenu =
      Boolean(prefersReducedMotion) ||
      postLandElapsedRef.current >= CIRCLE_STAMP_HOLD + MENU_WAKE_OFFSET;

    if (active || phase !== "settled") {
      landedNotifiedRef.current = false;
      moveNotifiedRef.current = false;
    } else if (progress.current < ZOOM_OUT_SETTLE_THRESHOLD) {
      if (!landedNotifiedRef.current) {
        landedNotifiedRef.current = true;
        onLanded?.();
      }
      if (!moveNotifiedRef.current && readyForMenu) {
        moveNotifiedRef.current = true;
        onMoveStart?.();
      }
    }

    if (progress.current < 0.001 || !target) {
      camera.position.copy(idlePosition.current);
      camera.lookAt(idleLookAt.current);
      return;
    }

    worldSphere.current.copy(target.localSphere).applyMatrix4(target.object.matrixWorld);
    const fillDistance = worldSphere.current.radius / (halfTan * Math.max(1, aspect));
    const dollyDistance = fillDistance * LENS_OVERSHOOT;

    dollyPosition.current
      .copy(idlePosition.current)
      .sub(worldSphere.current.center)
      .normalize()
      .multiplyScalar(dollyDistance)
      .add(worldSphere.current.center);

    finalPosition.current.lerpVectors(idlePosition.current, dollyPosition.current, progress.current);
    finalLookAt.current.lerpVectors(idleLookAt.current, worldSphere.current.center, progress.current);

    camera.position.copy(finalPosition.current);
    camera.lookAt(finalLookAt.current);
  });

  return null;
}
