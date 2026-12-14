import { GameScene, SceneObject, SparkProject } from "../../types/game";
import { createBlank2DProject, uid } from "../../templates/presets";
import { IRON_DAWN_MISSIONS, IRON_DAWN_STAGES } from "./levels";
import { IronDawnStageDef } from "./types";

export const IRON_DAWN_THUMBNAIL_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 180">
  <defs>
    <linearGradient id="idSky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#0b132b"/>
      <stop offset="55%" stop-color="#7c2d12"/>
      <stop offset="100%" stop-color="#f97316"/>
    </linearGradient>
  </defs>
  <rect width="320" height="180" fill="url(#idSky)"/>
  <circle cx="255" cy="52" r="24" fill="#fb923c" opacity="0.75"/>
  <path d="M0 135 L50 100 L110 132 L175 95 L250 128 L320 104 L320 180 L0 180 Z" fill="#1e293b" opacity="0.7"/>
  <rect x="0" y="142" width="320" height="38" fill="#0f172a"/>
  <rect x="0" y="138" width="320" height="6" fill="#f97316"/>
  <!-- Commando Hero -->
  <rect x="52" y="96" width="24" height="40" rx="3" fill="#2563eb" stroke="#0f172a" stroke-width="2"/>
  <rect x="52" y="101" width="24" height="6" fill="#f97316"/>
  <rect x="70" y="112" width="24" height="7" fill="#cbd5e1" stroke="#0f172a" stroke-width="1.5"/>
  <polygon points="94,111 108,115 94,120" fill="#fde047"/>
  <!-- Laser shots -->
  <rect x="116" y="113" width="18" height="4" rx="2" fill="#fde047"/>
  <rect x="148" y="113" width="18" height="4" rx="2" fill="#fde047"/>
  <!-- Mech Boss silhouette -->
  <rect x="218" y="68" width="64" height="68" rx="6" fill="#991b1b" stroke="#0f172a" stroke-width="2.5"/>
  <rect x="228" y="82" width="24" height="10" rx="2" fill="#fde047"/>
  <rect x="196" y="94" width="24" height="10" fill="#475569" stroke="#0f172a" stroke-width="2"/>
  <rect x="228" y="130" width="14" height="12" fill="#334155"/>
  <rect x="258" y="130" width="14" height="12" fill="#334155"/>
</svg>`;

function makeObj(partial: Partial<SceneObject>): SceneObject {
  return {
    id: uid("id_obj"),
    name: partial.name || "Object",
    kind: partial.kind || "prop",
    shape: partial.shape || "box",
    x: partial.x ?? 100,
    y: partial.y ?? 100,
    z: 0,
    width: partial.width ?? 36,
    height: partial.height ?? 36,
    depth: 1,
    rotation: 0,
    scaleX: 1,
    scaleY: 1,
    scaleZ: 1,
    color: partial.color || "#3b82f6",
    behavior: partial.behavior || "none",
    controlledByPlayer: partial.controlledByPlayer,
    speed: partial.speed ?? 210,
    jumpForce: partial.jumpForce ?? 540,
    hp: partial.hp ?? 3,
    points: partial.points ?? 1,
    patrolRange: partial.patrolRange ?? 90,
    shootInterval: partial.shootInterval ?? 1.6,
    particleEffect: "sparkles",
    animStyle: "none",
    visible: true,
    castShadow: true,
    tags: partial.tags,
    actionSpriteId: partial.actionSpriteId,
    weaponId: partial.weaponId,
    bossPhases: partial.bossPhases,
  };
}

export function convertIronDawnStageToScene(stage: IronDawnStageDef): GameScene {
  const mission =
    IRON_DAWN_MISSIONS[stage.missionIndex - 1] ?? IRON_DAWN_MISSIONS[0];
  const objects: SceneObject[] = [];

  objects.push(
    makeObj({
      name: "Ember Commando",
      kind: "player",
      shape: "sprite_hero",
      x: stage.playerStartX,
      y: stage.playerStartY,
      width: 32,
      height: 44,
      color: "#2563eb",
      behavior: "player",
      controlledByPlayer: true,
      speed: 250,
      jumpForce: 545,
      actionSpriteId: "ap_hero_commando",
      weaponId: "ap_wpn_pistol_tac",
    }),
  );

  for (const pl of stage.platforms) {
    objects.push(
      makeObj({
        name: pl.kind === "solid" ? "Terrain" : "Platform",
        kind: pl.kind === "mover" || pl.kind === "elevator" ? "mover" : "platform",
        shape: "box",
        x: pl.x + pl.w / 2,
        y: pl.y + pl.h / 2,
        width: pl.w,
        height: pl.h,
        color: pl.kind === "solid" ? mission.groundColor : mission.accentColor,
        behavior: pl.kind === "mover" || pl.kind === "elevator" ? "mover" : "platform",
      }),
    );
  }

  for (const en of stage.enemies.slice(0, 18)) {
    objects.push(
      makeObj({
        name: en.bossName ?? `Squad ${en.kind}`,
        kind: "enemy",
        shape: "sprite_slime",
        x: en.x,
        y: en.y,
        width: en.kind === "boss" ? 92 : 34,
        height: en.kind === "boss" ? 104 : 44,
        color: en.kind === "boss" ? "#dc2626" : "#ef4444",
        behavior: en.kind === "turret" || en.kind === "boss" ? "shooter" : "enemy_patrol",
        hp: en.kind === "boss" ? 30 : 3,
        bossPhases: en.kind === "boss" ? 3 : undefined,
      }),
    );
  }

  for (const pk of stage.pickups.slice(0, 14)) {
    objects.push(
      makeObj({
        name: `Supply ${pk.kind}`,
        kind: "coin",
        shape: "coin_disc",
        x: pk.x,
        y: pk.y,
        width: 26,
        height: 26,
        color: pk.kind === "health" ? "#ef4444" : "#facc15",
        behavior: "collectible",
      }),
    );
  }

  objects.push(
    makeObj({
      name: "Extraction Gate",
      kind: "goal",
      shape: "sprite_flag",
      x: stage.goalX,
      y: stage.goalY,
      width: 44,
      height: 76,
      color: "#22d3ee",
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
    backgroundColor: mission.skyTop,
    skyColor: mission.skyBottom,
    backdropTheme: mission.theme === "jungle" ? "forest" : mission.theme,
    fogEnabled: false,
    fogColor: mission.skyBottom,
    fogDensity: 0.01,
    lightingPreset: "daylight",
    worldWidth: stage.width,
    worldHeight: stage.height,
  };
}

export function convertIronDawnToSparkProject(): SparkProject {
  const base = createBlank2DProject("Iron Dawn: Operation Ember");
  const selectedStages = IRON_DAWN_STAGES.filter(
    (s) => s.missionIndex === 1 || s.stageInMission === 4,
  );
  const scenes = selectedStages.map((st, idx) => ({
    ...convertIronDawnStageToScene(st),
    rules: idx === 0 ? base.scenes[0].rules : [],
  }));
  return {
    ...base,
    title: "Iron Dawn: Operation Ember",
    description: "6-mission run-and-gun action campaign converted to SparkForge 2D.",
    dimension: "2d",
    mode2d: "platformer",
    cameraMode: "follow",
    musicTrack: "action_assault",
    scenes,
    activeSceneId: scenes[0]?.id ?? base.activeSceneId,
  };
}
