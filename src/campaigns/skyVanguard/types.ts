export type SkyVanguardDifficulty = "easy" | "normal" | "hard";

export type SkyVanguardWeaponType = "spread" | "laser" | "homing" | "drones";

export type SkyVanguardStageKind =
  | "standard"
  | "asteroid_gauntlet"
  | "escort_mission"
  | "speed_run"
  | "boss";

export type SkyVanguardEnemyKind =
  | "scout"
  | "kamikaze"
  | "bomber"
  | "gunboat"
  | "ground_tank"
  | "turret_nest"
  | "asteroid"
  | "boss";

export type SkyVanguardPickupKind =
  | "medal"
  | "weapon_upgrade"
  | "shield"
  | "bomb"
  | "extra_life"
  | "repair";

export interface SkyVanguardJetSpec {
  id: string;
  name: string;
  callsign: string;
  unlockCost: number;
  baseSpeed: number; // px/s
  baseArmor: number; // max hits/hp
  baseFirepower: number; // damage multiplier
  defaultWeapon: SkyVanguardWeaponType;
  specialName: string;
  specialKind: "overdrive" | "aegis_pulse" | "plasma_lance" | "wingman_swarm";
  bodyColor: string;
  trimColor: string;
}

export interface SkyVanguardWaveEvent {
  triggerTime: number;
  enemyKind: SkyVanguardEnemyKind;
  count: number;
  pattern: "line" | "vee" | "sine" | "flank" | "center_boss";
  bulletPattern: "aimed" | "spiral" | "wall" | "burst";
}

export interface SkyVanguardZoneMeta {
  zoneIndex: number; // 1..5
  id: string;
  name: string;
  skyTop: string;
  skyBottom: string;
  groundStripe: string;
  accentColor: string;
  bossName: string;
  musicTrack: string;
}

export interface SkyVanguardStageDef {
  id: string;
  zoneIndex: number;
  stageInZone: number; // 1..6
  globalIndex: number; // 1..30 (or 999 for Daily Challenge)
  name: string;
  kind: SkyVanguardStageKind;
  durationSec: number;
  scrollSpeed: number;
  bossName?: string;
  waves: SkyVanguardWaveEvent[];
  isDailyChallenge?: boolean;
  dailyDate?: string;
}

export interface SkyVanguardProgress {
  unlockedStage: number; // 1..30
  starsByStage: Record<string, number>;
  highScoresByStage: Record<string, number>;
  dailyBestByDate: Record<string, number>;
  medals: number;
  totalKills: number;
  totalWins: number;
  difficulty: SkyVanguardDifficulty;
  equippedJetId: string;
  unlockedJetIds: string[];
  jetUpgradeLevel: Record<string, number>; // 0..3 per jet
  achievements: string[];
  soundMuted: boolean;
}
