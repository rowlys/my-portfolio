"use client";

import { useEffect, useMemo, useRef, type RefObject } from "react";
import * as THREE from "three";
import { useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useReducedMotion } from "framer-motion";
import { useThemeColors } from "@/hooks/useThemeColors";
import { markIntroSettled, useIntroPhase } from "../intro";
import {
  SETTLE_TIME,
  ZOOM_LAMBDA,
  ZOOM_OUT_LAMBDA,
} from "../../transitions/menuTiming";
import type { DiscNdc } from "./CameraRig";

const MODEL_PATH = "/models/glasses-optimized.glb";
const TARGET_SIZE = 2.6;
const OUTLINE_WIDTH = 0.008;

const REST_ROTATION: [number, number, number] = [0.3, 0.72, -0.95];
const ACTIVE_ROTATION: [number, number, number] = [0.05, -0.15, 0.02];
const SIDE_SPIN_ANGLE = Math.PI * -2;
const WORLD_UP = new THREE.Vector3(0, 1, 0);
const MAX_DELTA = 1 / 30;

export const FALL_START_Y_OFFSET = 8;
const SHADOW_OFFSET: [number, number, number] = [0.22, -0.24, -0.55];
const DESKTOP_DISC_NDC_X = -0.4;
const DESKTOP_DISC_NDC_Y = 0;
const COMPACT_DISC_NDC_Y = 0.58;

function createOutlineGeometry(geometry: THREE.BufferGeometry, width: number) {
  const outlineGeometry = geometry.clone();
  const position = outlineGeometry.attributes.position as THREE.BufferAttribute;
  const normal = outlineGeometry.attributes.normal as THREE.BufferAttribute;
  const vertex = new THREE.Vector3();
  const vertexNormal = new THREE.Vector3();
  for (let i = 0; i < position.count; i++) {
    vertex.fromBufferAttribute(position, i);
    vertexNormal.fromBufferAttribute(normal, i);
    vertex.addScaledVector(vertexNormal, width);
    position.setXYZ(i, vertex.x, vertex.y, vertex.z);
  }
  position.needsUpdate = true;
  return outlineGeometry;
}

function computeHalfSphere(geometry: THREE.BufferGeometry, side: "min" | "max") {
  const position = geometry.attributes.position as THREE.BufferAttribute;
  let minX = Infinity;
  let maxX = -Infinity;
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i);
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
  }
  const splitX = (minX + maxX) / 2;

  const center = new THREE.Vector3();
  let count = 0;
  const point = new THREE.Vector3();
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i);
    if ((side === "min" && x < splitX) || (side === "max" && x >= splitX)) {
      center.add(point.set(x, position.getY(i), position.getZ(i)));
      count += 1;
    }
  }
  center.divideScalar(count || 1);

  let radius = 0;
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i);
    if ((side === "min" && x < splitX) || (side === "max" && x >= splitX)) {
      point.set(x, position.getY(i), position.getZ(i));
      radius = Math.max(radius, point.distanceTo(center));
    }
  }
  return new THREE.Sphere(center, radius);
}

export type LensTarget = { object: THREE.Object3D; localSphere: THREE.Sphere };

function createToonRamp() {
  const data = new Uint8Array([40, 40, 110, 110, 190, 190, 255, 255]);
  const texture = new THREE.DataTexture(data, 4, 1, THREE.RedFormat);
  texture.needsUpdate = true;
  texture.minFilter = THREE.NearestFilter;
  texture.magFilter = THREE.NearestFilter;
  return texture;
}

