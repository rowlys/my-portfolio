"use client";

import { useRef, type RefObject } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { useReducedMotion } from "framer-motion";
import { ZOOM_LAMBDA, ZOOM_OUT_DURATION } from "../../transitions/menuTiming";
import { useIntroPhase } from "../intro";
import type { LensTarget } from "./GlassesModel";

const IDLE_FILL_FRACTION = 0.5;
const IDLE_NDC_X = -0.4;
const IDLE_NDC_Y = 0;
const COMPACT_LANDING_FILL_FRACTION = 0.62;
const COMPACT_IDLE_FILL_FRACTION = 0.46;
const COMPACT_IDLE_MAX_HEIGHT_FRACTION = 0.26;
const COMPACT_IDLE_NDC_Y = 0.58;
const LANDING_FILL_FRACTION = 0.5;
const DISC_PADDING_FACTOR = 1.08;
const LAND_SETTLE_HOLD = 0.16;
const GLIDE_DURATION = 0.65;
const MENU_WAKE_OFFSET = 0.24;
const LENS_OVERSHOOT = 0.32;
const ZOOM_OUT_SETTLE_THRESHOLD = 0.055;
const MAX_DELTA = 1 / 30;

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function easeOutQuad(t: number): number {
  return 1 - (1 - t) * (1 - t);
}

export type DiscNdc = { x: number; y: number; diameterPx: number };

