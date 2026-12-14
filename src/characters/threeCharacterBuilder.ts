import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { OBJLoader } from "three/examples/jsm/loaders/OBJLoader.js";
import { Character3DConfig, SceneObject } from "../types/game";
import { createPbrMaterial } from "./threeMaterialsFallback";
import { getImportedAsset } from "./characterStore";

const importedPrototypeCache = new Map<string, THREE.Group>();
const gltfLoader = new GLTFLoader();
const objLoader = new OBJLoader();

function normalizeImportedGroup(raw: THREE.Object3D, targetHeight: number, tintColor: string): THREE.Group {
  const wrapper = new THREE.Group();
  const cloned = raw.clone(true);
  cloned.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(cloned);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  const maxDim = Math.max(size.x, size.y, size.z, 0.001);
  const scale = targetHeight / maxDim;
  cloned.scale.multiplyScalar(scale);
  cloned.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);

  cloned.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (mesh.isMesh) {
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      if (!mesh.material) {
        mesh.material = new THREE.MeshStandardMaterial({ color: tintColor, roughness: 0.55 });
      }
    }
  });

  wrapper.add(cloned);
  return wrapper;
}

async function loadImportedPrototype(assetId: string, format: "glb" | "gltf" | "obj"): Promise<THREE.Group | null> {
  const existing = importedPrototypeCache.get(assetId);
  if (existing) return existing.clone(true);

  const asset = await getImportedAsset(assetId);
  if (!asset) return null;

  let loadedObj: THREE.Object3D | null = null;
  if (format === "obj" && asset.textContent) {
    loadedObj = objLoader.parse(asset.textContent);
  } else if (format === "glb" && asset.arrayBuffer) {
    const gltf = await new Promise<{ scene: THREE.Group }>((resolve, reject) => {
      gltfLoader.parse(asset.arrayBuffer!.slice(0), "", (res) => resolve(res), (err) => reject(err));
    });
    loadedObj = gltf.scene;
  } else if (format === "gltf" && asset.textContent) {
    const gltf = await new Promise<{ scene: THREE.Group }>((resolve, reject) => {
      gltfLoader.parse(asset.textContent!, "", (res) => resolve(res), (err) => reject(err));
    });
    loadedObj = gltf.scene;
  }

  if (!loadedObj) return null;
  const proto = new THREE.Group();
  proto.add(loadedObj);
  importedPrototypeCache.set(assetId, proto);
  return proto.clone(true);
}

function addPart(
  geo: THREE.BufferGeometry,
  mat: THREE.Material,
  x: number,
  y: number,
  z: number,
  parent: THREE.Object3D,
  objId: string,
  allowShadow: boolean,
) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = allowShadow;
  m.receiveShadow = allowShadow;
  m.userData.objectId = objId;
  parent.add(m);
  return m;
}