export function GlassesModel({
  active = false,
  centered = false,
  hoveredIndex = null,
  lensRef,
  modelRadiusRef,
  glassesPosRef,
  discNdcRef,
}: {
  active?: boolean;
  centered?: boolean;
  hoveredIndex?: number | null;
  lensRef?: RefObject<LensTarget | null>;
  modelRadiusRef?: RefObject<number>;
  glassesPosRef?: RefObject<THREE.Vector3>;
  discNdcRef?: RefObject<DiscNdc>;
}) {
  const group = useRef<THREE.Group>(null);
  const shadowGroup = useRef<THREE.Group>(null);
  const maskMeshRef = useRef<THREE.Mesh>(null);
  const { scene } = useGLTF(MODEL_PATH);
  const colors = useThemeColors();
  const prefersReducedMotion = useReducedMotion();
  const phase = useIntroPhase();
  const gradientMap = useMemo(() => createToonRamp(), []);

  const frameMaterial = useMemo(
    () => new THREE.MeshToonMaterial({ gradientMap }),
    [gradientMap],
  );
  const lensMaterial = useMemo(
    () => new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false }),
    [],
  );
  const outlineMaterial = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        side: THREE.BackSide,
      }),
    [],
  );
  const maskMaterial = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        colorWrite: false,
        depthWrite: false,
        stencilWrite: true,
        stencilRef: 1,
        stencilFunc: THREE.AlwaysStencilFunc,
        stencilZPass: THREE.ReplaceStencilOp,
      }),
    [],
  );
  const shadowMaterial = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: 0x000000,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        side: THREE.DoubleSide,
        stencilWrite: true,
        stencilRef: 1,
        stencilFunc: THREE.EqualStencilFunc,
      }),
    [],
  );
  const maskGeometry = useMemo(() => new THREE.CircleGeometry(1, 72), []);

  const { wrapper: model, shadowWrapper: shadowModel, lensTarget, modelRadius } = useMemo(() => {
    const clone = scene.clone(true);
    const box = new THREE.Box3().setFromObject(clone);
    const center = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());
    const scale = TARGET_SIZE / Math.max(size.x, size.y, size.z, 0.0001);

    clone.position.sub(center);

    const wrapper = new THREE.Group();
    wrapper.add(clone);
    wrapper.scale.setScalar(scale);

    const shadowClone = scene.clone(true);
    shadowClone.position.sub(center);
    shadowClone.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        child.material = shadowMaterial;
        child.renderOrder = -2;
      }
    });
    const shadowWrapper = new THREE.Group();
    shadowWrapper.add(shadowClone);
    shadowWrapper.scale.setScalar(scale);

    const meshes: THREE.Mesh[] = [];
    clone.traverse((child) => {
      if (child instanceof THREE.Mesh) meshes.push(child);
    });

    const lenses: THREE.Mesh[] = [];
    meshes.forEach((mesh) => {
      const sourceMaterial = Array.isArray(mesh.material)
        ? mesh.material[0]
        : mesh.material;
      const isLens = sourceMaterial?.transparent === true;
      mesh.material = isLens ? lensMaterial : frameMaterial;
      if (isLens) lenses.push(mesh);

      if (!isLens) {
        const outline = new THREE.Mesh(createOutlineGeometry(mesh.geometry, OUTLINE_WIDTH), outlineMaterial);
        outline.renderOrder = -1;
        mesh.add(outline);
      }
    });

    let widestLens: THREE.Mesh | null = null;
    let widestExtent = -Infinity;
    lenses.forEach((mesh) => {
      mesh.geometry.computeBoundingBox();
      const bbox = mesh.geometry.boundingBox;
      const extent = bbox ? bbox.max.x - bbox.min.x : 0;
      if (extent > widestExtent) {
        widestExtent = extent;
        widestLens = mesh;
      }
    });

    let lensTarget: LensTarget | null = null;
    if (widestLens) {
      const mesh: THREE.Mesh = widestLens;
      lensTarget = { object: mesh, localSphere: computeHalfSphere(mesh.geometry, "min") };
    }

    const modelRadius = new THREE.Box3()
      .setFromObject(wrapper)
      .getBoundingSphere(new THREE.Sphere()).radius;

    return { wrapper, shadowWrapper, lensTarget, modelRadius };
  }, [scene, frameMaterial, lensMaterial, outlineMaterial, shadowMaterial]);

  useEffect(() => {
    if (lensRef) lensRef.current = lensTarget;
    if (modelRadiusRef) modelRadiusRef.current = modelRadius;
  }, [lensTarget, lensRef, modelRadius, modelRadiusRef]);

  const shadowMaterialRef = useRef<THREE.MeshBasicMaterial | null>(null);
  const rayPointRef = useRef(new THREE.Vector3());
  const rayDirRef = useRef(new THREE.Vector3());

  useEffect(() => {
    shadowMaterialRef.current = shadowMaterial;
  }, [shadowMaterial]);

  useEffect(() => {
    frameMaterial.color.set(colors.foreground);
    lensMaterial.color.set(colors.accent);
    outlineMaterial.color.set(colors.foreground);
  }, [colors, frameMaterial, lensMaterial, outlineMaterial]);

  const startsActiveRef = useRef(active);
  const fallResolvedRef = useRef(active);
  const tumbleResolvedRef = useRef(active);

  const spinQuaternionRef = useRef(new THREE.Quaternion());
  const idleEulerRef = useRef(new THREE.Euler());
  const idleQuaternionRef = useRef(new THREE.Quaternion());

  const tumbleStart = useRef<number | null>(null);
  const activeBlend = useRef(active ? 1 : 0);

  useFrame((state, rawDelta) => {
    if (!group.current) return;
    const delta = Math.min(rawDelta, MAX_DELTA);
    const t = state.clock.elapsedTime;
    if (tumbleStart.current === null) {
      if (phase === "boot") {
        if (!prefersReducedMotion) {
          group.current.position.y = FALL_START_Y_OFFSET;
        }
        return;
      }
      if (startsActiveRef.current) {
        tumbleStart.current = t - SETTLE_TIME - 2;
        group.current.rotation.set(ACTIVE_ROTATION[0], ACTIVE_ROTATION[1], ACTIVE_ROTATION[2]);
      } else {
        tumbleStart.current = t;
        group.current.rotation.set(REST_ROTATION[0], REST_ROTATION[1], REST_ROTATION[2]);
        if (!prefersReducedMotion) {
          group.current.position.y = FALL_START_Y_OFFSET;
        }
      }
    }
    let settle = prefersReducedMotion ? 1 : Math.min((t - tumbleStart.current) / SETTLE_TIME, 1);

    if (active && settle < 1 && !tumbleResolvedRef.current) {
      tumbleStart.current = t - SETTLE_TIME - 2;
      group.current.rotation.set(REST_ROTATION[0], REST_ROTATION[1], REST_ROTATION[2]);
      settle = 1;
    }
    if (settle >= 1 && !tumbleResolvedRef.current) {
      tumbleResolvedRef.current = true;
      markIntroSettled();
    }

    const idleX = prefersReducedMotion ? 0 : Math.sin(t * 0.2) * 0.15;
    const idleY = prefersReducedMotion ? 0 : Math.sin(t * 0.2 + 2) * 0.1;
    const idleZ = prefersReducedMotion ? 0 : Math.sin(t * 0.23 + 1) * 0.1;

    // Still under water: sideways drift and a slow roll, both fading out as it lands.
    const sink = prefersReducedMotion ? 0 : Math.max(0, 1 - settle);
    const driftX = Math.sin(t * 0.85) * 0.3 * sink;
    const driftZ = Math.sin(t * 0.7 + 1) * 0.2 * sink;
    const roll = Math.sin(t * 1.35) * 0.22 * sink;
    const pitch = Math.cos(t * 1.05) * 0.12 * sink;

    if (settle < 1) {
      const eased = 1 - Math.pow(1 - settle, 3);
      const spinAngle = SIDE_SPIN_ANGLE * (1 - eased);
      spinQuaternionRef.current.setFromAxisAngle(WORLD_UP, spinAngle);
      idleQuaternionRef.current.setFromEuler(
        idleEulerRef.current.set(
          REST_ROTATION[0] + idleX + pitch,
          REST_ROTATION[1] + idleY,
          REST_ROTATION[2] + idleZ + roll,
        ),
      );
      group.current.quaternion.multiplyQuaternions(spinQuaternionRef.current, idleQuaternionRef.current);
    } else {
      const lambda = 4.6;

      // Subtle gaze tilt toward the hovered menu item on the right-hand fan.
      const hoverNorm = hoveredIndex !== null ? (hoveredIndex - 1.5) / 1.5 : 0;
      const hoverPitch = !prefersReducedMotion && hoveredIndex !== null ? hoverNorm * 0.1 : 0;
      const hoverYaw = !prefersReducedMotion && hoveredIndex !== null ? 0.15 : 0;

      const restRotX = REST_ROTATION[0] + idleX + hoverPitch;
      const restRotY = REST_ROTATION[1] + idleY + hoverYaw;
      const restRotZ = REST_ROTATION[2] + idleZ;

      const targetActiveBlend = active ? 1 : 0;
      activeBlend.current = prefersReducedMotion
        ? targetActiveBlend
        : THREE.MathUtils.damp(activeBlend.current, targetActiveBlend, active ? ZOOM_LAMBDA : ZOOM_OUT_LAMBDA, delta);
      if (!active && activeBlend.current < 0.004) {
        activeBlend.current = 0;
      }
      const targetRotX = THREE.MathUtils.lerp(restRotX, ACTIVE_ROTATION[0], activeBlend.current);
      const targetRotY = THREE.MathUtils.lerp(restRotY, ACTIVE_ROTATION[1], activeBlend.current);
      const targetRotZ = THREE.MathUtils.lerp(restRotZ, ACTIVE_ROTATION[2], activeBlend.current);

      group.current.rotation.x = THREE.MathUtils.damp(group.current.rotation.x, targetRotX, lambda, delta);
      group.current.rotation.y = THREE.MathUtils.damp(group.current.rotation.y, targetRotY, lambda, delta);
      group.current.rotation.z = THREE.MathUtils.damp(group.current.rotation.z, targetRotZ, lambda, delta);
    }

    const idleWobbleY = prefersReducedMotion ? 0 : Math.sin(t * 0.5) * 0.015;
    const targetPositionX = driftX;
    const targetPositionY = idleWobbleY + Math.cos(t * 1.15) * 0.1 * sink;
    group.current.position.x = THREE.MathUtils.damp(group.current.position.x, targetPositionX, 2.2, delta);
    if (active && !fallResolvedRef.current) {
      group.current.position.y = idleWobbleY;

      fallResolvedRef.current = true;
    } else {
      // Slow, buoyant descent instead of a quick drop.
      group.current.position.y = THREE.MathUtils.damp(group.current.position.y, targetPositionY, 1.15, delta);
    }
    group.current.position.z = THREE.MathUtils.damp(group.current.position.z, driftZ, 1.6, delta);
    if (glassesPosRef?.current) {
      glassesPosRef.current.copy(group.current.position);
    }

    if (shadowGroup.current) {
      shadowGroup.current.position.set(
        group.current.position.x + SHADOW_OFFSET[0],
        group.current.position.y + SHADOW_OFFSET[1],
        group.current.position.z + SHADOW_OFFSET[2],
      );
      shadowGroup.current.quaternion.copy(group.current.quaternion);

      const mat = shadowMaterialRef.current;
      if (mat) {
        const targetShadowOpacity =
          phase !== "boot" && !active
            ? Math.max(0, 1 - activeBlend.current * 2.5)
            : 0;
        mat.opacity = prefersReducedMotion
          ? targetShadowOpacity
          : THREE.MathUtils.damp(mat.opacity, targetShadowOpacity, 10, delta);
        const showShadow = mat.opacity > 0.005;
        shadowGroup.current.visible = showShadow;

        if (maskMeshRef.current) {
          maskMeshRef.current.visible = showShadow;
          if (showShadow) {
            // Align stencil disc exactly with the live CSS background circle on z = SHADOW_OFFSET[2].
            const perspective = state.camera as THREE.PerspectiveCamera;
            const ndcX = discNdcRef?.current ? discNdcRef.current.x : centered ? 0 : DESKTOP_DISC_NDC_X;
            const ndcY = discNdcRef?.current
              ? discNdcRef.current.y
              : centered
                ? COMPACT_DISC_NDC_Y
                : DESKTOP_DISC_NDC_Y;
            rayPointRef.current.set(ndcX, ndcY, 0.5).unproject(perspective);
            rayDirRef.current.copy(rayPointRef.current).sub(perspective.position).normalize();
            const tPlane = (SHADOW_OFFSET[2] - perspective.position.z) / rayDirRef.current.z;
            maskMeshRef.current.position
              .copy(perspective.position)
              .addScaledVector(rayDirRef.current, tPlane);
            maskMeshRef.current.quaternion.copy(perspective.quaternion);

            const camForward = rayPointRef.current;
            perspective.getWorldDirection(camForward);
            const depth = rayDirRef.current
              .copy(maskMeshRef.current.position)
              .sub(perspective.position)
              .dot(camForward);
            const halfTan = Math.tan(THREE.MathUtils.degToRad(perspective.fov) / 2);
            const viewH = 2 * depth * halfTan;
            const viewW = viewH * (state.size.width / state.size.height);
            const borderInset = (2 / Math.max(1, state.size.height)) * viewH;
            const liveDiameterPx = discNdcRef?.current.diameterPx ?? 0;
            const radius =
              liveDiameterPx > 0
                ? ((liveDiameterPx * 0.5) / Math.max(1, state.size.height)) * viewH - borderInset
                : centered
                  ? 0.14 * viewH - borderInset
                  : Math.min(0.19 * viewW, 0.27 * viewH) - borderInset;
            maskMeshRef.current.scale.setScalar(Math.max(0.01, radius));
          }
        }
      }
    }
  });

  return (
    <>
      <mesh
        ref={maskMeshRef}
        geometry={maskGeometry}
        material={maskMaterial}
        renderOrder={-3}
        visible={false}
      />
      <group ref={shadowGroup} rotation={REST_ROTATION} visible={false}>
        <primitive object={shadowModel} />
      </group>
      <group ref={group} rotation={REST_ROTATION}>
        <primitive object={model} />
      </group>
    </>
  );
}

useGLTF.preload(MODEL_PATH);
