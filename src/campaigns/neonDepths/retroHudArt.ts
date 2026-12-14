import * as THREE from "three";
import { NeonDepthsEnemyKind } from "./types";

const ENEMY_PALETTES: Record<
  NeonDepthsEnemyKind,
  { body: string; accent: string; visor: string; crown?: boolean }
> = {
  trooper: { body: "#dc2626", accent: "#475569", visor: "#fde047" },
  enforcer: { body: "#2563eb", accent: "#94a3b8", visor: "#22d3ee" },
  cyber_hound: { body: "#7c2d12", accent: "#f97316", visor: "#ef4444" },
  sentry_drone: { body: "#0891b2", accent: "#0f172a", visor: "#38bdf8" },
  turret: { body: "#475569", accent: "#334155", visor: "#f43f5e" },
  sewer_slime: { body: "#16a34a", accent: "#86efac", visor: "#fef08a" },
  tox_spitter: { body: "#15803d", accent: "#a3e635", visor: "#facc15" },
  hive_stalker: { body: "#7e22ce", accent: "#e879f9", visor: "#fde047" },
  spore_wasp: { body: "#9333ea", accent: "#f472b6", visor: "#22d3ee" },
  void_knight: { body: "#312e81", accent: "#818cf8", visor: "#f43f5e", crown: true },
  shield_mech: { body: "#0284c7", accent: "#bae6fd", visor: "#f97316" },
  heavy_borg: { body: "#b91c1c", accent: "#334155", visor: "#facc15" },
  boss_warden: { body: "#991b1b", accent: "#f97316", visor: "#fde047", crown: true },
  boss_hydra: { body: "#14532d", accent: "#4ade80", visor: "#facc15", crown: true },
  boss_brood: { body: "#581c87", accent: "#e879f9", visor: "#22d3ee", crown: true },
  boss_overmind: { body: "#1e3a8a", accent: "#f43f5e", visor: "#22d3ee", crown: true },
};

const textureCache = new Map<string, THREE.CanvasTexture>();

export function getNeonEnemyTexture(kind: NeonDepthsEnemyKind): THREE.CanvasTexture {
  const cached = textureCache.get(kind);
  if (cached) return cached;

  const pal = ENEMY_PALETTES[kind] ?? ENEMY_PALETTES.trooper;
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext("2d")!;

  ctx.clearRect(0, 0, 64, 64);
  // Crisp chunky pixel sprite (4px grid -> 16x16)
  const px = (gx: number, gy: number, gw: number, gh: number, col: string) => {
    ctx.fillStyle = col;
    ctx.fillRect(gx * 4, gy * 4, gw * 4, gh * 4);
  };

  // Dark outline silhouette
  px(4, 2, 8, 13, "#090d16");
  px(3, 5, 10, 7, "#090d16");
  // Main armor / body
  px(5, 3, 6, 10, pal.body);
  px(4, 6, 8, 4, pal.body);
  // Shoulder pads / limbs
  px(4, 6, 2, 3, pal.accent);
  px(10, 6, 2, 3, pal.accent);
  px(5, 12, 2, 3, pal.accent);
  px(9, 12, 2, 3, pal.accent);
  // Glowing visor / eyes
  px(6, 4, 4, 2, pal.visor);
  px(6, 8, 4, 1, pal.accent);
  if (pal.crown) {
    px(5, 1, 2, 2, pal.visor);
    px(9, 1, 2, 2, pal.visor);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.needsUpdate = true;
  textureCache.set(kind, tex);
  return tex;
}

export function getNeonWallTexture(wallHex: string, accentHex: string): THREE.CanvasTexture {
  const key = `wall_${wallHex}_${accentHex}`;
  const cached = textureCache.get(key);
  if (cached) return cached;

  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = wallHex;
  ctx.fillRect(0, 0, 64, 64);

  // Industrial bunker panels & neon trim
  ctx.strokeStyle = "#090d16";
  ctx.lineWidth = 3;
  ctx.strokeRect(2, 2, 60, 60);
  ctx.strokeRect(8, 14, 48, 36);

  ctx.fillStyle = accentHex;
  ctx.fillRect(6, 6, 52, 3);
  ctx.fillRect(6, 55, 52, 3);

  // Corner bolts
  ctx.fillStyle = "#94a3b8";
  ctx.fillRect(6, 12, 4, 4);
  ctx.fillRect(54, 12, 4, 4);
  ctx.fillRect(6, 48, 4, 4);
  ctx.fillRect(54, 48, 4, 4);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.needsUpdate = true;
  textureCache.set(key, tex);
  return tex;
}

export function renderReactivePortraitSvg(hpPct: number, invuln: boolean, hurtFlash: boolean): string {
  const moodColor = invuln ? "#facc15" : hurtFlash ? "#ef4444" : hpPct > 60 ? "#38bdf8" : hpPct > 30 ? "#f59e0b" : "#ef4444";
  const browTilt = hpPct < 40 ? "2" : "0";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <rect width="64" height="64" rx="8" fill="#0f172a"/>
    <rect x="4" y="4" width="56" height="56" rx="6" fill="#1e293b" stroke="${moodColor}" stroke-width="2"/>
    <!-- Helmet -->
    <path d="M16 28 C16 14 48 14 48 28 L48 44 L16 44 Z" fill="#334155" stroke="#0f172a" stroke-width="2"/>
    <!-- Visor -->
    <rect x="20" y="24" width="24" height="10" rx="2" fill="${moodColor}"/>
    <!-- Eyes inside visor -->
    <rect x="24" y="${27 + Number(browTilt)}" width="5" height="3" fill="#090d16"/>
    <rect x="35" y="${27 + Number(browTilt)}" width="5" height="3" fill="#090d16"/>
    <!-- Breath mask / jaw -->
    <rect x="22" y="38" width="20" height="10" rx="2" fill="#475569"/>
    <line x1="26" y1="43" x2="38" y2="43" stroke="#0f172a" stroke-width="2"/>
  </svg>`;
}