export function CameraRig({
  active,
  centered = false,
  lensRef,
  modelRadiusRef,
  glassesPosRef,
  discNdcRef,
  discStageRef,
  onLanded,
  onMoveStart,
}: {
  active: boolean;
  centered?: boolean;
  lensRef: RefObject<LensTarget | null>;
  modelRadiusRef: RefObject<number>;
  glassesPosRef?: RefObject<THREE.Vector3>;
  discNdcRef?: RefObject<DiscNdc>;
  discStageRef?: RefObject<HTMLDivElement | null>;
  onLanded?: () => void;
  onMoveStart?: () => void;
}) {
  const { camera, size } = useThree();
  const prefersReducedMotion = useReducedMotion();
  const phase = useIntroPhase();
  const progress = useRef(active ? 1 : 0);
  const zoomOutStartProgressRef = useRef(0);
  const zoomOutElapsedRef = useRef(ZOOM_OUT_DURATION);
  const prevActiveRef = useRef(active);
  const landedNotifiedRef = useRef(false);
  const moveNotifiedRef = useRef(false);
  // Tracks elapsed time after landing: [0..LAND_SETTLE_HOLD] brief beat at center,
  // then [LAND_SETTLE_HOLD..+GLIDE_DURATION] smooth ease-in-out glide to rest.
  const postLandElapsedRef = useRef(active ? LAND_SETTLE_HOLD + GLIDE_DURATION : 0);

  const idlePosition = useRef(new THREE.Vector3());
  const idleLookAt = useRef(new THREE.Vector3());
  const dollyPosition = useRef(new THREE.Vector3());
  const finalPosition = useRef(new THREE.Vector3());
  const finalLookAt = useRef(new THREE.Vector3());
  const worldSphere = useRef(new THREE.Sphere());
  const projectedGlasses = useRef(new THREE.Vector3());
  const lastDiameterRef = useRef(-1);

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, MAX_DELTA);
    const perspective = camera as THREE.PerspectiveCamera;
    const verticalFov = THREE.MathUtils.degToRad(perspective.fov);
    const aspect = size.width / size.height;
    const minAxis = Math.min(1, aspect);
    const minViewportPx = Math.min(size.width, size.height);
    const halfTan = Math.tan(verticalFov / 2);

    const landingFillFraction = centered ? COMPACT_LANDING_FILL_FRACTION : LANDING_FILL_FRACTION;
    const compactHeightCap = (COMPACT_IDLE_MAX_HEIGHT_FRACTION * size.height) / Math.max(1, minViewportPx);
    const idleFillFraction = centered
      ? Math.min(COMPACT_IDLE_FILL_FRACTION, compactHeightCap)
      : IDLE_FILL_FRACTION;
    const idleNdcX = centered ? 0 : IDLE_NDC_X;
    const idleNdcY = centered ? COMPACT_IDLE_NDC_Y : IDLE_NDC_Y;

    const totalIntroTime = LAND_SETTLE_HOLD + GLIDE_DURATION;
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
          : THREE.MathUtils.clamp((postLandElapsedRef.current - LAND_SETTLE_HOLD) / GLIDE_DURATION, 0, 1);
    const rest = easeInOutCubic(glideLinear);

    const fillFraction = THREE.MathUtils.lerp(landingFillFraction, idleFillFraction, rest);
    const ndcX = THREE.MathUtils.lerp(0, idleNdcX, rest);
    const ndcY = THREE.MathUtils.lerp(0, idleNdcY, rest);

    const modelRadius = modelRadiusRef.current;
    const idleDistance = modelRadius / (fillFraction * halfTan * minAxis);
    const idleHalfHeight = idleDistance * halfTan;
    const idleHalfWidth = idleHalfHeight * aspect;

    idlePosition.current.set(0, 0, idleDistance);
    idleLookAt.current.set(-ndcX * idleHalfWidth, -ndcY * idleHalfHeight, 0);

    const targetProgress = active ? 1 : 0;
    const target = lensRef.current;

    if (active !== prevActiveRef.current) {
      prevActiveRef.current = active;
      if (!active) {
        zoomOutStartProgressRef.current = progress.current;
        zoomOutElapsedRef.current = 0;
      }
    }

    if (!target || prefersReducedMotion) {
      progress.current = targetProgress;
    } else if (active) {
      progress.current = THREE.MathUtils.damp(progress.current, 1, ZOOM_LAMBDA, delta);
    } else if (progress.current > 0) {
      zoomOutElapsedRef.current = Math.min(ZOOM_OUT_DURATION, zoomOutElapsedRef.current + delta);
      const t = easeOutQuad(zoomOutElapsedRef.current / ZOOM_OUT_DURATION);
      progress.current = zoomOutStartProgressRef.current * (1 - t);
      if (zoomOutElapsedRef.current >= ZOOM_OUT_DURATION) {
        progress.current = 0;
      }
    }

    const readyForMenu =
      Boolean(prefersReducedMotion) ||
      postLandElapsedRef.current >= LAND_SETTLE_HOLD + MENU_WAKE_OFFSET;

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
    } else {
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
    }

    // Project the live 3D glasses position through the updated camera and size the
    // CSS disc from the glasses' exact projected bounding diameter so it always
    // encompasses the glasses across every viewport and scales down with them.
    let discNdcX = ndcX;
    let discNdcY = ndcY;
    if (!active && !prefersReducedMotion && glassesPosRef?.current) {
      camera.updateMatrixWorld();
      projectedGlasses.current.copy(glassesPosRef.current).project(camera);
      discNdcX = projectedGlasses.current.x;
      discNdcY = projectedGlasses.current.y;
    }

    const discDiameterPx = fillFraction * minViewportPx * DISC_PADDING_FACTOR;

    if (discNdcRef?.current) {
      discNdcRef.current.x = discNdcX;
      discNdcRef.current.y = discNdcY;
      discNdcRef.current.diameterPx = discDiameterPx;
    }
    if (discStageRef?.current) {
      const dxPx = discNdcX * 0.5 * size.width;
      const dyPx = -discNdcY * 0.5 * size.height;
      discStageRef.current.style.transform = `translate3d(calc(-50% + ${dxPx.toFixed(2)}px), calc(-50% + ${dyPx.toFixed(2)}px), 0)`;
      if (Math.abs(discDiameterPx - lastDiameterRef.current) > 0.25) {
        lastDiameterRef.current = discDiameterPx;
        const sizeStr = `${discDiameterPx.toFixed(2)}px`;
        discStageRef.current.style.width = sizeStr;
        discStageRef.current.style.height = sizeStr;
      }
    }
  });

  return null;
}
