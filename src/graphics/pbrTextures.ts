import * as THREE from "three";
import { MaterialSurfaceKind, SceneObject } from "../types/game";

export interface PbrTextureSet {
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  aoMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
}

const textureSetCache = new Map<MaterialSurfaceKind, PbrTextureSet>();

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildHeightField(kind: MaterialSurfaceKind, size = 128): Float32Array {
  const field = new Float32Array(size * size);
  const seeds: Record<MaterialSurfaceKind, number> = {
    grass: 101,
    stone: 202,
    wood: 303,
    metal: 404,
    sand: 505,
    snow: 606,
    lava: 707,
  };
  const rand = mulberry32(seeds[kind]);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const v = y / size;
      let h = 0.5;
      if (kind === "grass") {
        const blades = Math.sin(u * Math.PI * 18 + Math.cos(v * Math.PI * 10)) * 0.18;
        const tuft = Math.cos(v * Math.PI * 14 - u * Math.PI * 6) * 0.14;
        h = 0.5 + blades + tuft + (rand() - 0.5) * 0.24;
      } else if (kind === "stone") {
        const cellX = Math.floor(u * 4);
        const cellY = Math.floor(v * 4);
        const fx = u * 4 - cellX;
        const fy = v * 4 - cellY;
        const mortar = fx < 0.08 || fy < 0.08 || fx > 0.94 || fy > 0.94 ? -0.32 : 0.08;
        const grit = Math.sin(u * 26) * Math.cos(v * 26) * 0.09 + (rand() - 0.5) * 0.18;
        h = 0.55 + mortar + grit;
      } else if (kind === "wood") {
        const rings = Math.sin(v * Math.PI * 14 + Math.sin(u * Math.PI * 4) * 1.4) * 0.24;
        const plank = Math.abs((v * 4) % 1 - 0.5) > 0.47 ? -0.28 : 0.04;
        h = 0.52 + rings + plank + (rand() - 0.5) * 0.08;
      } else if (kind === "metal") {
        const brush = Math.sin(u * Math.PI * 48) * 0.06;
        const panel = (u < 0.05 || v < 0.05 || u > 0.95 || v > 0.95) ? -0.22 : 0.06;
        h = 0.54 + brush + panel + (rand() - 0.5) * 0.05;
      } else if (kind === "sand") {
        const ripple = Math.sin(u * Math.PI * 10 + Math.sin(v * Math.PI * 4) * 0.8) * 0.22;
        h = 0.5 + ripple + (rand() - 0.5) * 0.12;
      } else if (kind === "snow") {
        const drift = Math.sin(u * Math.PI * 6) * Math.cos(v * Math.PI * 6) * 0.16;
        h = 0.52 + drift + (rand() - 0.5) * 0.08;
      } else {
        // lava crust cracks
        const vein = Math.abs(Math.sin(u * Math.PI * 6 + Math.cos(v * Math.PI * 5) * 1.3));
        h = vein < 0.22 ? 0.18 : 0.72 + (rand() - 0.5) * 0.14;
      }
      field[y * size + x] = Math.max(0, Math.min(1, h));
    }
  }
  return field;
}

