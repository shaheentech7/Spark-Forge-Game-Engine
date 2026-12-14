import {
  GameScene,
  SceneObject,
  SparkProject,
  TileCell,
  WhenThenRule,
} from "../../types/game";
import { createBlank2DProject, uid } from "../../templates/presets";
import { SPARK_QUEST_WORLD1_LEVELS, SPARK_QUEST_WORLDS } from "./levels";
import { SparkQuestLevelDef } from "./types";

export const SPARK_QUEST_THUMBNAIL_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 180">
  <defs>
    <linearGradient id="sqSky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#0b1f3a"/>
      <stop offset="55%" stop-color="#0284c7"/>
      <stop offset="100%" stop-color="#38bdf8"/>
    </linearGradient>
    <linearGradient id="sqHill" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#22c55e"/>
      <stop offset="100%" stop-color="#14532d"/>
    </linearGradient>
  </defs>
  <rect width="320" height="180" fill="url(#sqSky)"/>
  <circle cx="255" cy="40" r="22" fill="#fde047" opacity="0.92"/>
  <ellipse cx="75" cy="44" rx="28" ry="11" fill="#e0f2fe" opacity="0.65"/>
  <ellipse cx="185" cy="30" rx="22" ry="9" fill="#e0f2fe" opacity="0.5"/>
  <path d="M0 142 Q75 104 165 136 T320 126 L320 180 L0 180 Z" fill="url(#sqHill)" opacity="0.7"/>
  <rect x="0" y="144" width="320" height="36" fill="#14532d"/>
  <rect x="0" y="140" width="320" height="8" rx="2" fill="#22c55e"/>
  <rect x="132" y="102" width="72" height="14" rx="4" fill="#334155"/>
  <rect x="132" y="98" width="72" height="6" rx="2" fill="#4ade80"/>
  <!-- Crystal Crown Emblem -->
  <polygon points="168,54 156,74 168,94 180,74" fill="#38bdf8" stroke="#bae6fd" stroke-width="2"/>
  <polygon points="168,54 174,74 168,94" fill="#0ea5e9" opacity="0.7"/>
  <!-- Spark Hero -->
  <rect x="54" y="108" width="24" height="30" rx="6" fill="#38bdf8" stroke="#0f172a" stroke-width="2"/>
  <path d="M46 116 L54 114 L54 134 L43 130 Z" fill="#f59e0b"/>
  <rect x="61" y="114" width="14" height="8" rx="3" fill="#e0f2fe"/>
  <circle cx="71" cy="118" r="1.8" fill="#0f172a"/>
  <!-- Meadow Slime -->
  <ellipse cx="250" cy="131" rx="16" ry="11" fill="#ec4899" stroke="#831843" stroke-width="2"/>
  <circle cx="244" cy="129" r="2.2" fill="#fff"/>
  <circle cx="255" cy="129" r="2.2" fill="#fff"/>
  <!-- Floating Star & Coin -->
  <polygon points="215,64 219,73 229,74 221,80 223,90 215,85 207,90 209,80 201,74 211,73" fill="#facc15" stroke="#ca8a04" stroke-width="1.5"/>
  <circle cx="110" cy="126" r="8" fill="#facc15" stroke="#ca8a04" stroke-width="2"/>
