export interface SkyRealmsWorldMeta {
  worldIndex: number; // 1..4
  id: string;
  name: string;
  subtitle: string;
  themeColor: string;
  skyColor: string;
  fogColor: string;
  islandTopColor: string;
  islandRockColor: string;
  levelsTotal: number;
  implemented: boolean;
}

export type SkyRealmsObjType =
  | "player"
  | "island"
  | "moving_platform"
  | "falling_tile"
  | "rotating_blade"
  | "bounce_pad"
  | "lava"
  | "water"
  | "checkpoint"
  | "key"
  | "door"
  | "switch"
  | "portal"
  | "gem"
  | "heart"
  | "powerup_speed"
  | "powerup_shield"
  | "powerup_glide"
  | "enemy_patrol"
  | "enemy_chaser"
  | "enemy_shooter"
  | "boss"
  | "tree"
  | "rock"
  | "ruin_pillar";

export interface SkyRealmsObjDef {
  type: SkyRealmsObjType;
  x: number;
  y: number;
  z: number;
  w?: number;
  h?: number;
  d?: number;
  rotY?: number;
  color?: string;
  range?: number;
  axis?: "x" | "y" | "z";
  interval?: number;
  linkId?: string;
  bossKind?: "storm_golem" | "sky_titan";
  hp?: number;
}

export type SkyRealmsArchetype =
  | "parkour"
  | "exploration"
  | "maze"
  | "timed_race"
  | "puzzle"
  | "boss";

export interface SkyRealmsLevelDef {
  id: string;
  worldIndex: number; // 1..4
  levelIndex: number; // 1..8
  name: string;
  subtitle: string;
  archetype: SkyRealmsArchetype;
  parTimeSec: number;
  timeLimitSec?: number;
  targetGems?: number;
  isBoss: boolean;
  tutorialHint?: string;
  skyColor: string;
  fogColor: string;
  dayNightCycle: boolean;
  initialTimeOfDay: number; // 0..24
  objects: SkyRealmsObjDef[];
}

export interface SkyRealmsSlotSummary {
  id: string;
  worldIndex: number;
  levelIndex: number;
  name: string;
  archetype: SkyRealmsArchetype;
  isBoss: boolean;
  implemented: boolean;
}

export interface SkyRealmsUpgrades {
  extraHeart: boolean;
  swiftBoots: boolean;
  skyWings: boolean;
}

export interface SkyRealmsProgress {
  unlockedLevel: number; // 1..8
  gems: number;
  starsByLevel: Record<string, number>;
  bestTimeByLevel: Record<string, number>;
  ownedSkins: string[];
  equippedSkin: string;
  upgrades: SkyRealmsUpgrades;
  muted: boolean;
}

export interface SkyRealmsSkinDef {
  id: string;
  name: string;
  suitColor: string;
  trimColor: string;
  visorColor: string;
  cost: number;
}
