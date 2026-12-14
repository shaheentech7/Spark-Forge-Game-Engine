export interface SparkQuestWorldMeta {
  worldIndex: number; // 1..5
  id: string;
  name: string;
  subtitle: string;
  themeColor: string;
  skyTop: string;
  skyBottom: string;
  groundColor: string;
  stoneColor: string;
  levelsTotal: number;
  implemented: boolean;
}

export type CompactObj2DType =
  | "player"
  | "coin"
  | "star"
  | "heart"
  | "key"
  | "door"
  | "switch"
  | "powerup_speed"
  | "powerup_shield"
  | "powerup_magnet"
  | "powerup_jump"
  | "slime"
  | "bat"
  | "chaser"
  | "turret"
  | "boss"
  | "spring"
  | "moving_platform"
  | "falling_rock"
  | "checkpoint"
  | "goal";

export interface CompactObj2D {
  type: CompactObj2DType;
  col: number;
  row: number;
  rangeCols?: number;
  axis?: "x" | "y";
  interval?: number;
  linkId?: string;
  bossKind?: "moss_guardian" | "crystal_slime_king";
  hp?: number;
}

export interface SparkQuestLevelDef {
  id: string;
  worldIndex: number; // 1..5
  levelIndex: number; // 1..10
  name: string;
  subtitle: string;
  parTimeSec: number;
  isBoss: boolean;
  tutorialHint?: string;
  tileSize: number;
  /**
   * Legend per character in each string row:
   * '.' = air
   * '#' = grass-topped dirt solid
   * '=' = stone/brick solid
   * '^' = spikes hazard
   * 'B' = breakable block
   */
  tileRows: string[];
  objects: CompactObj2D[];
}

export interface SparkQuestSlotSummary {
  id: string;
  worldIndex: number;
  levelIndex: number;
  name: string;
  isBoss: boolean;
  implemented: boolean;
}

export interface SparkQuestUpgrades {
  extraHeart: boolean;
  dashUnlocked: boolean;
  longDash: boolean;
}

export interface SparkQuestProgress {
  unlockedLevel: number; // 1..10 within World 1
  coins: number;
  starsByLevel: Record<string, number>;
  bestTimeByLevel: Record<string, number>;
  ownedSkins: string[];
  equippedSkin: string;
  upgrades: SparkQuestUpgrades;
  muted: boolean;
}

export interface SparkQuestSkinDef {
  id: string;
  name: string;
  bodyColor: string;
  capeColor: string;
  visorColor: string;
  cost: number;
}