function makeCanvasTextureFromField(
  field: Float32Array,
  size: number,
  mode: "normal" | "roughness" | "ao" | "bump",
  kind: MaterialSurfaceKind,
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const img = ctx.createImageData(size, size);
  const data = img.data;

  const strength = kind === "metal" ? 1.5 : kind === "snow" ? 1.8 : 3.2;
  const roughBase: Record<MaterialSurfaceKind, [number, number]> = {
    grass: [175, 235],
    stone: [165, 230],
    wood: [145, 215],
    metal: [52, 120],
    sand: [185, 240],
    snow: [125, 195],
    lava: [110, 210],
  };
  const [rMin, rMax] = roughBase[kind];

  for (let y = 0; y < size; y++) {
    const ym = (y - 1 + size) % size;
    const yp = (y + 1) % size;
    for (let x = 0; x < size; x++) {
      const xm = (x - 1 + size) % size;
      const xp = (x + 1) % size;
      const idx = (y * size + x) * 4;
      const h = field[y * size + x];

      if (mode === "normal") {
        const dx = (field[y * size + xp] - field[y * size + xm]) * strength;
        const dy = (field[yp * size + x] - field[ym * size + x]) * strength;
        const invLen = 1 / Math.hypot(dx, dy, 1);
        const nx = -dx * invLen;
        const ny = -dy * invLen;
        const nz = 1 * invLen;
        data[idx] = Math.round((nx * 0.5 + 0.5) * 255);
        data[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
        data[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
        data[idx + 3] = 255;
      } else if (mode === "roughness") {
        const v = Math.round(rMin + (1 - h) * (rMax - rMin));
        data[idx] = v;
        data[idx + 1] = v;
        data[idx + 2] = v;
        data[idx + 3] = 255;
      } else if (mode === "ao") {
        const ao = Math.round(145 + h * 110);
        data[idx] = ao;
        data[idx + 1] = ao;
        data[idx + 2] = ao;
        data[idx + 3] = 255;
      } else {
        const bv = Math.round(h * 255);
        data[idx] = bv;
        data[idx + 1] = bv;
        data[idx + 2] = bv;
        data[idx + 3] = 255;
      }
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  // Normal / roughness / AO / bump maps stay in linear color space (never SRGB)
  return tex;
}

export function getPbrTextureSet(kind: MaterialSurfaceKind): PbrTextureSet {
  const existing = textureSetCache.get(kind);
  if (existing) return existing;
  const size = 128;
  const field = buildHeightField(kind, size);
  const set: PbrTextureSet = {
    normalMap: makeCanvasTextureFromField(field, size, "normal", kind),
    roughnessMap: makeCanvasTextureFromField(field, size, "roughness", kind),
    aoMap: makeCanvasTextureFromField(field, size, "ao", kind),
    bumpMap: makeCanvasTextureFromField(field, size, "bump", kind),
  };
  textureSetCache.set(kind, set);
  return set;
}

export function inferSurfaceKind(obj: Pick<SceneObject, "surfaceKind" | "shape" | "subKind" | "kind" | "name" | "tags">): MaterialSurfaceKind | null {
  if (obj.surfaceKind) return obj.surfaceKind;
  if (obj.subKind === "lava" || obj.shape === "lava") return "lava";
  if (obj.subKind === "ice" || obj.shape === "ice") return "snow";
  if (obj.shape === "terrain" || obj.shape === "bush" || obj.shape === "tree") return "grass";
  if (obj.shape === "sprite_crate" || obj.shape === "barrel" || obj.shape === "fence" || obj.shape === "bridge") return "wood";
  if (obj.shape === "rock" || obj.shape === "breakable" || obj.shape === "falling_block" || obj.shape === "house") return "stone";
  if (obj.shape === "saw" || obj.shape === "conveyor" || obj.shape === "rocket" || obj.shape === "car" || obj.shape === "plane_vehicle" || obj.shape === "key") {
    return "metal";
  }
  const text = `${obj.name} ${(obj.tags ?? []).join(" ")}`.toLowerCase();
  if (text.includes("lava") || text.includes("magma") || text.includes("ember")) return "lava";
  if (text.includes("snow") || text.includes("frost") || text.includes("ice")) return "snow";
  if (text.includes("sand") || text.includes("desert") || text.includes("dune")) return "sand";
  if (text.includes("grass") || text.includes("meadow") || text.includes("moss") || text.includes("forest")) return "grass";
  if (text.includes("wood") || text.includes("plank") || text.includes("log") || text.includes("timber")) return "wood";
  if (text.includes("metal") || text.includes("steel") || text.includes("iron") || text.includes("sci-fi") || text.includes("mech")) return "metal";
  if (obj.kind === "platform" || text.includes("stone") || text.includes("brick") || text.includes("dungeon")) return "stone";
  return null;
}