</svg>`;

function makeEditorObj(partial: Partial<SceneObject>): SceneObject {
  return {
    id: uid("sq"),
    name: partial.name || "Object",
    kind: partial.kind || "prop",
    shape: partial.shape || "box",
    subKind: partial.subKind,
    x: partial.x ?? 120,
    y: partial.y ?? 120,
    z: 0,
    width: partial.width ?? 36,
    height: partial.height ?? 36,
    depth: 1,
    rotation: 0,
    scaleX: 1,
    scaleY: 1,
    scaleZ: 1,
    color: partial.color || "#38bdf8",
    behavior: partial.behavior || "none",
    controlledByPlayer: partial.controlledByPlayer,
    speed: partial.speed ?? 160,
    jumpForce: partial.jumpForce ?? 520,
    hp: partial.hp ?? 3,
    points: partial.points ?? 1,
    patrolRange: partial.patrolRange ?? 100,
    shootInterval: partial.shootInterval ?? 2,
    particleEffect: partial.particleEffect ?? "sparkles",
    animStyle: partial.animStyle ?? "none",
    visible: true,
    castShadow: true,
    tags: partial.tags,
  };
}

function defaultPlatformerRules(): WhenThenRule[] {
  return [
    { id: uid("rule"), enabled: true, when: "key_space", then: "jump", sound: "jump", particles: "none" },
    { id: uid("rule"), enabled: true, when: "touch_coin", then: "add_score_remove", sound: "coin", particles: "sparkles" },
    { id: uid("rule"), enabled: true, when: "touch_enemy", then: "take_damage", sound: "hit", particles: "explosion" },
    { id: uid("rule"), enabled: true, when: "touch_obstacle", then: "take_damage", sound: "hit", particles: "smoke" },
    { id: uid("rule"), enabled: true, when: "touch_goal", then: "win_game", sound: "win", particles: "sparkles" },
    { id: uid("rule"), enabled: true, when: "health_zero", then: "game_over", sound: "lose", particles: "explosion" },
  ];
}

export function convertLevelDefToGameScene(lvl: SparkQuestLevelDef): GameScene {
  const worldMeta = SPARK_QUEST_WORLDS[lvl.worldIndex - 1] ?? SPARK_QUEST_WORLDS[0];
  const ts = lvl.tileSize;
  const cols = lvl.tileRows[0]?.length ?? 120;
  const rows = lvl.tileRows.length || 14;
  const tiles: TileCell[] = [];
  const objects: SceneObject[] = [];

  for (let r = 0; r < lvl.tileRows.length; r++) {
    const rowStr = lvl.tileRows[r];
    for (let c = 0; c < rowStr.length; c++) {
      const ch = rowStr[c];
      if (ch === "#" || ch === "=") {
        tiles.push({
          col: c,
          row: r,
          color: ch === "#" ? worldMeta.groundColor : worldMeta.stoneColor,
          solid: true,
          layer: "ground",
        });
      } else if (ch === "^") {
        objects.push(
          makeEditorObj({
            name: `Spikes ${c},${r}`,
            kind: "obstacle",
            shape: "crystal",
            x: c * ts + ts / 2,
            y: r * ts + ts * 0.65,
            width: ts - 6,
            height: ts * 0.7,
            color: "#ef4444",
            behavior: "obstacle",
          }),
        );
      } else if (ch === "B") {
        objects.push(
          makeEditorObj({
            name: `Breakable Crate ${c},${r}`,
            kind: "platform",
            shape: "breakable",
            subKind: "breakable",
            x: c * ts + ts / 2,
            y: r * ts + ts / 2,
            width: ts,
            height: ts,
            color: "#b45309",
            behavior: "platform",
          }),
        );
      }
    }
  }

  for (const o of lvl.objects) {
    const px = o.col * ts + ts / 2;
    const py = o.row * ts + ts / 2;
    switch (o.type) {
      case "player":
        objects.push(
          makeEditorObj({
            name: "Crystal Knight",
            kind: "player",
            shape: "sprite_hero",
            x: px,
            y: py,
            width: 30,
            height: 36,
            color: "#38bdf8",
            behavior: "player",
            controlledByPlayer: true,
            speed: 255,
            jumpForce: 540,
          }),
        );
        break;
      case "coin":
        objects.push(
          makeEditorObj({
            name: "Gold Coin",
            kind: "coin",
            shape: "coin_disc",
            x: px,
            y: py,
            width: 24,
            height: 24,
            color: "#facc15",
            behavior: "collectible",
            points: 1,
            animStyle: "bob",
          }),
        );
        break;
      case "star":
        objects.push(
          makeEditorObj({
            name: "Hidden Crystal Star",
            kind: "coin",
            shape: "star",
            x: px,
            y: py,
            width: 30,
            height: 30,
            color: "#fde047",
            behavior: "collectible",
            points: 5,
            animStyle: "spin",
          }),
        );
        break;
      case "heart":
        objects.push(
          makeEditorObj({
            name: "Heart Crystal",
            kind: "coin",
            shape: "heart",
            subKind: "powerup_heal",
            x: px,
            y: py,
            width: 26,
            height: 26,
            color: "#f43f5e",
            behavior: "collectible",
            animStyle: "bob",
          }),
        );
        break;
      case "key":
        objects.push(
          makeEditorObj({
            name: "Meadow Key",
            kind: "coin",
            shape: "key",
            x: px,
            y: py,
            width: 28,
            height: 24,
            color: "#fbbf24",
            behavior: "collectible",
            animStyle: "bob",
          }),
        );
        break;
      case "powerup_speed":
      case "powerup_shield":
      case "powerup_magnet":
      case "powerup_jump":
        objects.push(
          makeEditorObj({
            name: `Power-Up (${o.type.replace("powerup_", "")})`,
            kind: "coin",
            shape: "powerup",
            subKind: o.type === "powerup_magnet" ? "powerup_speed" : o.type,
            x: px,
            y: py,
            width: 28,
            height: 28,
            color: o.type === "powerup_shield" ? "#38bdf8" : o.type === "powerup_speed" ? "#f97316" : "#a855f7",
            behavior: "collectible",
            animStyle: "pulse",
          }),
        );
        break;
      case "slime":
        objects.push(
          makeEditorObj({
            name: "Meadow Slime",
            kind: "enemy",
            shape: "sprite_slime",
            x: px,
            y: py,
            width: 32,
            height: 28,
            color: "#ec4899",
            behavior: "enemy_patrol",
            speed: 95,
            patrolRange: (o.rangeCols ?? 3) * ts,
            hp: 1,
          }),
        );
        break;
      case "bat":
        objects.push(
          makeEditorObj({
            name: "Sky Bat",
            kind: "enemy",
            shape: "sprite_slime",
            x: px,
            y: py,
            width: 32,
            height: 26,
            color: "#8b5cf6",
            behavior: "enemy_patrol",
            speed: 120,
            patrolRange: (o.rangeCols ?? 3) * ts,
            hp: 1,
          }),
        );
        break;
      case "chaser":
        objects.push(
          makeEditorObj({
            name: "Bramble Chaser",
            kind: "enemy",
            shape: "sprite_slime",
            x: px,
            y: py,
            width: 34,
            height: 30,
            color: "#f97316",
            behavior: "enemy_chase",
            speed: 110,
            hp: 2,
          }),
        );
        break;
      case "turret":
        objects.push(
          makeEditorObj({
            name: "Crystal Turret",
            kind: "shooter",
            shape: "cylinder",
            x: px,
            y: py,
            width: 34,
            height: 36,
            color: "#a855f7",
            behavior: "shooter",
            shootInterval: o.interval ?? 2.0,
            hp: 2,
          }),
        );
        break;
      case "boss":
        objects.push(
          makeEditorObj({
            name: o.bossKind === "crystal_slime_king" ? "Crystal Slime King" : "Moss Guardian",
            kind: "enemy",
            shape: "sprite_slime",
            x: px,
            y: py - 18,
            width: 72,
            height: 68,
            color: o.bossKind === "crystal_slime_king" ? "#7c3aed" : "#15803d",
            behavior: "enemy_patrol",
            speed: 130,
            patrolRange: 220,
            hp: o.hp ?? 10,
          }),
        );
        break;
      case "spring":
        objects.push(
          makeEditorObj({
            name: "Bounce Spring",
            kind: "platform",
            shape: "spring",
            subKind: "spring",
            x: px,
            y: py + 8,
            width: 34,
            height: 20,
            color: "#f59e0b",
            behavior: "platform",
          }),
        );
        break;
      case "moving_platform":
        objects.push(
          makeEditorObj({
            name: "Floating Ferry",
            kind: "mover",
            shape: "bridge",
            x: px,
            y: py,
            width: 96,
            height: 20,
            color: "#6366f1",
            behavior: "mover",
            speed: 85,
            patrolRange: (o.rangeCols ?? 3) * ts,
          }),
        );
        break;
      case "falling_rock":
        objects.push(
          makeEditorObj({
            name: "Falling Boulder",
            kind: "obstacle",
            shape: "falling_block",
            subKind: "falling",
            x: px,
            y: py,
            width: 36,
            height: 36,
            color: "#64748b",
            behavior: "obstacle",
          }),
        );
        break;
      case "door":
        objects.push(
          makeEditorObj({
            name: "Locked Gate",
            kind: "platform",
            shape: "sprite_crate",
            x: px,
            y: py - ts / 2,
            width: ts,
            height: ts * 2,
            color: "#d97706",
            behavior: "platform",
          }),
        );
        break;
      case "switch":
        objects.push(
          makeEditorObj({
            name: "Gate Switch",
            kind: "prop",
            shape: "box",
            x: px,
            y: py + 10,
            width: 28,
            height: 16,
            color: "#22d3ee",
            behavior: "none",
          }),
        );
        break;
      case "checkpoint":
        objects.push(
          makeEditorObj({
            name: "Checkpoint Banner",
            kind: "prop",
            shape: "checkpoint",
            subKind: "checkpoint",
            x: px,
            y: py,
            width: 28,
            height: 44,
            color: "#38bdf8",
            behavior: "none",
          }),
        );
        break;
      case "goal":
        objects.push(
          makeEditorObj({
            name: "Crystal Goal Flag",
            kind: "goal",
            shape: "sprite_flag",
            x: px,
            y: py - 10,
            width: 38,
            height: 60,
            color: "#10b981",
            behavior: "goal",
          }),
        );
        break;
    }
  }

  return {
    id: uid("sq_scene"),
    name: `W1-${lvl.levelIndex}: ${lvl.name}`,
    worldWidth: cols * ts,
    worldHeight: rows * ts,
    objects,
    tiles,
    rules: defaultPlatformerRules(),
    dialogues: lvl.tutorialHint
      ? [{ id: uid("dlg"), speaker: "Crystal Guide", text: lvl.tutorialHint, trigger: "on_start" }]
      : [],
    customScript: "",
    backgroundColor: worldMeta.skyTop,
    skyColor: worldMeta.skyBottom,
    backdropTheme: "forest",
    fogEnabled: false,
    fogColor: worldMeta.skyBottom,
    fogDensity: 0.008,
    lightingPreset: "daylight",
    pixelArt2D: false,
    parallaxEnabled: true,
    lighting2DEnabled: false,
  };
}

export function convertSparkQuestToSparkProject(): SparkProject {
  const base = createBlank2DProject("Spark Quest: Crystal Kingdom");
  const scenes = SPARK_QUEST_WORLD1_LEVELS.map((lvl) => convertLevelDefToGameScene(lvl));
  return {
    ...base,
    id: uid("proj"),
    title: "Spark Quest: Crystal Kingdom",
    description:
      "World 1 of Crystal Kingdom (10 full levels + 2 bosses, 50 levels total planned): run, double-jump, dodge turrets, collect 3 hidden stars per stage, and defeat the Crystal Slime King!",
    icon: "crown",
    dimension: "2d",
    mode2d: "platformer",
    cameraMode: "follow",
    resolution: { width: 960, height: 560 },
    gravity: 1120,
    safetyFloor: false,
    musicTrack: "forest_adventure",
    hud: {
      showScore: true,
      showHealth: true,
      showTimer: false,
      showLives: true,
      startHealth: 3,
      startLives: 3,
      timerSeconds: 90,
      targetScore: 10,
    },
    scenes,
    activeSceneId: scenes[0].id,
    updatedAt: Date.now(),
  };
}
