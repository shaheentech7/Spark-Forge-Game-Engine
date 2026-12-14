import { GameScene, SceneObject, SparkProject, WhenThenRule } from "../../types/game";
import { createBlank3DProject, uid } from "../../templates/presets";
import { AETHER_WORLDS, ECHOES_OF_AETHER_LEVELS } from "./levels";
import { AetherLevelDef } from "./types";

export const ECHOES_OF_AETHER_THUMBNAIL_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 180">
  <defs>
    <linearGradient id="eaSky" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#0f172a"/>
      <stop offset="50%" stop-color="#1d4ed8"/>
      <stop offset="100%" stop-color="#22d3ee"/>
    </linearGradient>
    <linearGradient id="eaCrystal" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#67e8f9"/>
      <stop offset="100%" stop-color="#a855f7"/>
    </linearGradient>
  </defs>
  <rect width="320" height="180" fill="url(#eaSky)"/>
  <circle cx="255" cy="42" r="24" fill="#fef08a" opacity="0.9"/>
  <path d="M0 140 L70 92 L135 128 L205 78 L280 120 L320 96 L320 180 L0 180 Z" fill="#0f172a" opacity="0.55"/>
  <polygon points="85,126 235,126 205,168 115,168" fill="#334155"/>
  <ellipse cx="160" cy="126" rx="75" ry="14" fill="#22c55e"/>
  <polygon points="160,44 146,84 160,116 174,84" fill="url(#eaCrystal)" stroke="#e0f2fe" stroke-width="2"/>
  <rect x="116" y="96" width="16" height="24" rx="4" fill="#0ea5e9" stroke="#0f172a" stroke-width="2"/>
  <circle cx="124" cy="89" r="7" fill="#bae6fd" stroke="#0f172a" stroke-width="2"/>
  <path d="M132 103 L148 92" stroke="#facc15" stroke-width="3" stroke-linecap="round"/>
  <circle cx="206" cy="108" r="10" fill="#f97316" opacity="0.85"/>
  <polygon points="200,98 206,88 212,98" fill="#facc15"/>