function attachAccessories(
  headGroup: THREE.Group,
  torsoGroup: THREE.Group,
  cfg: Character3DConfig,
  w: number,
  h: number,
  d: number,
  objId: string,
  allowShadow: boolean,
  accentMat: THREE.Material,
  darkMat: THREE.Material,
): THREE.Group | undefined {
  // Hat
  if (cfg.hat === "cap") {
    const capMat = new THREE.MeshStandardMaterial({ color: cfg.accentColor || "#ef4444", roughness: 0.45 });
    addPart(new THREE.CylinderGeometry(w * 0.34, w * 0.36, h * 0.12, 14), capMat, 0, h * 0.36, 0, headGroup, objId, allowShadow);
    addPart(new THREE.BoxGeometry(w * 0.48, h * 0.04, d * 0.34), capMat, 0, h * 0.31, d * 0.24, headGroup, objId, allowShadow);
  } else if (cfg.hat === "crown") {
    const goldMat = new THREE.MeshStandardMaterial({ color: "#facc15", metalness: 0.7, roughness: 0.25 });
    addPart(new THREE.CylinderGeometry(w * 0.28, w * 0.24, h * 0.14, 6), goldMat, 0, h * 0.38, 0, headGroup, objId, allowShadow);
  } else if (cfg.hat === "wizard") {
    const wizMat = new THREE.MeshStandardMaterial({ color: cfg.capeColor || "#5b21b6", roughness: 0.55 });
    addPart(new THREE.CylinderGeometry(w * 0.48, w * 0.48, h * 0.04, 16), wizMat, 0, h * 0.32, 0, headGroup, objId, allowShadow);
    addPart(new THREE.ConeGeometry(w * 0.3, h * 0.42, 14), wizMat, 0, h * 0.52, 0, headGroup, objId, allowShadow);
  } else if (cfg.hat === "helmet") {
    const helmMat = new THREE.MeshStandardMaterial({ color: "#94a3b8", metalness: 0.65, roughness: 0.28 });
    addPart(new THREE.SphereGeometry(w * 0.36, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.6), helmMat, 0, h * 0.2, 0, headGroup, objId, allowShadow);
  }

  // Glasses
  if (cfg.glasses === "shades") {
    addPart(new THREE.BoxGeometry(w * 0.24, h * 0.09, 0.08), darkMat, -w * 0.14, h * 0.18, d * 0.3, headGroup, objId, false);
    addPart(new THREE.BoxGeometry(w * 0.24, h * 0.09, 0.08), darkMat, w * 0.14, h * 0.18, d * 0.3, headGroup, objId, false);
    addPart(new THREE.BoxGeometry(w * 0.52, h * 0.03, 0.06), darkMat, 0, h * 0.2, d * 0.29, headGroup, objId, false);
  } else if (cfg.glasses === "round") {
    const rimMat = new THREE.MeshStandardMaterial({ color: "#facc15", metalness: 0.6, roughness: 0.3 });
    addPart(new THREE.TorusGeometry(w * 0.11, 0.022, 8, 16), rimMat, -w * 0.14, h * 0.17, d * 0.3, headGroup, objId, false);
    addPart(new THREE.TorusGeometry(w * 0.11, 0.022, 8, 16), rimMat, w * 0.14, h * 0.17, d * 0.3, headGroup, objId, false);
  } else if (cfg.glasses === "visor") {
    const visorMat = new THREE.MeshStandardMaterial({ color: "#0ea5e9", emissive: "#38bdf8", emissiveIntensity: 0.45, metalness: 0.5, roughness: 0.18 });
    addPart(new THREE.BoxGeometry(w * 0.5, h * 0.13, 0.1), visorMat, 0, h * 0.17, d * 0.28, headGroup, objId, false);
  }

  // Cape
  let capePivot: THREE.Group | undefined;
  if (cfg.cape) {
    capePivot = new THREE.Group();
    capePivot.position.set(0, h * 0.68, -d * 0.26);
    const capeMat = new THREE.MeshStandardMaterial({
      color: cfg.capeColor || cfg.accentColor || "#dc2626",
      roughness: 0.72,
    });
    addPart(new THREE.BoxGeometry(w * 0.56, h * 0.46, 0.06), capeMat, 0, -h * 0.22, -0.04, capePivot, objId, allowShadow);
    torsoGroup.add(capePivot);
  }
  void accentMat;
  return capePivot;
}

