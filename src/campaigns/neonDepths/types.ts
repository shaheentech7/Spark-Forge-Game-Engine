export type NeonDepthsDifficulty = "easy" | "normal" | "hard";

export type NeonDepthsWeaponId =
  | "pistol"
  | "shotgun"
  | "machine_gun"
  | "plasma_rifle"
  | "rocket_launcher"
  | "nova_cannon";

export type NeonDepthsKeyColor = "red" | "blue" | "gold";

export type NeonDepthsEnemyKind =
  | "trooper"
  | "enforcer"
  | "cyber_hound"
  | "sentry_drone"
  | "turret"
  | "sewer_slime"
  | "tox_spitter"
  | "hive_stalker"
  | "spore_wasp"
  | "void_knight"
  | "shield_mech"
  | "heavy_borg"
  | "boss_warden"
  | "boss_hydra"
  | "boss_brood"
  | "boss_overmind";

export type NeonDepthsTileCode =
  | "#" // Solid wall
  | "." // Walkable floor
  | "S" // Player spawn
  | "E" // Exit elevator/goal
  | "R" // Red keycard locked door
  | "B" // Blue keycard locked door
  | "G" // Gold keycard locked door
  | "D" // Secret push-wall / secret room tile
  | "L" // Elevator platform / lift
  | "T" // Toxic hazard floor
  | "Z" // Laser gate / hazard
  | "C" // Crusher ceiling hazard
  | "P" // Teleporter pad
  | "K" // Barrel (explosive);

export type NeonDepthsEntityKind =
  | "enemy"
  | "key_red"
  | "key_blue"
  | "key_gold"
  | "medkit"
  | "armor"
  | "ammo"
  | "power_speed"
  | "power_damage"
  | "power_invuln"
  | "barrel"
  | "switch"
  | "secret_cache";

export interface NeonDepthsEntitySpawn {
  id: string;
  kind: NeonDepthsEntityKind;
  enemyKind?: NeonDepthsEnemyKind;
  col: number;
  row: number;
  linkId?: string;
}

export interface NeonDepthsEpisodeMeta {
  episodeIndex: number; // 1..4
  id: string;
  name: string;
  subtitle: string;
  wallColor: string;
  floorColor: string;
  ceilingColor: string;
  accentColor: string;
  fogColor: string;
  bossKind: NeonDepthsEnemyKind;
  bossName: string;
  musicTrack: string;
}

export interface NeonDepthsMapDef {
  id: string;
  episodeIndex: number;
  mapInEpisode: number; // 1..6
  globalIndex: number; // 1..24
  name: string;
  isBoss: boolean;
  cellSize: number; // 4m grid cells
  grid: string[];
  entities: NeonDepthsEntitySpawn[];
  parTimeSec: number;
  hint?: string;
}

export interface NeonDepthsMapStats {
  killsPct: number;
  secretsPct: number;
  bestTimeSec: number;
}

export interface NeonDepthsProgress {
  unlockedMap: number; // 1..24
  statsByMap: Record<string, NeonDepthsMapStats>;
  totalKills: number;
  totalSecrets: number;
  difficulty: NeonDepthsDifficulty;
  customMaps: NeonDepthsMapDef[];
  achievements: string[];
  soundMuted: boolean;
}
