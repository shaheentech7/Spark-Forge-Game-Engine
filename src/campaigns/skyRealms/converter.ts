import { GameScene, SceneObject, SparkProject, WhenThenRule } from "../../types/game";
import { createBlank3DProject, uid } from "../../templates/presets";
import { SKY_REALMS_WORLD1_LEVELS } from "./levels";
import { SkyRealmsLevelDef } from "./types";

export const SKY_REALMS_THUMBNAIL_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 180">
  <defs>
    <linearGradient id="srSky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#0369a1"/>
      <stop offset="65%" stop-color="#38bdf8"/>
      <stop offset="100%" stop-color="#bae6fd"/>
    </linearGradient>
    <linearGradient id="srRock" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#64748b"/>
      <stop offset="100%" stop-color="#1e293b"/>
    </linearGradient>
  </defs>
  <rect width="320" height="180" fill="url(#srSky)"/>
  <circle cx="62" cy="36" r="18" fill="#fef08a" opacity="0.92"/>
  <ellipse cx="220" cy="34" rx="34" ry="11" fill="#ffffff" opacity="0.55"/>
  <ellipse cx="130" cy="48" rx="26" ry="8" fill="#ffffff" opacity="0.45"/>

  <!-- Distant Small Floating Island -->
  <polygon points="222,88 278,88 264,118 236,118" fill="url(#srRock)"/>
  <ellipse cx="250" cy="88" rx="28" ry="8" fill="#22c55e"/>
  <!-- Portal Ring on Far Island -->
  <ellipse cx="250" cy="72" rx="9" ry="14" fill="none" stroke="#10b981" stroke-width="3.5"/>
  <ellipse cx="250" cy="72" rx="6" ry="10" fill="#6ee7b7" opacity="0.65"/>

  <!-- Main Foreground Floating Island -->
  <polygon points="62,118 198,118 164,166 96,166" fill="url(#srRock)"/>
  <ellipse cx="130" cy="118" rx="68" ry="15" fill="#16a34a"/>
  <ellipse cx="130" cy="115" rx="62" ry="12" fill="#4ade80"/>
  <!-- Waterfall -->
  <path d="M150 124 Q158 145 154 176 L165 176 Q168 145 161 124 Z" fill="#38bdf8" opacity="0.82"/>
  <!-- Pine Trees -->
  <polygon points="84,82 72,110 96,110" fill="#15803d"/>
  <polygon points="84,70 74,94 94,94" fill="#22c55e"/>
  <!-- Golden Sky Gem -->
  <polygon points="184,96 177,106 184,116 191,106" fill="#facc15" stroke="#ca8a04" stroke-width="1.5"/>
  <!-- Sky Explorer -->
  <rect x="118" y="92" width="16" height="22" rx="5" fill="#38bdf8" stroke="#0f172a" stroke-width="1.8"/>
  <circle cx="126" cy="86" r="7" fill="#e0f2fe" stroke="#0f172a" stroke-width="1.8"/>
  <path d="M118 98 L108 106 L118 108 Z" fill="#f59e0b"/>
