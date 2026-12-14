import { GameScene, SceneObject, SparkProject } from "../../types/game";
import { createBlank2DProject, uid } from "../../templates/presets";
import { SKY_VANGUARD_STAGES, SKY_VANGUARD_ZONES } from "./waves";
import { SkyVanguardStageDef } from "./types";

export const SKY_VANGUARD_THUMBNAIL_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 180">
  <defs>
    <linearGradient id="svSky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#020617"/>
      <stop offset="55%" stop-color="#0369a1"/>
      <stop offset="100%" stop-color="#38bdf8"/>
    </linearGradient>
  </defs>
  <rect width="320" height="180" fill="url(#svSky)"/>
  <circle cx="65" cy="40" r="14" fill="#e0f2fe" opacity="0.25"/>
  <circle cx="245" cy="128" r="24" fill="#e0f2fe" opacity="0.2"/>
  <!-- Boss Gunship Top -->
  <rect x="108" y="20" width="104" height="32" rx="6" fill="#7f1d1d" stroke="#fde047" stroke-width="2"/>
  <circle cx="160" cy="36" r="9" fill="#22d3ee"/>
  <!-- Enemy Fighters -->
  <polygon points="80,68 70,52 90,52" fill="#ef4444" stroke="#0f172a" stroke-width="1.5"/>
  <polygon points="240,68 230,52 250,52" fill="#ef4444" stroke="#0f172a" stroke-width="1.5"/>
  <!-- Spread Lasers -->
  <line x1="160" y1="115" x2="160" y2="70" stroke="#38bdf8" stroke-width="4" stroke-linecap="round"/>
  <line x1="150" y1="118" x2="122" y2="76" stroke="#22d3ee" stroke-width="3" stroke-linecap="round"/>
  <line x1="170" y1="118" x2="198" y2="76" stroke="#22d3ee" stroke-width="3" stroke-linecap="round"/>
  <!-- Player Striker Jet -->
  <polygon points="160,114 134,154 160,144 186,154" fill="#38bdf8" stroke="#f8fafc" stroke-width="2"/>
  <polygon points="160,124 154,140 166,140" fill="#facc15"/>
</svg>`;

function makeSvObj(partial: Partial<SceneObject>): SceneObject {
  return {
    id: uid("sv_obj"),
    name: partial.name || "Craft",
    kind: partial.kind || "prop",
    shape: partial.shape || "plane_vehicle",
    x: partial.x ?? 270,
    y: partial.y ?? 300,
    z: 0,
    width: partial.width ?? 40,
    height: partial.height ?? 40,
    depth: 1,
    rotation: 0,
    scaleX: 1,
    scaleY: 1,
    scaleZ: 1,
    color: partial.color || "#38bdf8",
    behavior: partial.behavior || "none",
    controlledByPlayer: partial.controlledByPlayer,
    speed: partial.speed ?? 260,
    jumpForce: 0,
    hp: partial.hp ?? 3,
    points: partial.points ?? 1,
    patrolRange: 110,
    shootInterval: 1.3,
    particleEffect: "sparkles",
    animStyle: "none",
    visible: true,
    castShadow: true,
    actionSpriteId: partial.actionSpriteId,
    bossPhases: partial.bossPhases,
  };
}

export function convertSkyVanguardStageToScene(stage: SkyVanguardStageDef): GameScene {
  const zone = SKY_VANGUARD_ZONES[stage.zoneIndex - 1] ?? SKY_VANGUARD_ZONES[0];
  const objects: SceneObject[] = [
    makeSvObj({
      name: "Vanguard Falcon Jet",
      kind: "player",
      shape: "plane_vehicle",
      x: 270,
      y: 520,
      width: 44,
      height: 44,
      color: "#38bdf8",
      behavior: "player",
      controlledByPlayer: true,
      actionSpriteId: "ap_veh_jet_striker",
    }),
  ];

  stage.waves.slice(0, 6).forEach((w, idx) => {
    objects.push(
      makeSvObj({
        name: w.enemyKind === "boss" ? stage.bossName ?? "Zone Boss" : `Squad ${w.enemyKind}`,
        kind: "enemy",
        shape: "plane_vehicle",
        x: 110 + ((idx * 130) % 460),
        y: 90 + idx * 55,
        width: w.enemyKind === "boss" ? 110 : 38,
        height: w.enemyKind === "boss" ? 76 : 38,
        color: w.enemyKind === "boss" ? "#dc2626" : "#ef4444",
        behavior: "shooter",
        hp: w.enemyKind === "boss" ? 30 : 3,
        bossPhases: w.enemyKind === "boss" ? 3 : undefined,
      }),
    );
  });

  objects.push(
    makeSvObj({
      name: "Airspace Exit Beacon",
      kind: "goal",
      shape: "star",
      x: 270,
      y: 44,
      width: 36,
      height: 36,
      color: "#facc15",
      behavior: "goal",
    }),
  );

  return {
    id: stage.id,
    name: stage.name,
    objects,
    tiles: [],
    rules: [],
    dialogues: [],
    customScript: "",
    backgroundColor: zone.skyTop,
    skyColor: zone.skyBottom,
    backdropTheme: stage.zoneIndex === 5 ? "orbit_station" : stage.zoneIndex === 2 ? "storm_clouds" : "space",
    fogEnabled: false,
    fogColor: zone.skyBottom,
    fogDensity: 0.01,
    lightingPreset: "daylight",
    worldWidth: 960,
    worldHeight: 640,
  };
}

export function convertSkyVanguardToSparkProject(): SparkProject {
  const base = createBlank2DProject("Sky Vanguard: Steel Storm");
  const selected = SKY_VANGUARD_STAGES.filter(
    (s) => s.zoneIndex === 1 || s.stageInZone === 6,
  );
  const scenes = selected.map((st, idx) => ({
    ...convertSkyVanguardStageToScene(st),
    rules: idx === 0 ? base.scenes[0].rules : [],
  }));
  return {
    ...base,
    title: "Sky Vanguard: Steel Storm",
    description: "Vertical arcade shoot-em-up campaign converted to SparkForge 2D.",
    dimension: "2d",
    mode2d: "topdown",
    cameraMode: "fixed",
    musicTrack: "steel_carrier",
    scenes,
    activeSceneId: scenes[0]?.id ?? base.activeSceneId,
  };
}