export function buildCharacter3DMesh(
  obj: SceneObject,
  isSoftwareGl: boolean,
  group: THREE.Group,
  onAsyncLoaded?: () => void,
): void {
  const cfg: Character3DConfig = obj.character3D ?? {
    archetype: "humanoid",
    bodyColor: obj.color || "#38bdf8",
    accentColor: "#f59e0b",
    headShape: "cube",
    size: 1,
    hat: "none",
    glasses: "none",
    cape: false,
  };

  const sizeScale = Math.max(0.35, Math.min(2.6, cfg.size || 1));
  const w = (obj.width || 1.2) * sizeScale;
  const h = (obj.height || 1.6) * sizeScale;
  const d = (obj.depth || 1.1) * sizeScale;
  const allowShadow = !isSoftwareGl && obj.castShadow !== false;

  const coloredObj: SceneObject = { ...obj, color: cfg.bodyColor || obj.color };
  const mainMat = createPbrMaterial(coloredObj);
  const accentMat = createPbrMaterial(coloredObj, { color: cfg.accentColor || "#f59e0b", roughnessOffset: -0.1 });
  const darkMat = createPbrMaterial(coloredObj, { color: "#0f172a", roughnessOffset: 0.1 });
  const eyeWhiteMat = new THREE.MeshStandardMaterial({ color: "#f8fafc", roughness: 0.25 });

  // Handle imported GLB / GLTF / OBJ model asynchronously
  if (cfg.importedAssetId && cfg.importedFormat) {
    const placeholder = addPart(new THREE.BoxGeometry(w * 0.7, h * 0.7, d * 0.7), mainMat, 0, h * 0.35, 0, group, obj.id, allowShadow);
    placeholder.userData.isImportPlaceholder = true;
    const assetId = cfg.importedAssetId;
    const format = cfg.importedFormat;

    void loadImportedPrototype(assetId, format).then((proto) => {
      if (!proto || !group.parent) return;
      group.remove(placeholder);
      const normalized = normalizeImportedGroup(proto, Math.max(w, h, d), cfg.bodyColor || obj.color);
      normalized.traverse((child) => {
        child.userData.objectId = obj.id;
      });
      group.add(normalized);
      onAsyncLoaded?.();
    });
    return;
  }

  const archetype = cfg.archetype || "humanoid";

  if (archetype === "vehicle") {
    const wheelMat = new THREE.MeshStandardMaterial({ color: "#1e293b", roughness: 0.85 });
    const cabinMat = new THREE.MeshStandardMaterial({ color: cfg.accentColor || "#bae6fd", roughness: 0.2, metalness: 0.3 });
    addPart(new THREE.BoxGeometry(w * 0.94, h * 0.38, d), mainMat, 0, h * 0.36, 0, group, obj.id, allowShadow);
    addPart(new THREE.BoxGeometry(w * 0.7, h * 0.32, d * 0.52), cabinMat, 0, h * 0.68, -d * 0.05, group, obj.id, allowShadow);
    const wheelGeo = new THREE.CylinderGeometry(h * 0.22, h * 0.22, 0.22, 14);
    wheelGeo.rotateZ(Math.PI / 2);
    for (const [wx, wz] of [[-w * 0.47, d * 0.3], [w * 0.47, d * 0.3], [-w * 0.47, -d * 0.3], [w * 0.47, -d * 0.3]]) {
      addPart(wheelGeo, wheelMat, wx, h * 0.22, wz, group, obj.id, allowShadow);
    }
    return;
  }

  if (archetype === "slime") {
    addPart(new THREE.SphereGeometry(w * 0.52, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.65), mainMat, 0, h * 0.14, 0, group, obj.id, allowShadow);
    const headGroup = new THREE.Group();
    headGroup.position.set(0, h * 0.35, 0);
    addPart(new THREE.SphereGeometry(0.11 * sizeScale, 10, 10), eyeWhiteMat, -w * 0.18, 0.06, d * 0.36, headGroup, obj.id, false);
    addPart(new THREE.SphereGeometry(0.11 * sizeScale, 10, 10), eyeWhiteMat, w * 0.18, 0.06, d * 0.36, headGroup, obj.id, false);
    addPart(new THREE.SphereGeometry(0.06 * sizeScale, 8, 8), darkMat, -w * 0.18, 0.06, d * 0.44, headGroup, obj.id, false);
    addPart(new THREE.SphereGeometry(0.06 * sizeScale, 8, 8), darkMat, w * 0.18, 0.06, d * 0.44, headGroup, obj.id, false);
    group.add(headGroup);
    attachAccessories(headGroup, group, cfg, w, h, d, obj.id, allowShadow, accentMat, darkMat);
    return;
  }

  if (archetype === "ghost") {
    const torsoGroup = new THREE.Group();
    group.add(torsoGroup);
    addPart(new THREE.CylinderGeometry(w * 0.36, w * 0.44, h * 0.52, 16), mainMat, 0, h * 0.42, 0, torsoGroup, obj.id, allowShadow);
    const headGroup = new THREE.Group();
    headGroup.position.set(0, h * 0.68, 0);
    addPart(new THREE.SphereGeometry(w * 0.36, 16, 12), mainMat, 0, h * 0.12, 0, headGroup, obj.id, allowShadow);
    addPart(new THREE.SphereGeometry(0.07 * sizeScale, 8, 8), darkMat, -w * 0.13, h * 0.14, d * 0.3, headGroup, obj.id, false);
    addPart(new THREE.SphereGeometry(0.07 * sizeScale, 8, 8), darkMat, w * 0.13, h * 0.14, d * 0.3, headGroup, obj.id, false);
    torsoGroup.add(headGroup);
    attachAccessories(headGroup, torsoGroup, cfg, w, h, d, obj.id, allowShadow, accentMat, darkMat);
    return;
  }

  if (archetype === "quadruped" || archetype === "dragon") {
    const torsoGroup = new THREE.Group();
    group.add(torsoGroup);
    addPart(new THREE.BoxGeometry(w * 0.62, h * 0.34, d * 0.92), mainMat, 0, h * 0.42, 0, torsoGroup, obj.id, allowShadow);
    // Tail
    addPart(new THREE.ConeGeometry(w * 0.12, d * 0.48, 8), accentMat, 0, h * 0.46, -d * 0.62, torsoGroup, obj.id, allowShadow).rotation.x = -Math.PI * 0.45;
    if (archetype === "dragon") {
      addPart(new THREE.BoxGeometry(w * 0.72, 0.06, d * 0.42), accentMat, -w * 0.55, h * 0.58, -0.05, torsoGroup, obj.id, allowShadow).rotation.z = 0.3;
      addPart(new THREE.BoxGeometry(w * 0.72, 0.06, d * 0.42), accentMat, w * 0.55, h * 0.58, -0.05, torsoGroup, obj.id, allowShadow).rotation.z = -0.3;
    }

    const leftLeg = new THREE.Group();
    leftLeg.position.set(-w * 0.22, h * 0.28, d * 0.26);
    addPart(new THREE.BoxGeometry(w * 0.18, h * 0.28, d * 0.18), mainMat, 0, -h * 0.14, 0, leftLeg, obj.id, allowShadow);
    addPart(new THREE.BoxGeometry(w * 0.18, h * 0.28, d * 0.18), mainMat, 0, -h * 0.14, -d * 0.52, leftLeg, obj.id, allowShadow);
    group.add(leftLeg);

    const rightLeg = new THREE.Group();
    rightLeg.position.set(w * 0.22, h * 0.28, d * 0.26);
    addPart(new THREE.BoxGeometry(w * 0.18, h * 0.28, d * 0.18), mainMat, 0, -h * 0.14, 0, rightLeg, obj.id, allowShadow);
    addPart(new THREE.BoxGeometry(w * 0.18, h * 0.28, d * 0.18), mainMat, 0, -h * 0.14, -d * 0.52, rightLeg, obj.id, allowShadow);
    group.add(rightLeg);

    const headGroup = new THREE.Group();
    headGroup.position.set(0, h * 0.54, d * 0.45);
    addPart(new THREE.BoxGeometry(w * 0.44, h * 0.28, d * 0.42), mainMat, 0, h * 0.12, 0, headGroup, obj.id, allowShadow);
    addPart(new THREE.SphereGeometry(0.06 * sizeScale, 8, 8), darkMat, -w * 0.12, h * 0.16, d * 0.2, headGroup, obj.id, false);
    addPart(new THREE.SphereGeometry(0.06 * sizeScale, 8, 8), darkMat, w * 0.12, h * 0.16, d * 0.2, headGroup, obj.id, false);
    torsoGroup.add(headGroup);

    const capePivot = attachAccessories(headGroup, torsoGroup, cfg, w, h, d, obj.id, allowShadow, accentMat, darkMat);
    const dummyArm = new THREE.Group();
    group.userData.rig = {
      leftLeg,
      rightLeg,
      leftArm: dummyArm,
      rightArm: dummyArm,
      torso: torsoGroup,
      head: headGroup,
      cape: capePivot,
    };
    return;
  }

  // Articulated Biped Rig (humanoid, robot, mech, bird)
  const torsoGroup = new THREE.Group();
  group.add(torsoGroup);

  const leftLeg = new THREE.Group();
  leftLeg.position.set(-w * 0.2, h * 0.3, 0);
  addPart(new THREE.BoxGeometry(w * 0.25, h * 0.32, d * 0.28), darkMat, 0, -h * 0.15, 0, leftLeg, obj.id, allowShadow);
  addPart(new THREE.BoxGeometry(w * 0.27, h * 0.08, d * 0.35), accentMat, 0, -h * 0.27, d * 0.05, leftLeg, obj.id, allowShadow);
  group.add(leftLeg);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(w * 0.2, h * 0.3, 0);
  addPart(new THREE.BoxGeometry(w * 0.25, h * 0.32, d * 0.28), darkMat, 0, -h * 0.15, 0, rightLeg, obj.id, allowShadow);
  addPart(new THREE.BoxGeometry(w * 0.27, h * 0.08, d * 0.35), accentMat, 0, -h * 0.27, d * 0.05, rightLeg, obj.id, allowShadow);
  group.add(rightLeg);

  const chestW = archetype === "mech" ? w * 0.84 : w * 0.68;
  addPart(new THREE.BoxGeometry(chestW, h * 0.42, d * 0.5), mainMat, 0, h * 0.5, 0, torsoGroup, obj.id, allowShadow);
  addPart(new THREE.BoxGeometry(w * 0.44, h * 0.22, d * 0.54), accentMat, 0, h * 0.53, 0.02, torsoGroup, obj.id, allowShadow);

  const leftArm = new THREE.Group();
  leftArm.position.set(-chestW * 0.64, h * 0.64, 0);
  if (archetype === "bird") {
    addPart(new THREE.BoxGeometry(w * 0.32, h * 0.12, d * 0.4), accentMat, -w * 0.1, -h * 0.05, 0, leftArm, obj.id, allowShadow);
  } else {
    addPart(new THREE.BoxGeometry(w * 0.2, h * 0.34, d * 0.24), mainMat, 0, -h * 0.14, 0, leftArm, obj.id, allowShadow);
  }
  torsoGroup.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(chestW * 0.64, h * 0.64, 0);
  if (archetype === "bird") {
    addPart(new THREE.BoxGeometry(w * 0.32, h * 0.12, d * 0.4), accentMat, w * 0.1, -h * 0.05, 0, rightArm, obj.id, allowShadow);
  } else {
    addPart(new THREE.BoxGeometry(w * 0.2, h * 0.34, d * 0.24), mainMat, 0, -h * 0.14, 0, rightArm, obj.id, allowShadow);
  }
  torsoGroup.add(rightArm);

  // Head Shape customization
  const headGroup = new THREE.Group();
  headGroup.position.set(0, h * 0.72, 0);
  if (cfg.headShape === "sphere") {
    addPart(new THREE.SphereGeometry(w * 0.33, 18, 14), mainMat, 0, h * 0.16, 0, headGroup, obj.id, allowShadow);
  } else if (cfg.headShape === "capsule") {
    addPart(new THREE.CapsuleGeometry(w * 0.25, h * 0.16, 6, 12), mainMat, 0, h * 0.18, 0, headGroup, obj.id, allowShadow);
  } else if (cfg.headShape === "robot") {
    addPart(new THREE.BoxGeometry(w * 0.62, h * 0.32, d * 0.56), mainMat, 0, h * 0.16, 0, headGroup, obj.id, allowShadow);
    addPart(new THREE.CylinderGeometry(0.03, 0.03, h * 0.16, 8), darkMat, 0, h * 0.38, 0, headGroup, obj.id, allowShadow);
    addPart(new THREE.SphereGeometry(0.07 * sizeScale, 10, 10), accentMat, 0, h * 0.46, 0, headGroup, obj.id, false);
  } else if (cfg.headShape === "horned") {
    addPart(new THREE.BoxGeometry(w * 0.58, h * 0.32, d * 0.54), mainMat, 0, h * 0.16, 0, headGroup, obj.id, allowShadow);
    addPart(new THREE.ConeGeometry(w * 0.1, h * 0.22, 8), accentMat, -w * 0.2, h * 0.38, 0, headGroup, obj.id, allowShadow);
    addPart(new THREE.ConeGeometry(w * 0.1, h * 0.22, 8), accentMat, w * 0.2, h * 0.38, 0, headGroup, obj.id, allowShadow);
  } else {
    addPart(new THREE.BoxGeometry(w * 0.58, h * 0.34, d * 0.56), mainMat, 0, h * 0.16, 0, headGroup, obj.id, allowShadow);
  }

  // Face eyes / beak
  if (archetype === "bird") {
    const beakMat = new THREE.MeshStandardMaterial({ color: "#f59e0b", roughness: 0.4 });
    addPart(new THREE.ConeGeometry(w * 0.1, d * 0.22, 4), beakMat, 0, h * 0.13, d * 0.34, headGroup, obj.id, false).rotation.x = Math.PI / 2;
  }
  addPart(new THREE.SphereGeometry(0.055 * sizeScale, 8, 8), eyeWhiteMat, -w * 0.14, h * 0.18, d * 0.28, headGroup, obj.id, false);
  addPart(new THREE.SphereGeometry(0.055 * sizeScale, 8, 8), eyeWhiteMat, w * 0.14, h * 0.18, d * 0.28, headGroup, obj.id, false);
  addPart(new THREE.SphereGeometry(0.03 * sizeScale, 8, 8), darkMat, -w * 0.14, h * 0.18, d * 0.32, headGroup, obj.id, false);
  addPart(new THREE.SphereGeometry(0.03 * sizeScale, 8, 8), darkMat, w * 0.14, h * 0.18, d * 0.32, headGroup, obj.id, false);

  torsoGroup.add(headGroup);

  const capePivot = attachAccessories(headGroup, torsoGroup, cfg, w, h, d, obj.id, allowShadow, accentMat, darkMat);

  group.userData.rig = {
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    torso: torsoGroup,
    head: headGroup,
    cape: capePivot,
  };
}
