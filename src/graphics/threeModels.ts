import * as THREE from "three";
import { SceneObject } from "../types/game";
import { sampleTerrainHeight } from "./terrain";
import { createPbrMaterial, getStoneBumpTexture, getWoodBumpTexture } from "./threeMaterials";
import { buildCharacter3DMesh } from "../characters/threeCharacterBuilder";

export interface CharacterRig {
  leftLeg: THREE.Object3D;
  rightLeg: THREE.Object3D;
  leftArm: THREE.Object3D;
  rightArm: THREE.Object3D;
  torso: THREE.Object3D;
  head: THREE.Object3D;
  cape?: THREE.Object3D;
}

export function animateCharacterRig(
  group: THREE.Group,
  speed: number,
  grounded: boolean,
  elapsed: number,
  options?: { attackTimer?: number; hurtTimer?: number },
) {
  const rig = group.userData.rig as CharacterRig | undefined;
  if (!rig) return;

  const attackTimer = options?.attackTimer ?? 0;
  const hurtTimer = options?.hurtTimer ?? 0;

  if (hurtTimer > 0) {
    // Recoil / hurt stagger
    rig.torso.rotation.x = -0.35;
    rig.head.rotation.x = -0.25;
    rig.leftArm.rotation.x = -0.7;
    rig.rightArm.rotation.x = -0.7;
    if (rig.cape) rig.cape.rotation.x = 0.5;
    return;
  }

  if (attackTimer > 0) {
    // Forward swing attack pose
    const swing = Math.sin(attackTimer * 22) * 0.8;
    rig.torso.rotation.y = 0.35;
    rig.rightArm.rotation.x = -1.6 + swing * 0.45;
    rig.leftArm.rotation.x = 0.45;
    if (rig.cape) rig.cape.rotation.x = 0.42;
    return;
  }

  rig.torso.rotation.y *= 0.78;
  rig.head.rotation.x *= 0.78;

  if (!grounded) {
    // Jump pose: tuck legs, raise arms
    rig.leftLeg.rotation.x = 0.55;
    rig.rightLeg.rotation.x = -0.35;
    rig.leftArm.rotation.x = -1.15;
    rig.rightArm.rotation.x = -1.15;
    rig.torso.rotation.x = 0.12;
    if (rig.cape) rig.cape.rotation.x = 0.45 + Math.sin(elapsed * 14) * 0.12;
    return;
  }

  if (speed > 0.4) {
    const isRunning = speed > 5.2;
    const freq = isRunning ? 13 : 8.5;
    const amp = isRunning ? 0.78 : 0.48;
    const phase = elapsed * freq;
    rig.leftLeg.rotation.x = Math.sin(phase) * amp;
    rig.rightLeg.rotation.x = -Math.sin(phase) * amp;
    rig.leftArm.rotation.x = -Math.sin(phase) * amp * 0.85;
    rig.rightArm.rotation.x = Math.sin(phase) * amp * 0.85;
    rig.torso.rotation.x = isRunning ? 0.18 : 0.06;
    rig.torso.position.y = Math.abs(Math.sin(phase)) * 0.045;
    if (rig.cape) rig.cape.rotation.x = (isRunning ? 0.35 : 0.16) + Math.sin(phase * 2) * 0.08;
  } else {
    // Idle breathing
    const breath = Math.sin(elapsed * 2.4);
    rig.leftLeg.rotation.x *= 0.82;
    rig.rightLeg.rotation.x *= 0.82;
    rig.leftArm.rotation.x = breath * 0.06;
    rig.rightArm.rotation.x = -breath * 0.06;
    rig.torso.rotation.x *= 0.85;
    rig.torso.position.y = breath * 0.025;
    rig.head.rotation.y = Math.sin(elapsed * 1.1) * 0.08;
    if (rig.cape) rig.cape.rotation.x = 0.06 + breath * 0.04;
  }
}

export function updateWaterUniforms(group: THREE.Group, elapsed: number) {
  const mat = group.userData.waterMaterial as THREE.MeshStandardMaterial | undefined;
  if (mat && mat.userData.uTime) {
    mat.userData.uTime.value = elapsed;
  }
}

export function updateWindUniforms(group: THREE.Group, elapsed: number) {
  const windUniform = group.userData.uWindTime as { value: number } | undefined;
  if (windUniform) {
    windUniform.value = elapsed;
  }
}

let cachedShadowMat: THREE.MeshBasicMaterial | null = null;
function getContactShadowMaterial(): THREE.MeshBasicMaterial {
  if (cachedShadowMat) return cachedShadowMat;
  const c = document.createElement("canvas");
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext("2d")!;
  const grad = ctx.createRadialGradient(32, 32, 4, 32, 32, 30);
  grad.addColorStop(0, "rgba(0,0,0,0.48)");
  grad.addColorStop(0.55, "rgba(0,0,0,0.22)");
  grad.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  cachedShadowMat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    depthWrite: false,
  });
  cachedShadowMat.userData.sharedResource = true;
  return cachedShadowMat;
}

function applyWindSwayShader(mat: THREE.MeshStandardMaterial, uWindTime: { value: number }, amplitude = 0.08) {
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uWindTime = uWindTime;
    shader.vertexShader = `uniform float uWindTime;\n${shader.vertexShader}`.replace(
      "#include <begin_vertex>",
      `#include <begin_vertex>
       float swayH = max(0.0, position.y + 0.5);
       transformed.x += sin(uWindTime * 2.1 + position.z * 1.3 + position.y * 0.7) * ${amplitude.toFixed(3)} * swayH;
       transformed.z += cos(uWindTime * 1.7 + position.x * 1.1) * ${(amplitude * 0.7).toFixed(3)} * swayH;`,
    );
  };
}

