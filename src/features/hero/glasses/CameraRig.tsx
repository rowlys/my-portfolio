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
const LANDING_SETTLE_LAMBDA = 2.4;
const LENS_OVERSHOOT = 0.32;
const LANDING_SETTLE_THRESHOLD = 0.1;
const ZOOM_OUT_SETTLE_THRESHOLD = 0.055;
const MAX_DELTA = 1 / 30;

export function CameraRig({
  active,
  centered = false,
  lensRef,
  modelRadiusRef,
  onIdleSettled,
}: {
  active: boolean;
  centered?: boolean;
  lensRef: RefObject<LensTarget | null>;
  modelRadiusRef: RefObject<number>;
  onIdleSettled?: () => void;
}) {
  const { camera, size } = useThree();
  const prefersReducedMotion = useReducedMotion();
  const phase = useIntroPhase();
  const progress = useRef(active ? 1 : 0);
  const idleNotifiedRef = useRef(false);
  // 1 while the glasses are still landing dead centre, eased to 0 once the menu takes over.
  const landing = useRef(1);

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

    landing.current = prefersReducedMotion
      ? phase === "settled"
        ? 0
        : 1
      : THREE.MathUtils.damp(landing.current, phase === "settled" ? 0 : 1, LANDING_SETTLE_LAMBDA, delta);
    const rest = 1 - landing.current;

    const fillFraction = THREE.MathUtils.lerp(LANDING_FILL_FRACTION, idleFillFraction, rest);
    const ndcX = THREE.MathUtils.lerp(0, idleNdcX, rest);
    const ndcY = THREE.MathUtils.lerp(0, idleNdcY, rest);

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

    if (active || phase !== "settled") {
      idleNotifiedRef.current = false;
    } else if (
      !idleNotifiedRef.current &&
      landing.current < LANDING_SETTLE_THRESHOLD &&
      progress.current < ZOOM_OUT_SETTLE_THRESHOLD
    ) {
      idleNotifiedRef.current = true;
      onIdleSettled?.();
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
