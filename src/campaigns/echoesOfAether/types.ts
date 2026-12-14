import { MaterialSurfaceKind, MusicLoopId } from "../../types/game";

export type AetherWorldId = "highlands" | "forest" | "desert" | "frost" | "ember";

export type AetherDifficulty = "easy" | "normal" | "hard";

export type AetherEnemyKind =
  | "slime_scout"
  | "meadow_knight"
  | "gale_archer"
  | "forest_stalker"
  | "spore_bomber"
  | "dune_raider"
  | "temple_sentinel"
  | "frost_mage"
  | "ice_charger"
  | "ember_imp"
  | "magma_brute"
  | "miniboss_warden";

export type AetherBossKind =
  | "aether_wyvern"
  | "briar_colossus"
  | "sand_sphinx_mech"
  | "glacier_warden"
  | "ember_sovereign";

export type AetherObjType =
  | "player"
  | "platform"
  | "moving_platform"
  | "crumbling_tile"
  | "bounce_pad"
  | "ice_pad"
  | "conveyor_pad"
  | "lava"
  | "water"
  | "spikes"
  | "checkpoint"
  | "shrine"
  | "key"
  | "gate"
  | "switch"
  | "portal"
  | "coin"
  | "relic"
  | "heart"
  | "mana_orb"
  | "npc"
  | "enemy"
  | "boss"
  | "tree"
  | "rock"
  | "pillar"
  | "lantern";

export interface AetherObjDef {
  type: AetherObjType;
  x: number;
  y: number;
  z: number;
  w?: number;
  h?: number;
  d?: number;
  color?: string;
  surfaceKind?: MaterialSurfaceKind;
  range?: number;
  axis?: "x" | "y" | "z";
  speed?: number;
  linkId?: string;
  enemyKind?: AetherEnemyKind;
  bossKind?: AetherBossKind;
  npcName?: string;
  npcLines?: string[];
  questRewardCoins?: number;
}

export interface AetherWorldMeta {
  index: number; // 1..5
  id: AetherWorldId;
  name: string;
  subtitle: string;
  themeColor: string;
  skyColor: string;
  fogColor: string;
  topColor: string;
  rockColor: string;
  surfaceKind: MaterialSurfaceKind;
  musicTrack: MusicLoopId;
  bossName: string;
  bossKind: AetherBossKind;
}

export interface AetherLevelDef {
  id: string;
  worldIndex: number; // 1..5
  worldId: AetherWorldId;
  levelIndex: number; // 1..6 (inside world)
  globalIndex: number; // 1..30
  name: string;
  subtitle: string;
  isBoss: boolean;
  isMiniBoss?: boolean;
  parTimeSec: number;
  skyColor: string;
  fogColor: string;
  initialTimeOfDay: number;
  dayNightCycle: boolean;
  weather: "clear" | "leaves" | "sand" | "snow" | "embers";
  tutorialHint?: string;
  objects: AetherObjDef[];
}

export type AetherSkillBranch = "blade" | "mobility" | "aether";

export interface AetherSkillDef {
  id: string;
  branch: AetherSkillBranch;
  tier: 1 | 2 | 3;
  name: string;
  description: string;
  costPoints: number;
}

export interface AetherShopItemDef {
  id: string;
  kind: "skin" | "gear";
  name: string;
  description: string;
  costCoins: number;
  primaryColor?: string;
  accentColor?: string;
}

export interface AetherSaveSlot {
  slotId: "slot_1" | "slot_2" | "slot_3";
  label: string;
  updatedAt: number;
  difficulty: AetherDifficulty;
  unlockedGlobalLevel: number; // 1..30
  xp: number;
  heroLevel: number;
  skillPoints: number;
  unlockedSkills: string[];
  coins: number;
  totalRelics: number;
  starsByLevel: Record<string, number>;
  relicsByLevel: Record<string, number>;
  bestTimeByLevel: Record<string, number>;
  ownedItems: string[];
  equippedSkin: string;
  achievements: string[];
}

export interface AetherSaveContainer {
  activeSlotId: "slot_1" | "slot_2" | "slot_3";
  muted: boolean;
  slots: Record<"slot_1" | "slot_2" | "slot_3", AetherSaveSlot>;
}
