import * as THREE from "three";
import { SceneObject } from "../types/game";

export function createPbrMaterial(
  obj: SceneObject,
  overrides?: {
    color?: string | number;
    roughnessOffset?: number;
    metalnessOffset?: number;
  },
): THREE.MeshStandardMaterial {
  const baseColor = new THREE.Color(overrides?.color ?? obj.color);
  const metalness = THREE.MathUtils.clamp((obj.material?.metalness ?? 0.12) + (overrides?.metalnessOffset ?? 0), 0, 1);
  const roughness = THREE.MathUtils.clamp((obj.material?.roughness ?? 0.52) + (overrides?.roughnessOffset ?? 0), 0.04, 1);
  return new THREE.MeshStandardMaterial({
    color: baseColor,
    metalness,
    roughness,
    emissive: new THREE.Color(obj.material?.emissive ?? "#000000"),
    emissiveIntensity: obj.material?.emissiveIntensity ?? 0,
  });
}
