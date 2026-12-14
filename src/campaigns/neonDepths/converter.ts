import { GameScene, SceneObject, SparkProject } from "../../types/game";
import { createBlank3DProject, uid } from "../../templates/presets";
import { NEON_DEPTHS_EPISODES, NEON_DEPTHS_MAPS } from "./maps";
import { NeonDepthsMapDef } from "./types";

export const NEON_DEPTHS_THUMBNAIL_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 180">
  <defs>
    <linearGradient id="ndBg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#020617"/>
      <stop offset="50%" stop-color="#0f172a"/>
      <stop offset="100%" stop-color="#1e1b4b"/>
    </linearGradient>
  </defs>
  <rect width="320" height="180" fill="url(#ndBg)"/>
  <!-- Perspective bunker corridor walls -->
  <polygon points="0,0 105,48 105,132 0,180" fill="#1e293b" stroke="#22d3ee" stroke-width="1.5"/>
  <polygon points="320,0 215,48 215,132 320,180" fill="#1e293b" stroke="#22d3ee" stroke-width="1.5"/>
  <rect x="105" y="48" width="110" height="84" fill="#090d16" stroke="#38bdf8" stroke-width="2"/>
  <line x1="105" y1="132" x2="0" y2="180" stroke="#a855f7" stroke-width="2"/>
  <line x1="215" y1="132" x2="320" y2="180" stroke="#a855f7" stroke-width="2"/>
  <!-- Cyber Guard pixel sprite in corridor -->
  <rect x="144" y="70" width="32" height="44" rx="3" fill="#dc2626" stroke="#0f172a" stroke-width="2"/>
  <rect x="150" y="78" width="20" height="6" fill="#fde047"/>
  <!-- First-person plasma rifle & crosshair -->
  <circle cx="160" cy="90" r="7" fill="none" stroke="#22d3ee" stroke-width="1.5"/>
  <rect x="148" y="138" width="24" height="42" rx="3" fill="#334155" stroke="#22d3ee" stroke-width="2"/>
  <rect x="155" y="132" width="10" height="14" fill="#22d3ee"/>
</svg>`;

function makeNd3DObj(partial: Partial<SceneObject>): SceneObject {
  return {
    id: uid("nd_3d"),
    name: partial.name || "Block",
    kind: partial.kind || "prop",
    shape: partial.shape || "box",
    x: partial.x ?? 0,
    y: partial.y ?? 1,
    z: partial.z ?? 0,
    width: partial.width ?? 2,
    height: partial.height ?? 2,
    depth: partial.depth ?? 2,
    rotation: 0,
    scaleX: 1,
    scaleY: 1,
    scaleZ: 1,
    color: partial.color || "#334155",
    behavior: partial.behavior || "none",
    controlledByPlayer: partial.controlledByPlayer,
    speed: 6.5,
    jumpForce: 8,
    hp: partial.hp ?? 3,
    points: 1,
    patrolRange: 4,
    shootInterval: 1.5,
    particleEffect: "sparkles",
    animStyle: "none",
    visible: true,
    castShadow: true,
    bossPhases: partial.bossPhases,
  };
}

export function convertNeonDepthsMapToScene(map: NeonDepthsMapDef): GameScene {
  const ep =
    NEON_DEPTHS_EPISODES[map.episodeIndex - 1] ?? NEON_DEPTHS_EPISODES[0];
  const cs = 3;
  const objects: SceneObject[] = [
    makeNd3DObj({
      name: "Bunker Floor",
      kind: "platform",
      shape: "box",
      x: (map.grid[0]?.length ?? 15) * cs * 0.5,
      y: -0.5,
      z: map.grid.length * cs * 0.5,
      width: (map.grid[0]?.length ?? 15) * cs,
      height: 1,
      depth: map.grid.length * cs,
      color: ep.floorColor,
      behavior: "platform",
    }),
  ];

  for (let r = 0; r < map.grid.length; r++) {
    for (let c = 0; c < map.grid[r].length; c++) {
      const ch = map.grid[r][c];
      const wx = (c + 0.5) * cs;
      const wz = (r + 0.5) * cs;
      if (ch === "S") {
        objects.push(
          makeNd3DObj({
            name: "Bunker Marine",
            kind: "player",
            shape: "box",
            x: wx,
            y: 1,
            z: wz,
            width: 1,
            height: 1.8,
            depth: 1,
            color: "#38bdf8",
            behavior: "player",
            controlledByPlayer: true,
          }),
        );
      } else if (ch === "E") {
        objects.push(
          makeNd3DObj({
            name: "Exit Elevator",
            kind: "goal",
            shape: "crystal",
            x: wx,
            y: 1.2,
            z: wz,
            width: 1.8,
            height: 2.4,
            depth: 1.8,
            color: "#22d3ee",
            behavior: "goal",
          }),
        );
      } else if (ch === "#" && (r + c) % 2 === 0) {
        objects.push(
          makeNd3DObj({
            name: "Bunker Wall",
            kind: "platform",
            shape: "box",
            x: wx,
            y: 1.5,
            z: wz,
            width: cs,
            height: 3,
            depth: cs,
            color: ep.wallColor,
            behavior: "platform",
          }),
        );
      }
    }
  }

  for (const sp of map.entities.slice(0, 8)) {
    const wx = (sp.col + 0.5) * cs;
    const wz = (sp.row + 0.5) * cs;
    if (sp.kind === "enemy") {
      objects.push(
        makeNd3DObj({
          name: sp.enemyKind ?? "Cyber Guard",
          kind: "enemy",
          shape: "box",
          x: wx,
          y: 1,
          z: wz,
          width: 1.2,
          height: 2,
          depth: 1.2,
          color: "#ef4444",
          behavior: "enemy_chase",
          hp: sp.enemyKind?.startsWith("boss_") ? 25 : 4,
          bossPhases: sp.enemyKind?.startsWith("boss_") ? 3 : undefined,
        }),
      );
    } else if (sp.kind === "medkit" || sp.kind === "ammo" || sp.kind.startsWith("key_")) {
      objects.push(
        makeNd3DObj({
          name: sp.kind,
          kind: "coin",
          shape: "crystal",
          x: wx,
          y: 0.8,
          z: wz,
          width: 0.8,
          height: 0.8,
          depth: 0.8,
          color: "#facc15",
          behavior: "collectible",
        }),
      );
    }
  }

  return {
    id: map.id,
    name: map.name,
    objects,
    tiles: [],
    rules: [],
    dialogues: [],
    customScript: "",
    backgroundColor: ep.fogColor,
    skyColor: ep.fogColor,
    backdropTheme: map.episodeIndex === 4 ? "orbit_station" : "bunker_core",
    fogEnabled: true,
    fogColor: ep.fogColor,
    fogDensity: 0.03,
    lightingPreset: "moonlight",
    worldWidth: 100,
    worldHeight: 100,
  };
}

export function convertNeonDepthsToSparkProject(): SparkProject {
  const base = createBlank3DProject("Neon Depths");
  const selected = NEON_DEPTHS_MAPS.filter(
    (m) => m.episodeIndex === 1 || m.isBoss,
  );
  const scenes = selected.map((m, idx) => ({
    ...convertNeonDepthsMapToScene(m),
    rules: idx === 0 ? base.scenes[0].rules : [],
  }));
  return {
    ...base,
    title: "Neon Depths",
    description: "3D retro sci-fi bunker FPS converted to SparkForge 3D.",
    dimension: "3d",
    cameraMode: "first-person",
    musicTrack: "bunker_pulse",
    scenes,
    activeSceneId: scenes[0]?.id ?? base.activeSceneId,
  };
}