</svg>`;

function make3DObj(partial: Partial<SceneObject>): SceneObject {
  return {
    id: uid("ea"),
    name: partial.name || "Aether Object",
    kind: partial.kind || "prop",
    shape: partial.shape || "box",
    subKind: partial.subKind,
    surfaceKind: partial.surfaceKind,
    x: partial.x ?? 0,
    y: partial.y ?? 0,
    z: partial.z ?? 0,
    width: partial.width ?? 1.4,
    height: partial.height ?? 1.4,
    depth: partial.depth ?? 1.4,
    rotation: 0,
    scaleX: 1,
    scaleY: 1,
    scaleZ: 1,
    color: partial.color || "#38bdf8",
    behavior: partial.behavior || "none",
    controlledByPlayer: partial.controlledByPlayer,
    speed: partial.speed ?? 7.5,
    jumpForce: partial.jumpForce ?? 10.5,
    hp: partial.hp ?? 3,
    points: partial.points ?? 1,
    patrolRange: partial.patrolRange ?? 3.5,
    shootInterval: 2.2,
    particleEffect: "sparkles",
    animStyle: partial.animStyle ?? "none",
    visible: true,
    castShadow: true,
  };
}

function defaultRules(): WhenThenRule[] {
  return [
    { id: uid("rule"), enabled: true, when: "key_space", then: "jump", sound: "jump", particles: "none" },
    { id: uid("rule"), enabled: true, when: "touch_coin", then: "add_score_remove", sound: "coin", particles: "sparkles" },
    { id: uid("rule"), enabled: true, when: "touch_enemy", then: "take_damage", sound: "hit", particles: "explosion" },
    { id: uid("rule"), enabled: true, when: "touch_goal", then: "next_scene", sound: "win", particles: "sparkles" },
    { id: uid("rule"), enabled: true, when: "health_zero", then: "game_over", sound: "lose", particles: "explosion" },
  ];
}

export function convertAetherLevelToScene(lvl: AetherLevelDef): GameScene {
  const world = AETHER_WORLDS.find((w) => w.id === lvl.worldId) ?? AETHER_WORLDS[0];
  const objects: SceneObject[] = [];
  for (const o of lvl.objects) {
    if (o.type === "player") {
      objects.push(
        make3DObj({
          name: "Aether Knight",
          kind: "player",
          shape: "sprite_hero",
          x: o.x,
          y: o.y,
          z: o.z,
          width: 1.1,
          height: 1.75,
          depth: 1.1,
          color: "#0ea5e9",
          behavior: "player",
          controlledByPlayer: true,
        }),
      );
    } else if (o.type === "platform") {
      objects.push(
        make3DObj({
          name: "Realm Plateau",
          kind: "platform",
          shape: "box",
          surfaceKind: o.surfaceKind ?? world.surfaceKind,
          x: o.x,
          y: o.y - (o.h ?? 2.4) * 0.5,
          z: o.z,
          width: o.w ?? 10,
          height: o.h ?? 2.4,
          depth: o.d ?? 10,
          color: o.color ?? world.topColor,
          behavior: "platform",
        }),
      );
    } else if (o.type === "moving_platform") {
      objects.push(
        make3DObj({
          name: "Aether Ferry",
          kind: "mover",
          shape: "bridge",
          surfaceKind: "metal",
          x: o.x,
          y: o.y,
          z: o.z,
          width: o.w ?? 5,
          height: o.h ?? 0.9,
          depth: o.d ?? 5,
          color: "#6366f1",
          behavior: "mover",
          patrolRange: o.range ?? 3,
        }),
      );
    } else if (o.type === "coin" || o.type === "relic") {
      objects.push(
        make3DObj({
          name: o.type === "relic" ? "Aether Relic" : "Gold Coin",
          kind: "coin",
          shape: o.type === "relic" ? "crystal" : "coin_disc",
          x: o.x,
          y: o.y,
          z: o.z,
          width: 0.95,
          height: 1.1,
          depth: 0.95,
          color: o.type === "relic" ? "#38bdf8" : "#facc15",
          behavior: "collectible",
          animStyle: "bob",
        }),
      );
    } else if (o.type === "enemy" || o.type === "boss") {
      objects.push(
        make3DObj({
          name: o.type === "boss" ? world.bossName : o.enemyKind || "Aether Foe",
          kind: "enemy",
          shape: "sprite_slime",
          x: o.x,
          y: o.y,
          z: o.z,
          width: o.type === "boss" ? 3.0 : 1.4,
          height: o.type === "boss" ? 3.2 : 1.4,
          depth: o.type === "boss" ? 3.0 : 1.4,
          color: o.type === "boss" ? "#f97316" : "#ec4899",
          behavior: "enemy_patrol",
          hp: o.type === "boss" ? 18 : 3,
        }),
      );
    } else if (o.type === "portal") {
      objects.push(
        make3DObj({
          name: "Aether Portal",
          kind: "goal",
          shape: "sprite_flag",
          x: o.x,
          y: o.y,
          z: o.z,
          width: 2.2,
          height: 3.2,
          depth: 1.6,
          color: "#10b981",
          behavior: "goal",
        }),
      );
    } else if (o.type === "tree" || o.type === "pillar" || o.type === "lantern") {
      objects.push(
        make3DObj({
          name: o.type === "tree" ? "Realm Tree" : o.type === "pillar" ? "Stone Pillar" : "Aether Lantern",
          kind: "prop",
          shape: o.type === "tree" ? "tree" : "cylinder",
          x: o.x,
          y: o.y,
          z: o.z,
          width: 1.4,
          height: 2.8,
          depth: 1.4,
          color: o.type === "lantern" ? "#facc15" : world.rockColor,
        }),
      );
    }
  }

  return {
    id: uid("ea_scene"),
    name: `W${lvl.worldIndex}-${lvl.levelIndex}: ${lvl.name}`,
    objects,
    tiles: [],
    rules: defaultRules(),
    dialogues: lvl.tutorialHint
      ? [{ id: uid("dlg"), speaker: "Aether Guide", text: lvl.tutorialHint, trigger: "on_start" }]
      : [],
    customScript: "",
    backgroundColor: "#070b14",
    skyColor: lvl.skyColor,
    backdropTheme: lvl.worldId === "desert" ? "desert" : lvl.worldId === "frost" ? "snow" : "forest",
    fogEnabled: true,
    fogColor: lvl.fogColor,
    fogDensity: 0.008,
    lightingPreset: lvl.worldId === "ember" ? "moonlight" : "daylight",
    timeOfDay: lvl.initialTimeOfDay,
    ambientIntensity: 0.72,
    sunIntensity: 1.35,
    skyBrightness: 1.0,
    exposure: 0.92,
    shadowSoftness: 2.5,
  };
}

export function convertEchoesOfAetherToSparkProject(): SparkProject {
  const base = createBlank3DProject("Echoes of Aether");
  // Convert the flagship stage + boss from each of the 5 worlds (10 rich 3D scenes)
  const sampleLevels = ECHOES_OF_AETHER_LEVELS.filter(
    (l) => l.levelIndex === 1 || l.levelIndex === 6,
  );
  const scenes = sampleLevels.map((l) => convertAetherLevelToScene(l));
  return {
    ...base,
    id: uid("proj"),
    title: "Echoes of Aether",
    description:
      "Full 3D Action-Adventure RPG spanning 5 worlds and 30 stages: 3-hit sword combos, Aether Bolts, gliding, RPG leveling, skill branches, and 3-phase world bosses.",
    icon: "sparkles",
    dimension: "3d",
    cameraMode: "third-person",
    gravity: 25,
    safetyFloor: false,
    musicTrack: "aether_highlands",
    hud: {
      showScore: true,
      showHealth: true,
      showTimer: false,
      showLives: true,
      startHealth: 5,
      startLives: 3,
      timerSeconds: 120,
      targetScore: 10,
    },
    scenes,
    activeSceneId: scenes[0].id,
    updatedAt: Date.now(),
  };
}