</svg>`;

function make3DObj(partial: Partial<SceneObject>): SceneObject {
  return {
    id: uid("sr"),
    name: partial.name || "Sky Object",
    kind: partial.kind || "prop",
    shape: partial.shape || "box",
    subKind: partial.subKind,
    x: partial.x ?? 0,
    y: partial.y ?? 0,
    z: partial.z ?? 0,
    width: partial.width ?? 1.4,
    height: partial.height ?? 1.4,
    depth: partial.depth ?? 1.4,
    rotation: partial.rotation ?? 0,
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
    patrolRange: partial.patrolRange ?? 4,
    shootInterval: partial.shootInterval ?? 2.2,
    particleEffect: "sparkles",
    animStyle: partial.animStyle ?? "none",
    visible: true,
    castShadow: true,
  };
}

function default3DRules(): WhenThenRule[] {
  return [
    { id: uid("rule"), enabled: true, when: "key_space", then: "jump", sound: "jump", particles: "none" },
    { id: uid("rule"), enabled: true, when: "touch_coin", then: "add_score_remove", sound: "coin", particles: "sparkles" },
    { id: uid("rule"), enabled: true, when: "touch_enemy", then: "take_damage", sound: "hit", particles: "explosion" },
    { id: uid("rule"), enabled: true, when: "touch_obstacle", then: "take_damage", sound: "hit", particles: "smoke" },
    { id: uid("rule"), enabled: true, when: "touch_goal", then: "next_scene", sound: "win", particles: "sparkles" },
    { id: uid("rule"), enabled: true, when: "health_zero", then: "game_over", sound: "lose", particles: "explosion" },
  ];
}

export function convertSkyRealmsLevelToScene(lvl: SkyRealmsLevelDef): GameScene {
  const objects: SceneObject[] = [];

  for (const o of lvl.objects) {
    switch (o.type) {
      case "player":
        objects.push(
          make3DObj({
            name: "Sky Explorer",
            kind: "player",
            shape: "sprite_hero",
            x: o.x,
            y: o.y,
            z: o.z,
            width: 1.1,
            height: 1.7,
            depth: 1.1,
            color: "#38bdf8",
            behavior: "player",
            controlledByPlayer: true,
            speed: 7.5,
            jumpForce: 10.5,
          }),
        );
        break;
      case "island":
        objects.push(
          make3DObj({
            name: "Floating Island",
            kind: "platform",
            shape: "box",
            x: o.x,
            y: o.y - (o.h ?? 2.2),
            z: o.z,
            width: o.w ?? 10,
            height: o.h ?? 2.2,
            depth: o.d ?? 10,
            color: "#22c55e",
            behavior: "platform",
          }),
        );
        break;
      case "moving_platform":
        objects.push(
          make3DObj({
            name: "Sky Ferry",
            kind: "mover",
            shape: "bridge",
            x: o.x,
            y: o.y - (o.h ?? 0.8),
            z: o.z,
            width: o.w ?? 5,
            height: o.h ?? 0.8,
            depth: o.d ?? 5,
            color: "#6366f1",
            behavior: "mover",
            speed: 2.5,
            patrolRange: o.range ?? 4,
          }),
        );
        break;
      case "falling_tile":
        objects.push(
          make3DObj({
            name: "Falling Sky Tile",
            kind: "platform",
            shape: "falling_block",
            subKind: "falling",
            x: o.x,
            y: o.y - (o.h ?? 0.8),
            z: o.z,
            width: o.w ?? 4.5,
            height: o.h ?? 0.8,
            depth: o.d ?? 4.5,
            color: "#94a3b8",
            behavior: "platform",
          }),
        );
        break;
      case "rotating_blade":
        objects.push(
          make3DObj({
            name: "Spinning Blade",
            kind: "obstacle",
            shape: "saw",
            subKind: "saw",
            x: o.x,
            y: o.y + 0.4,
            z: o.z,
            width: o.w ?? 4.2,
            height: 0.7,
            depth: 1.2,
            color: "#ef4444",
            behavior: "obstacle",
            animStyle: "spin",
          }),
        );
        break;
      case "bounce_pad":
        objects.push(
          make3DObj({
            name: "Wind Bounce Pad",
            kind: "platform",
            shape: "spring",
            subKind: "spring",
            x: o.x,
            y: o.y,
            z: o.z,
            width: 2.4,
            height: 0.55,
            depth: 2.4,
            color: "#f59e0b",
            behavior: "platform",
          }),
        );
        break;
      case "lava":
        objects.push(
          make3DObj({
            name: "Magma Pool",
            kind: "obstacle",
            shape: "lava",
            subKind: "lava",
            x: o.x,
            y: o.y,
            z: o.z,
            width: o.w ?? 3.5,
            height: 0.3,
            depth: o.d ?? 3.5,
            color: "#ea580c",
            behavior: "obstacle",
          }),
        );
        break;
      case "water":
        objects.push(
          make3DObj({
            name: "Sky Pond",
            kind: "water",
            shape: "water",
            x: o.x,
            y: o.y,
            z: o.z,
            width: o.w ?? 4.5,
            height: 0.25,
            depth: o.d ?? 4.5,
            color: "#0ea5e9",
            behavior: "none",
          }),
        );
        break;
      case "gem":
        objects.push(
          make3DObj({
            name: "Sky Gem",
            kind: "coin",
            shape: "crystal",
            x: o.x,
            y: o.y,
            z: o.z,
            width: 0.9,
            height: 1.2,
            depth: 0.9,
            color: "#facc15",
            behavior: "collectible",
            animStyle: "bob",
          }),
        );
        break;
      case "heart":
        objects.push(
          make3DObj({
            name: "Heart Crystal",
            kind: "coin",
            shape: "heart",
            subKind: "powerup_heal",
            x: o.x,
            y: o.y,
            z: o.z,
            width: 0.9,
            height: 0.9,
            depth: 0.9,
            color: "#f43f5e",
            behavior: "collectible",
            animStyle: "bob",
          }),
        );
        break;
      case "key":
        objects.push(
          make3DObj({
            name: "Sun Key",
            kind: "coin",
            shape: "key",
            x: o.x,
            y: o.y,
            z: o.z,
            width: 1.0,
            height: 1.0,
            depth: 1.0,
            color: "#fbbf24",
            behavior: "collectible",
            animStyle: "spin",
          }),
        );
        break;
      case "powerup_speed":
      case "powerup_shield":
      case "powerup_glide":
        objects.push(
          make3DObj({
            name: o.type.replace("powerup_", "Power-up "),
            kind: "coin",
            shape: "powerup",
            subKind: o.type === "powerup_glide" ? "powerup_jump" : o.type,
            x: o.x,
            y: o.y,
            z: o.z,
            width: 1.0,
            height: 1.0,
            depth: 1.0,
            color: o.type === "powerup_shield" ? "#38bdf8" : "#a855f7",
            behavior: "collectible",
            animStyle: "pulse",
          }),
        );
        break;
      case "door":
        objects.push(
          make3DObj({
            name: "Locked Stone Gate",
            kind: "platform",
            shape: "box",
            x: o.x,
            y: o.y,
            z: o.z,
            width: o.w ?? 4,
            height: o.h ?? 3.4,
            depth: o.d ?? 1.8,
            color: "#d97706",
            behavior: "platform",
          }),
        );
        break;
      case "switch":
        objects.push(
          make3DObj({
            name: "Runic Switch",
            kind: "prop",
            shape: "cylinder",
            x: o.x,
            y: o.y,
            z: o.z,
            width: 1.6,
            height: 0.35,
            depth: 1.6,
            color: "#22d3ee",
            behavior: "none",
          }),
        );
        break;
      case "checkpoint":
        objects.push(
          make3DObj({
            name: "Sky Beacon",
            kind: "prop",
            shape: "checkpoint",
            subKind: "checkpoint",
            x: o.x,
            y: o.y,
            z: o.z,
            width: 1.0,
            height: 2.2,
            depth: 1.0,
            color: "#38bdf8",
            behavior: "none",
          }),
        );
        break;
      case "portal":
        objects.push(
          make3DObj({
            name: "Sky Portal",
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
        break;
      case "enemy_patrol":
        objects.push(
          make3DObj({
            name: "Meadow Sentinel",
            kind: "enemy",
            shape: "sprite_slime",
            x: o.x,
            y: o.y,
            z: o.z,
            width: 1.3,
            height: 1.2,
            depth: 1.3,
            color: "#ec4899",
            behavior: "enemy_patrol",
            speed: 3.0,
            patrolRange: o.range ?? 3,
          }),
        );
        break;
      case "enemy_chaser":
        objects.push(
          make3DObj({
            name: "Gale Hound",
            kind: "enemy",
            shape: "sprite_slime",
            x: o.x,
            y: o.y,
            z: o.z,
            width: 1.4,
            height: 1.4,
            depth: 1.4,
            color: "#f97316",
            behavior: "enemy_chase",
            speed: 3.6,
            hp: 2,
          }),
        );
        break;
      case "enemy_shooter":
        objects.push(
          make3DObj({
            name: "Aether Turret",
            kind: "shooter",
            shape: "cylinder",
            x: o.x,
            y: o.y,
            z: o.z,
            width: 1.3,
            height: 2.0,
            depth: 1.3,
            color: "#a855f7",
            behavior: "shooter",
            shootInterval: o.interval ?? 2.2,
            hp: 2,
          }),
        );
        break;
      case "boss":
        objects.push(
          make3DObj({
            name: o.bossKind === "sky_titan" ? "Sky Titan" : "Storm Golem",
            kind: "enemy",
            shape: "sprite_slime",
            x: o.x,
            y: o.y,
            z: o.z,
            width: 3.2,
            height: 3.6,
            depth: 3.2,
            color: o.bossKind === "sky_titan" ? "#7c3aed" : "#2563eb",
            behavior: "enemy_patrol",
            speed: 3.4,
            patrolRange: 7,
            hp: o.hp ?? 10,
          }),
        );
        break;
      case "tree":
        objects.push(
          make3DObj({
            name: "Sky Pine",
            kind: "prop",
            shape: "tree",
            x: o.x,
            y: o.y,
            z: o.z,
            width: 1.6,
            height: 3.2,
            depth: 1.6,
            color: "#16a34a",
            behavior: "none",
          }),
        );
        break;
      case "rock":
        objects.push(
          make3DObj({
            name: "Boulder",
            kind: "platform",
            shape: "rock",
            x: o.x,
            y: o.y,
            z: o.z,
            width: 1.6,
            height: 1.2,
            depth: 1.6,
            color: "#64748b",
            behavior: "platform",
          }),
        );
        break;
      case "ruin_pillar":
        objects.push(
          make3DObj({
            name: "Ruin Wall",
            kind: "platform",
            shape: "box",
            x: o.x,
            y: o.y,
            z: o.z,
            width: o.w ?? 2,
            height: o.h ?? 3,
            depth: o.d ?? 2,
            color: "#94a3b8",
            behavior: "platform",
          }),
        );
        break;
    }
  }

  return {
    id: uid("sr_scene"),
    name: `W1-${lvl.levelIndex}: ${lvl.name}`,
    objects,
    tiles: [],
    rules: default3DRules(),
    dialogues: lvl.tutorialHint
      ? [{ id: uid("dlg"), speaker: "Sky Guide", text: lvl.tutorialHint, trigger: "on_start" }]
      : [],
    customScript: "",
    backgroundColor: "#091326",
    skyColor: lvl.skyColor,
    backdropTheme: "forest",
    fogEnabled: true,
    fogColor: lvl.fogColor,
    fogDensity: 0.008,
    lightingPreset: lvl.initialTimeOfDay >= 19 ? "moonlight" : lvl.initialTimeOfDay >= 17 ? "sunset" : "daylight",
    timeOfDay: lvl.initialTimeOfDay,
    ambientIntensity: 0.72,
    sunIntensity: 1.32,
    skyBrightness: 1.0,
    exposure: 0.88,
    shadowSoftness: 2.5,
  };
}

export function convertSkyRealmsToSparkProject(): SparkProject {
  const base = createBlank3DProject("Sky Realms: The Lost Islands");
  const scenes = SKY_REALMS_WORLD1_LEVELS.map((lvl) => convertSkyRealmsLevelToScene(lvl));
  return {
    ...base,
    id: uid("proj"),
    title: "Sky Realms: The Lost Islands",
    description:
      "World 1 of Sky Realms (8 complete 3D floating island levels + 2 bosses, 32 levels total planned): explore parkour islands, solve switch puzzles, sprint timed races, and defeat the Sky Titan!",
    icon: "compass",
    dimension: "3d",
    cameraMode: "third-person",
    gravity: 24,
    safetyFloor: false,
    musicTrack: "happy_quest",
    hud: {
      showScore: true,
      showHealth: true,
      showTimer: false,
      showLives: true,
      startHealth: 3,
      startLives: 3,
      timerSeconds: 60,
      targetScore: 5,
    },
    scenes,
    activeSceneId: scenes[0].id,
    updatedAt: Date.now(),
  };
}