export function buildCompositeMesh(
  obj: SceneObject,
  isSoftwareGl: boolean,
  onAsyncLoaded?: () => void,
  options?: { outlines?: boolean },
): THREE.Group {
  const group = new THREE.Group();
  group.userData.objectId = obj.id;
  group.visible = obj.visible !== false;

  const w = obj.width || 1.2;
  const h = obj.height || 1.4;
  const d = obj.depth || 1.2;
  const allowShadow = !isSoftwareGl && obj.castShadow !== false;

  const mainMat = createPbrMaterial(obj);
  const darkMat = createPbrMaterial(obj, { color: 0x0f172a, roughnessOffset: -0.1, metalnessOffset: 0.2, skipMaps: true });
  const accentMat = createPbrMaterial(obj, { color: 0xf8fafc, roughnessOffset: -0.25, metalnessOffset: 0.25, skipMaps: true });

  const addPart = (
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
    parent: THREE.Object3D = group,
    cast = allowShadow,
  ) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = cast;
    m.receiveShadow = !isSoftwareGl;
    m.userData.objectId = obj.id;
    parent.add(m);
    return m;
  };

  // Soft radial contact shadow disc for grounded props/actors
  if (obj.kind !== "terrain" && obj.kind !== "water" && obj.kind !== "light") {
    const disc = new THREE.Mesh(new THREE.CircleGeometry(Math.max(w, d) * 0.62, 16), getContactShadowMaterial());
    disc.rotation.x = -Math.PI / 2;
    disc.position.y = 0.015;
    disc.userData.isContactShadow = true;
    group.add(disc);
  }

  if (obj.character3D) {
    buildCharacter3DMesh(obj, isSoftwareGl, group, onAsyncLoaded);
    if (options?.outlines && !isSoftwareGl) {
      const outlineGeo = new THREE.CapsuleGeometry(Math.max(w, d) * 0.44, h * 0.5, 4, 10);
      const outlineMat = new THREE.MeshBasicMaterial({
        color: 0x090d16,
        side: THREE.BackSide,
        transparent: true,
        opacity: 0.72,
      });
      const shell = new THREE.Mesh(outlineGeo, outlineMat);
      shell.position.y = h * 0.5;
      shell.scale.setScalar(1.06);
      group.add(shell);
    }
    group.position.set(obj.x, obj.y, obj.z);
    group.rotation.y = (obj.rotation * Math.PI) / 180;
    group.scale.set(obj.scaleX, obj.scaleY, obj.scaleZ);
    return group;
  }

  switch (obj.shape) {
    case "sprite_hero": {
      // Articulated Hero Rig for Idle/Walk/Run/Jump animations
      const torsoGroup = new THREE.Group();
      torsoGroup.position.set(0, 0, 0);
      group.add(torsoGroup);

      const leftLeg = new THREE.Group();
      leftLeg.position.set(-w * 0.2, h * 0.3, 0);
      addPart(new THREE.BoxGeometry(w * 0.26, h * 0.32, d * 0.28), darkMat, 0, -h * 0.15, 0, leftLeg);
      addPart(new THREE.BoxGeometry(w * 0.28, h * 0.09, d * 0.36), accentMat, 0, -h * 0.27, d * 0.05, leftLeg);
      group.add(leftLeg);

      const rightLeg = new THREE.Group();
      rightLeg.position.set(w * 0.2, h * 0.3, 0);
      addPart(new THREE.BoxGeometry(w * 0.26, h * 0.32, d * 0.28), darkMat, 0, -h * 0.15, 0, rightLeg);
      addPart(new THREE.BoxGeometry(w * 0.28, h * 0.09, d * 0.36), accentMat, 0, -h * 0.27, d * 0.05, rightLeg);
      group.add(rightLeg);

      addPart(new THREE.BoxGeometry(w * 0.68, h * 0.42, d * 0.5), mainMat, 0, h * 0.5, 0, torsoGroup);
      addPart(new THREE.BoxGeometry(w * 0.44, h * 0.28, d * 0.22), darkMat, 0, h * 0.54, -d * 0.32, torsoGroup);

      const leftArm = new THREE.Group();
      leftArm.position.set(-w * 0.45, h * 0.64, 0);
      addPart(new THREE.BoxGeometry(w * 0.2, h * 0.34, d * 0.24), mainMat, 0, -h * 0.14, 0, leftArm);
      torsoGroup.add(leftArm);

      const rightArm = new THREE.Group();
      rightArm.position.set(w * 0.45, h * 0.64, 0);
      addPart(new THREE.BoxGeometry(w * 0.2, h * 0.34, d * 0.24), mainMat, 0, -h * 0.14, 0, rightArm);
      torsoGroup.add(rightArm);

      const headGroup = new THREE.Group();
      headGroup.position.set(0, h * 0.72, 0);
      addPart(new THREE.BoxGeometry(w * 0.6, h * 0.34, d * 0.56), mainMat, 0, h * 0.16, 0, headGroup);
      const visorMat = createPbrMaterial(obj, { color: 0x0f172a, roughnessOffset: -0.35, metalnessOffset: 0.45 });
      addPart(new THREE.BoxGeometry(w * 0.48, h * 0.14, d * 0.12), visorMat, 0, h * 0.17, d * 0.28, headGroup);
      torsoGroup.add(headGroup);

      const capePivot = new THREE.Group();
      capePivot.position.set(0, h * 0.68, -d * 0.26);
      const capeMat = createPbrMaterial(obj, { color: 0xf59e0b, roughnessOffset: 0.3 });
      addPart(new THREE.BoxGeometry(w * 0.54, h * 0.44, 0.06), capeMat, 0, -h * 0.22, -0.04, capePivot);
      torsoGroup.add(capePivot);

      group.userData.rig = {
        leftLeg,
        rightLeg,
        leftArm,
        rightArm,
        torso: torsoGroup,
        head: headGroup,
        cape: capePivot,
      } satisfies CharacterRig;
      break;
    }
    case "terrain": {
      const segs = isSoftwareGl ? 18 : 28;
      const geo = new THREE.PlaneGeometry(w, d, segs, segs);
      geo.rotateX(-Math.PI / 2);
      const pos = geo.attributes.position;
      const colors = new Float32Array(pos.count * 3);
      const grass = new THREE.Color(obj.color || "#22c55e");
      const lowSand = new THREE.Color("#c29b61");
      const alpineGreen = new THREE.Color("#15803d");
      const peakRock = new THREE.Color("#94a3b8");
      const tmpCol = new THREE.Color();

      for (let i = 0; i < pos.count; i++) {
        const vx = pos.getX(i);
        const vz = pos.getZ(i);
        const vy = sampleTerrainHeight(vx, vz, w, d, h);
        pos.setY(i, vy);
        const normH = h > 0 ? vy / h : 0;
        if (normH < 0.18) {
          tmpCol.copy(lowSand).lerp(grass, normH / 0.18);
        } else if (normH < 0.52) {
          tmpCol.copy(grass).lerp(alpineGreen, (normH - 0.18) / 0.34);
        } else if (normH < 0.8) {
          tmpCol.copy(alpineGreen).lerp(peakRock, (normH - 0.52) / 0.28);
        } else {
          tmpCol.copy(peakRock).lerp(new THREE.Color("#e2e8f0"), (normH - 0.8) / 0.2);
        }
        colors[i * 3] = tmpCol.r;
        colors[i * 3 + 1] = tmpCol.g;
        colors[i * 3 + 2] = tmpCol.b;
      }
      geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
      geo.computeVertexNormals();

      const terrainMat = new THREE.MeshStandardMaterial({
        vertexColors: true,
        roughness: obj.material?.roughness ?? 0.86,
        metalness: obj.material?.metalness ?? 0.04,
        emissive: new THREE.Color(obj.material?.emissive ?? "#000000"),
        emissiveIntensity: obj.material?.emissiveIntensity ?? 0,
        bumpMap: getStoneBumpTexture(),
        bumpScale: 0.05,
      });
      const mesh = new THREE.Mesh(geo, terrainMat);
      mesh.position.y = 0.02;
      mesh.receiveShadow = !isSoftwareGl;
      mesh.castShadow = false;
      mesh.userData.objectId = obj.id;
      group.add(mesh);
      break;
    }
    case "water": {
      const segs = isSoftwareGl ? 16 : 28;
      const geo = new THREE.PlaneGeometry(w, d, segs, segs);
      geo.rotateX(-Math.PI / 2);
      const uTime = { value: 0 };
      const waterMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(obj.color || "#0ea5e9"),
        roughness: obj.material?.roughness ?? 0.12,
        metalness: obj.material?.metalness ?? 0.25,
        emissive: new THREE.Color(obj.material?.emissive || "#0369a1"),
        emissiveIntensity: obj.material?.emissiveIntensity ?? 0.12,
        transparent: true,
        opacity: 0.84,
      });
      waterMat.userData.uTime = uTime;
      waterMat.onBeforeCompile = (shader) => {
        shader.uniforms.uTime = uTime;
        shader.vertexShader = `uniform float uTime;\nvarying float vWaveCrest;\n${shader.vertexShader}`.replace(
          "#include <begin_vertex>",
          `#include <begin_vertex>
           float wv = sin(transformed.x * 0.9 + uTime * 2.1) * 0.07 + cos(transformed.z * 1.1 + uTime * 1.7) * 0.05;
           transformed.y += wv;
           vWaveCrest = smoothstep(0.03, 0.11, wv);`,
        );
        shader.fragmentShader = `varying float vWaveCrest;\n${shader.fragmentShader}`.replace(
          "#include <dithering_fragment>",
          `float fres = pow(1.0 - clamp(abs(normal.z), 0.0, 1.0), 2.5) * 0.22;
           gl_FragColor.rgb += vec3(0.55, 0.85, 1.0) * (fres + vWaveCrest * 0.16);
           #include <dithering_fragment>`,
        );
      };
      const mesh = new THREE.Mesh(geo, waterMat);
      mesh.position.y = 0.16;
      mesh.receiveShadow = !isSoftwareGl;
      mesh.userData.objectId = obj.id;
      group.add(mesh);
      group.userData.waterMaterial = waterMat;
      break;
    }
    case "light_point":
    case "light_spot":
    case "light_sun": {
      const cfg = obj.light;
      const intensity = cfg?.intensity ?? 3.5;
      const distance = cfg?.distance ?? 18;
      const angleDeg = cfg?.angle ?? 42;
      const angleRad = THREE.MathUtils.degToRad(angleDeg);
      const col = new THREE.Color(obj.color || "#fde047");

      if (obj.shape === "light_spot") {
        const spot = new THREE.SpotLight(col, intensity * 12, distance, angleRad, 0.45, 1.0);
        spot.position.set(0, 0, 0);
        spot.target.position.set(0, -4, 0);
        group.add(spot);
        group.add(spot.target);
      } else if (obj.shape === "light_sun") {
        const sun = new THREE.DirectionalLight(col, Math.min(4, intensity * 0.75));
        sun.position.set(0, 0, 0);
        sun.target.position.set(0, -4, -2);
        group.add(sun);
        group.add(sun.target);
      } else {
        const pt = new THREE.PointLight(col, intensity * 6, distance, 1.0);
        group.add(pt);
      }

      // Edit-mode glowing gizmo bulb (hidden during Play)
      const gizmo = new THREE.Group();
      gizmo.userData.editorOnly = true;
      const bulbMat = new THREE.MeshStandardMaterial({
        color: col,
        emissive: col,
        emissiveIntensity: 1.4,
        roughness: 0.2,
      });
      addPart(new THREE.SphereGeometry(0.32, 12, 12), bulbMat, 0, 0, 0, gizmo, false);
      if (obj.shape === "light_spot") {
        const coneLen = 1.05;
        const coneRadius = Math.max(0.25, Math.min(1.4, Math.tan(angleRad * 0.65) * coneLen));
        const coneMat = new THREE.MeshBasicMaterial({ color: col, wireframe: true, transparent: true, opacity: 0.55 });
        addPart(new THREE.ConeGeometry(coneRadius, coneLen, 12, 1, true), coneMat, 0, -0.6, 0, gizmo, false);
      }
      group.add(gizmo);
      break;
    }
    case "tree": {
      const trunkMat = createPbrMaterial(obj, { color: 0x78350f, roughnessOffset: 0.4, metalnessOffset: -0.1, surfaceKind: "wood" });
      const rootMat = createPbrMaterial(obj, { color: 0x5c280b, roughnessOffset: 0.45, metalnessOffset: -0.1, surfaceKind: "wood" });
      const uWindTime = { value: 0 };
      const leafMat1 = createPbrMaterial(obj, { surfaceKind: "grass" });
      const leafMat2 = createPbrMaterial(obj, { roughnessOffset: 0.15, surfaceKind: "grass" });
      if (!isSoftwareGl) {
        applyWindSwayShader(leafMat1, uWindTime, 0.075);
        applyWindSwayShader(leafMat2, uWindTime, 0.095);
        group.userData.uWindTime = uWindTime;
      }
      addPart(new THREE.CylinderGeometry(w * 0.24, w * 0.34, h * 0.08, 8), rootMat, 0, h * 0.04, 0);
      addPart(new THREE.CylinderGeometry(w * 0.13, w * 0.21, h * 0.36, 10), trunkMat, 0, h * 0.2, 0);
      addPart(new THREE.ConeGeometry(w * 0.6, h * 0.4, 9), leafMat1, 0, h * 0.48, 0);
      addPart(new THREE.ConeGeometry(w * 0.47, h * 0.36, 9), leafMat2, 0, h * 0.7, 0);
      addPart(new THREE.ConeGeometry(w * 0.31, h * 0.3, 9), leafMat1, 0, h * 0.89, 0);
      break;
    }
    case "house": {
      const roofMat = createPbrMaterial(obj, { color: 0xb91c1c, roughnessOffset: 0.2 });
      const winMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfacc15, emissiveIntensity: 0.65, roughness: 0.18 });
      const stoneMat = createPbrMaterial(obj, { color: 0x475569, roughnessOffset: 0.35, bump: getStoneBumpTexture() });
      const timberMat = createPbrMaterial(obj, { color: 0x78350f, roughnessOffset: 0.35, bump: getWoodBumpTexture() });
      addPart(new THREE.BoxGeometry(w * 1.08, h * 0.1, d * 1.08), stoneMat, 0, h * 0.05, 0);
      addPart(new THREE.BoxGeometry(w, h * 0.56, d), mainMat, 0, h * 0.35, 0);
      addPart(new THREE.ConeGeometry(Math.max(w, d) * 0.8, h * 0.44, 4), roofMat, 0, h * 0.84, 0).rotation.y = Math.PI / 4;
      addPart(new THREE.BoxGeometry(w * 0.14, h * 0.28, d * 0.14), stoneMat, w * 0.25, h * 0.87, -d * 0.2);
      addPart(new THREE.BoxGeometry(w * 0.24, h * 0.33, 0.12), timberMat, 0, h * 0.22, d * 0.51);
      addPart(new THREE.BoxGeometry(w * 0.36, h * 0.06, 0.24), roofMat, 0, h * 0.41, d * 0.54);
      addPart(new THREE.BoxGeometry(w * 0.2, h * 0.18, 0.12), winMat, -w * 0.28, h * 0.42, d * 0.51);
      addPart(new THREE.BoxGeometry(w * 0.2, h * 0.18, 0.12), winMat, w * 0.28, h * 0.42, d * 0.51);
      break;
    }
    case "car": {
      const wheelMat = createPbrMaterial(obj, { color: 0x1e293b, roughnessOffset: 0.4, metalnessOffset: -0.1 });
      const rimMat = createPbrMaterial(obj, { color: 0xcbd5e1, roughnessOffset: -0.25, metalnessOffset: 0.65 });
      const headlightMat = new THREE.MeshStandardMaterial({ color: 0xfef9c3, emissive: 0xfef08a, emissiveIntensity: 0.9 });
      const taillightMat = new THREE.MeshStandardMaterial({ color: 0xfca5a5, emissive: 0xef4444, emissiveIntensity: 0.75 });
      addPart(new THREE.BoxGeometry(w * 0.94, h * 0.36, d), mainMat, 0, h * 0.36, 0);
      addPart(new THREE.BoxGeometry(w * 0.98, h * 0.1, d * 0.12), darkMat, 0, h * 0.24, d * 0.51);
      addPart(new THREE.BoxGeometry(w * 0.68, h * 0.34, d * 0.52), accentMat, 0, h * 0.68, -d * 0.04);
      addPart(new THREE.BoxGeometry(w * 0.18, h * 0.11, 0.08), headlightMat, -w * 0.28, h * 0.38, d * 0.51);
      addPart(new THREE.BoxGeometry(w * 0.18, h * 0.11, 0.08), headlightMat, w * 0.28, h * 0.38, d * 0.51);
      addPart(new THREE.BoxGeometry(w * 0.2, h * 0.1, 0.08), taillightMat, -w * 0.28, h * 0.38, -d * 0.51);
      addPart(new THREE.BoxGeometry(w * 0.2, h * 0.1, 0.08), taillightMat, w * 0.28, h * 0.38, -d * 0.51);
      const wheelGeo = new THREE.CylinderGeometry(h * 0.22, h * 0.22, 0.22, 14);
      wheelGeo.rotateZ(Math.PI / 2);
      const rimGeo = new THREE.CylinderGeometry(h * 0.11, h * 0.11, 0.24, 10);
      rimGeo.rotateZ(Math.PI / 2);
      for (const [wx, wz] of [[-w * 0.47, d * 0.3], [w * 0.47, d * 0.3], [-w * 0.47, -d * 0.3], [w * 0.47, -d * 0.3]]) {
        addPart(wheelGeo, wheelMat, wx, h * 0.22, wz);
        addPart(rimGeo, rimMat, wx, h * 0.22, wz);
      }
      break;
    }
    case "crystal":
    case "sprite_gem": {
      const gemMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(obj.color),
        emissive: new THREE.Color(obj.material?.emissive || obj.color),
        emissiveIntensity: obj.material?.emissiveIntensity ?? 0.38,
        roughness: obj.material?.roughness ?? 0.15,
        metalness: obj.material?.metalness ?? 0.72,
      });
      addPart(new THREE.OctahedronGeometry(Math.min(w, h) * 0.42, 0), gemMat, 0, h * 0.55, 0);
      const shardL = addPart(new THREE.OctahedronGeometry(Math.min(w, h) * 0.22, 0), gemMat, -w * 0.22, h * 0.36, 0.08);
      shardL.rotation.z = 0.4;
      const shardR = addPart(new THREE.OctahedronGeometry(Math.min(w, h) * 0.2, 0), gemMat, w * 0.22, h * 0.32, -0.08);
      shardR.rotation.z = -0.35;
      addPart(new THREE.CylinderGeometry(w * 0.34, w * 0.44, 0.14, 10), darkMat, 0, 0.07, 0);
      break;
    }
    case "sprite_flag": {
      const poleMat = createPbrMaterial(obj, { color: 0xe2e8f0, metalnessOffset: 0.6, roughnessOffset: -0.25 });
      addPart(new THREE.CylinderGeometry(0.45, 0.55, 0.24, 14), darkMat, 0, 0.12, 0);
      addPart(new THREE.CylinderGeometry(0.08, 0.08, h, 10), poleMat, 0, h * 0.5, 0);
      addPart(new THREE.BoxGeometry(w * 0.7, h * 0.28, 0.12), mainMat, w * 0.35, h * 0.82, 0);
      addPart(new THREE.SphereGeometry(0.16, 12, 12), accentMat, 0, h + 0.08, 0);
      break;
    }
    case "sprite_slime": {
      addPart(new THREE.SphereGeometry(w * 0.48, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.65), mainMat, 0, h * 0.2, 0);
      addPart(new THREE.SphereGeometry(0.11, 10, 10), accentMat, -w * 0.18, h * 0.46, d * 0.36);
      addPart(new THREE.SphereGeometry(0.11, 10, 10), accentMat, w * 0.18, h * 0.46, d * 0.36);
      addPart(new THREE.SphereGeometry(0.06, 8, 8), darkMat, -w * 0.18, h * 0.46, d * 0.44);
      addPart(new THREE.SphereGeometry(0.06, 8, 8), darkMat, w * 0.18, h * 0.46, d * 0.44);
      break;
    }
    case "rock": {
      const rockMat = createPbrMaterial(obj, { roughnessOffset: 0.35, bump: getStoneBumpTexture() });
      const mossMat = createPbrMaterial(obj, { color: 0x15803d, roughnessOffset: 0.45 });
      addPart(new THREE.DodecahedronGeometry(w * 0.46, 0), rockMat, 0, h * 0.42, 0);
      addPart(new THREE.DodecahedronGeometry(w * 0.28, 0), darkMat, w * 0.28, h * 0.22, d * 0.2);
      addPart(new THREE.DodecahedronGeometry(w * 0.22, 0), mossMat, -w * 0.18, h * 0.62, -d * 0.1);
      break;
    }
    case "sprite_crate": {
      const woodMat = createPbrMaterial(obj, { roughnessOffset: 0.3, bump: getWoodBumpTexture() });
      addPart(new THREE.BoxGeometry(w, h, d), woodMat, 0, h * 0.5, 0);
      addPart(new THREE.BoxGeometry(w * 1.03, h * 0.12, d * 1.03), darkMat, 0, h * 0.1, 0);
      addPart(new THREE.BoxGeometry(w * 1.03, h * 0.12, d * 1.03), darkMat, 0, h * 0.9, 0);
      break;
    }
    case "coin_disc": {
      const coinMat = createPbrMaterial(obj, { metalnessOffset: 0.4, roughnessOffset: -0.2 });
      const cyl = addPart(new THREE.CylinderGeometry(w * 0.45, w * 0.45, 0.16, 16), coinMat, 0, h * 0.5, 0);
      cyl.rotation.x = Math.PI / 2;
      addPart(new THREE.CylinderGeometry(w * 0.25, w * 0.25, 0.2, 12), accentMat, 0, h * 0.5, 0).rotation.x = Math.PI / 2;
      break;
    }
    case "key": {
      const keyMat = createPbrMaterial(obj, { metalnessOffset: 0.5, roughnessOffset: -0.2 });
      addPart(new THREE.TorusGeometry(w * 0.25, 0.08, 8, 14), keyMat, -w * 0.25, h * 0.5, 0);
      addPart(new THREE.BoxGeometry(w * 0.65, 0.12, 0.12), keyMat, w * 0.15, h * 0.5, 0);
      addPart(new THREE.BoxGeometry(0.1, 0.2, 0.12), keyMat, w * 0.3, h * 0.38, 0);
      addPart(new THREE.BoxGeometry(0.1, 0.24, 0.12), keyMat, w * 0.44, h * 0.36, 0);
      break;
    }
    case "heart": {
      const heartMat = createPbrMaterial(obj, { roughnessOffset: -0.2 });
      addPart(new THREE.SphereGeometry(w * 0.28, 12, 10), heartMat, -w * 0.2, h * 0.6, 0);
      addPart(new THREE.SphereGeometry(w * 0.28, 12, 10), heartMat, w * 0.2, h * 0.6, 0);
      const cone = addPart(new THREE.ConeGeometry(w * 0.42, h * 0.52, 12), heartMat, 0, h * 0.28, 0);
      cone.rotation.z = Math.PI;
      break;
    }
    case "star": {
      const starMat = createPbrMaterial(obj, { roughnessOffset: -0.25, metalnessOffset: 0.35 });
      addPart(new THREE.OctahedronGeometry(Math.min(w, h) * 0.45, 0), starMat, 0, h * 0.5, 0);
      const second = addPart(new THREE.OctahedronGeometry(Math.min(w, h) * 0.45, 0), starMat, 0, h * 0.5, 0);
      second.rotation.z = Math.PI / 4;
      second.rotation.y = Math.PI / 4;
      break;
    }
    case "powerup": {
      const orbMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(obj.color),
        emissive: new THREE.Color(obj.color),
        emissiveIntensity: 0.55,
        roughness: 0.2,
      });
      addPart(new THREE.SphereGeometry(w * 0.36, 14, 12), orbMat, 0, h * 0.5, 0);
      const ring = addPart(new THREE.TorusGeometry(w * 0.48, 0.06, 8, 16), accentMat, 0, h * 0.5, 0);
      ring.rotation.x = Math.PI / 3;
      break;
    }
    case "checkpoint": {
      const poleMat = createPbrMaterial(obj, { color: 0xe2e8f0, metalnessOffset: 0.5 });
      addPart(new THREE.CylinderGeometry(0.35, 0.42, 0.16, 12), darkMat, 0, 0.08, 0);
      addPart(new THREE.CylinderGeometry(0.06, 0.06, h, 8), poleMat, 0, h * 0.5, 0);
      addPart(new THREE.BoxGeometry(w * 0.65, h * 0.28, 0.1), mainMat, w * 0.32, h * 0.8, 0);
      break;
    }
    case "spring": {
      addPart(new THREE.BoxGeometry(w, h * 0.25, d), darkMat, 0, h * 0.125, 0);
      addPart(new THREE.CylinderGeometry(w * 0.28, w * 0.28, h * 0.5, 10), accentMat, 0, h * 0.5, 0);
      addPart(new THREE.BoxGeometry(w * 1.04, h * 0.28, d * 1.04), mainMat, 0, h * 0.86, 0);
      break;
    }
    case "conveyor": {
      addPart(new THREE.BoxGeometry(w, h * 0.72, d), darkMat, 0, h * 0.5, 0);
      const beltMat = createPbrMaterial(obj, { roughnessOffset: 0.1 });
      addPart(new THREE.BoxGeometry(w * 0.96, h * 0.24, d * 0.96), beltMat, 0, h * 0.88, 0);
      for (const rx of [-w * 0.35, 0, w * 0.35]) {
        const roller = addPart(new THREE.CylinderGeometry(h * 0.32, h * 0.32, d * 1.04, 10), accentMat, rx, h * 0.5, 0);
        roller.rotation.x = Math.PI / 2;
      }
      break;
    }
    case "breakable":
    case "falling_block": {
      const blkMat = createPbrMaterial(obj, { bump: getStoneBumpTexture() });
      addPart(new THREE.BoxGeometry(w, h, d), blkMat, 0, h * 0.5, 0);
      addPart(new THREE.BoxGeometry(w * 1.02, h * 0.14, d * 1.02), darkMat, 0, h * 0.5, 0);
      break;
    }
    case "ice": {
      const iceMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(obj.color || "#7dd3fc"),
        roughness: 0.12,
        metalness: 0.15,
        transparent: true,
        opacity: 0.88,
      });
      addPart(new THREE.BoxGeometry(w, h, d), iceMat, 0, h * 0.5, 0);
      break;
    }
    case "lava": {
      const lavaMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(obj.color || "#ea580c"),
        emissive: new THREE.Color(obj.color || "#ea580c"),
        emissiveIntensity: 0.95,
        roughness: 0.35,
      });
      addPart(new THREE.BoxGeometry(w, h, d), lavaMat, 0, h * 0.5, 0);
      break;
    }
    case "saw": {
      const bladeMat = createPbrMaterial(obj, { metalnessOffset: 0.65, roughnessOffset: -0.25 });
      const disc = addPart(new THREE.CylinderGeometry(w * 0.48, w * 0.48, 0.18, 14), bladeMat, 0, h * 0.5, 0);
      disc.rotation.x = Math.PI / 2;
      const hub = addPart(new THREE.CylinderGeometry(w * 0.18, w * 0.18, 0.26, 10), darkMat, 0, h * 0.5, 0);
      hub.rotation.x = Math.PI / 2;
      break;
    }
    case "fireball": {
      const fireMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(obj.color || "#f97316"),
        emissive: new THREE.Color(obj.color || "#f97316"),
        emissiveIntensity: 1.1,
        roughness: 0.25,
      });
      addPart(new THREE.SphereGeometry(w * 0.42, 14, 12), fireMat, 0, h * 0.5, 0);
      addPart(new THREE.OctahedronGeometry(w * 0.52, 0), accentMat, 0, h * 0.5, 0);
      break;
    }
    case "bush": {
      const bushMat = createPbrMaterial(obj, { surfaceKind: "grass" });
      if (!isSoftwareGl) {
        const uWindTime = { value: 0 };
        applyWindSwayShader(bushMat, uWindTime, 0.055);
        group.userData.uWindTime = uWindTime;
      }
      addPart(new THREE.SphereGeometry(w * 0.36, 12, 10), bushMat, -w * 0.22, h * 0.35, 0);
      addPart(new THREE.SphereGeometry(w * 0.36, 12, 10), bushMat, w * 0.22, h * 0.35, 0);
      addPart(new THREE.SphereGeometry(w * 0.42, 12, 10), bushMat, 0, h * 0.52, 0);
      break;
    }
    case "flower": {
      const stemMat = createPbrMaterial(obj, { color: 0x16a34a });
      addPart(new THREE.CylinderGeometry(0.06, 0.08, h * 0.65, 8), stemMat, 0, h * 0.32, 0);
      addPart(new THREE.SphereGeometry(w * 0.22, 10, 10), accentMat, 0, h * 0.75, 0);
      for (let i = 0; i < 5; i++) {
        const a = (Math.PI * 2 * i) / 5;
        addPart(new THREE.SphereGeometry(w * 0.18, 8, 8), mainMat, Math.cos(a) * w * 0.24, h * 0.74, Math.sin(a) * w * 0.24);
      }
      break;
    }
    case "barrel": {
      const woodMat = createPbrMaterial(obj, { roughnessOffset: 0.3, bump: getWoodBumpTexture() });
      addPart(new THREE.CylinderGeometry(w * 0.38, w * 0.38, h, 14), woodMat, 0, h * 0.5, 0);
      addPart(new THREE.TorusGeometry(w * 0.39, 0.05, 8, 14), darkMat, 0, h * 0.25, 0).rotation.x = Math.PI / 2;
      addPart(new THREE.TorusGeometry(w * 0.39, 0.05, 8, 14), darkMat, 0, h * 0.75, 0).rotation.x = Math.PI / 2;
      break;
    }
    case "fence": {
      const woodMat = createPbrMaterial(obj, { bump: getWoodBumpTexture() });
      addPart(new THREE.BoxGeometry(0.22, h, 0.22), woodMat, -w * 0.4, h * 0.5, 0);
      addPart(new THREE.BoxGeometry(0.22, h, 0.22), woodMat, 0, h * 0.5, 0);
      addPart(new THREE.BoxGeometry(0.22, h, 0.22), woodMat, w * 0.4, h * 0.5, 0);
      addPart(new THREE.BoxGeometry(w, 0.14, 0.12), woodMat, 0, h * 0.35, 0);
      addPart(new THREE.BoxGeometry(w, 0.14, 0.12), woodMat, 0, h * 0.75, 0);
      break;
    }
    case "bridge": {
      const woodMat = createPbrMaterial(obj, { bump: getWoodBumpTexture() });
      addPart(new THREE.BoxGeometry(w, h * 0.26, d * 0.8), woodMat, 0, h * 0.25, 0);
      for (const px of [-w * 0.42, 0, w * 0.42]) {
        addPart(new THREE.BoxGeometry(0.18, h * 0.75, 0.18), darkMat, px, h * 0.65, d * 0.35);
        addPart(new THREE.BoxGeometry(0.18, h * 0.75, 0.18), darkMat, px, h * 0.65, -d * 0.35);
      }
      addPart(new THREE.BoxGeometry(w * 0.96, 0.1, 0.12), accentMat, 0, h * 0.95, d * 0.35);
      addPart(new THREE.BoxGeometry(w * 0.96, 0.1, 0.12), accentMat, 0, h * 0.95, -d * 0.35);
      break;
    }
    case "boat": {
      addPart(new THREE.BoxGeometry(w * 0.9, h * 0.45, d), mainMat, 0, h * 0.28, 0);
      addPart(new THREE.CylinderGeometry(0.07, 0.07, h * 1.4, 8), darkMat, 0, h * 0.95, 0);
      addPart(new THREE.BoxGeometry(0.08, h * 0.9, d * 0.55), accentMat, 0.1, h * 1.0, 0);
      break;
    }
    case "plane_vehicle": {
      addPart(new THREE.BoxGeometry(w * 0.38, h * 0.36, d * 1.25), mainMat, 0, h * 0.5, 0);
      addPart(new THREE.BoxGeometry(w * 1.55, h * 0.1, d * 0.42), accentMat, 0, h * 0.52, d * 0.08);
      addPart(new THREE.BoxGeometry(w * 0.52, h * 0.08, d * 0.24), accentMat, 0, h * 0.62, -d * 0.52);
      break;
    }
    case "rocket": {
      addPart(new THREE.CylinderGeometry(w * 0.34, w * 0.38, h * 0.68, 12), mainMat, 0, h * 0.42, 0);
      const finMat = createPbrMaterial(obj, { color: 0xef4444 });
      addPart(new THREE.ConeGeometry(w * 0.34, h * 0.34, 12), finMat, 0, h * 0.92, 0);
      addPart(new THREE.BoxGeometry(w * 0.95, h * 0.28, 0.12), finMat, 0, h * 0.2, 0);
      addPart(new THREE.BoxGeometry(0.12, h * 0.28, d * 0.95), finMat, 0, h * 0.2, 0);
      break;
    }
    case "fx_fire":
    case "fx_explosion": {
      const fxMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(obj.color),
        emissive: new THREE.Color(obj.color),
        emissiveIntensity: 1.2,
        transparent: true,
        opacity: 0.88,
      });
      addPart(new THREE.ConeGeometry(w * 0.45, h * 0.95, 8), fxMat, 0, h * 0.48, 0, group, false);
      addPart(new THREE.ConeGeometry(w * 0.28, h * 0.6, 8), accentMat, 0, h * 0.32, 0, group, false);
      break;
    }
    case "fx_smoke": {
      const smokeMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(obj.color || "#94a3b8"),
        transparent: true,
        opacity: 0.68,
        roughness: 0.95,
      });
      addPart(new THREE.SphereGeometry(w * 0.32, 10, 8), smokeMat, -w * 0.18, h * 0.4, 0, group, false);
      addPart(new THREE.SphereGeometry(w * 0.36, 10, 8), smokeMat, w * 0.15, h * 0.62, 0, group, false);
      addPart(new THREE.SphereGeometry(w * 0.38, 10, 8), smokeMat, 0, h * 0.88, 0, group, false);
      break;
    }
    case "fx_sparkles": {
      const spkMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(obj.color),
        emissive: new THREE.Color(obj.color),
        emissiveIntensity: 1.1,
      });
      addPart(new THREE.OctahedronGeometry(w * 0.2, 0), spkMat, 0, h * 0.5, 0, group, false);
      addPart(new THREE.OctahedronGeometry(w * 0.14, 0), spkMat, -w * 0.32, h * 0.72, 0.2, group, false);
      addPart(new THREE.OctahedronGeometry(w * 0.14, 0), spkMat, w * 0.3, h * 0.32, -0.2, group, false);
      break;
    }
    case "fx_rain":
    case "fx_snow": {
      const wxMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(obj.color),
        emissive: new THREE.Color(obj.color),
        emissiveIntensity: 0.4,
        transparent: true,
        opacity: 0.8,
      });
      for (const [dx, dy, dz] of [[-0.4, 0.8, 0], [0.4, 0.4, 0.3], [0, 1.1, -0.35], [-0.25, 0.3, -0.2]]) {
        const geo =
          obj.shape === "fx_rain"
            ? new THREE.CylinderGeometry(0.03, 0.03, 0.45, 6)
            : new THREE.OctahedronGeometry(0.12, 0);
        addPart(geo, wxMat, dx * w, dy * h, dz * d, group, false);
      }
      break;
    }
    case "sphere": {
      addPart(new THREE.SphereGeometry(Math.min(w, h) * 0.5, 22, 16), mainMat, 0, h * 0.5, 0);
      break;
    }
    case "cylinder": {
      addPart(new THREE.CylinderGeometry(w * 0.45, w * 0.45, h, 16), mainMat, 0, h * 0.5, 0);
      addPart(new THREE.BoxGeometry(w * 0.25, h * 0.25, d * 0.7), darkMat, 0, h * 0.75, d * 0.35);
      break;
    }
    case "plane": {
      addPart(new THREE.BoxGeometry(w, 0.12, d), mainMat, 0, 0.06, 0);
      break;
    }
    default: {
      const boxMat = createPbrMaterial(obj, { bump: obj.kind === "platform" ? getStoneBumpTexture() : undefined });
      addPart(new THREE.BoxGeometry(w, h, d), boxMat, 0, h * 0.5, 0);
      break;
    }
  }

  group.position.set(obj.x, obj.y, obj.z);
  group.rotation.y = (obj.rotation * Math.PI) / 180;
  group.scale.set(obj.scaleX, obj.scaleY, obj.scaleZ);
  return group;
}
