import { IronDawnDifficulty, IronDawnProgress, IronDawnUpgrades } from "./types";

const STORAGE_KEY = "sparkforge_iron_dawn_progress_v1";

export interface IronDawnShopSkin {
  id: string;
  name: string;
  color: string;
  accent: string;
  cost: number;
}

export const IRON_DAWN_HERO_SKINS: IronDawnShopSkin[] = [
  { id: "ember_commando", name: "Ember Commando", color: "#3b82f6", accent: "#f97316", cost: 0 },
  { id: "jungle_viper", name: "Jungle Viper", color: "#15803d", accent: "#facc15", cost: 15 },
  { id: "crimson_spec", name: "Crimson Spec-Ops", color: "#dc2626", accent: "#e2e8f0", cost: 25 },
  { id: "cyber_ghost", name: "Cyber Ghost", color: "#06b6d4", accent: "#a855f7", cost: 40 },
];

export const IRON_DAWN_WEAPON_SKINS: IronDawnShopSkin[] = [
  { id: "gunmetal", name: "Standard Gunmetal", color: "#94a3b8", accent: "#fb923c", cost: 0 },
  { id: "gold_plated", name: "Gold Alloy", color: "#facc15", accent: "#fef08a", cost: 20 },
  { id: "neon_plasma", name: "Neon Plasma", color: "#22d3ee", accent: "#c084fc", cost: 35 },
];

export interface IronDawnUpgradeMeta {
  key: keyof IronDawnUpgrades;
  label: string;
  description: string;
  maxLevel: number;
  baseCost: number;
}

export const IRON_DAWN_UPGRADE_ITEMS: IronDawnUpgradeMeta[] = [
  {
    key: "maxHealthBonus",
    label: "Kevlar Vitals",
    description: "+25 Max Health per rank",
    maxLevel: 3,
    baseCost: 12,
  },
  {
    key: "damageLevel",
    label: "Hollow-Core Rounds",
    description: "+15% weapon damage per rank",
    maxLevel: 3,
    baseCost: 15,
  },
  {
    key: "reloadLevel",
    label: "Quick-Mag Loader",
    description: "+15% fire rate per rank",
    maxLevel: 3,
    baseCost: 14,
  },
  {
    key: "armorStart",
    label: "Reactive Armor",
    description: "+25 starting armor per rank",
    maxLevel: 2,
    baseCost: 16,
  },
];

export interface IronDawnAchievementMeta {
  id: string;
  title: string;
  description: string;
}

export const IRON_DAWN_ACHIEVEMENTS: IronDawnAchievementMeta[] = [
  { id: "first_blood", title: "Boot Camp Clear", description: "Clear your first Iron Dawn stage." },
  { id: "boss_slayer", title: "Heavy Metal Down", description: "Defeat any mission boss." },
  { id: "hostage_hero", title: "No One Left Behind", description: "Rescue 5 hostages across missions." },
  { id: "secret_hunter", title: "Intel Gatherer", description: "Uncover 3 hidden secret caches." },
  { id: "campaign_hero", title: "Operation Ember Complete", description: "Clear all 24 Iron Dawn stages." },
];

export function defaultIronDawnProgress(): IronDawnProgress {
  return {
    unlockedStage: 1,
    starsByStage: {},
    highScoresByStage: {},
    medals: 0,
    totalKills: 0,
    totalHostages: 0,
    totalSecrets: 0,
    totalWins: 0,
    difficulty: "normal",
    coopEnabled: false,
    equippedHeroSkin: "ember_commando",
    unlockedHeroSkins: ["ember_commando"],
    equippedWeaponSkin: "gunmetal",
    unlockedWeaponSkins: ["gunmetal"],
    upgrades: {
      maxHealthBonus: 0,
      damageLevel: 0,
      reloadLevel: 0,
      armorStart: 0,
    },
    achievements: [],
    soundMuted: false,
  };
}

export function loadIronDawnProgress(): IronDawnProgress {
  if (typeof window === "undefined") return defaultIronDawnProgress();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultIronDawnProgress();
    const parsed = JSON.parse(raw) as Partial<IronDawnProgress>;
    const def = defaultIronDawnProgress();
    return {
      ...def,
      ...parsed,
      upgrades: { ...def.upgrades, ...(parsed.upgrades ?? {}) },
      unlockedHeroSkins: parsed.unlockedHeroSkins?.length
        ? parsed.unlockedHeroSkins
        : def.unlockedHeroSkins,
      unlockedWeaponSkins: parsed.unlockedWeaponSkins?.length
        ? parsed.unlockedWeaponSkins
        : def.unlockedWeaponSkins,
      achievements: Array.isArray(parsed.achievements) ? parsed.achievements : [],
    };
  } catch {
    return defaultIronDawnProgress();
  }
}

export function saveIronDawnProgress(progress: IronDawnProgress): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // ignore storage quota
  }
}

export function resetIronDawnProgress(): IronDawnProgress {
  const fresh = defaultIronDawnProgress();
  saveIronDawnProgress(fresh);
  return fresh;
}

export function setIronDawnSettings(
  progress: IronDawnProgress,
  patch: { difficulty?: IronDawnDifficulty; coopEnabled?: boolean; soundMuted?: boolean },
): IronDawnProgress {
  const next: IronDawnProgress = {
    ...progress,
    difficulty: patch.difficulty ?? progress.difficulty,
    coopEnabled: patch.coopEnabled ?? progress.coopEnabled,
    soundMuted: patch.soundMuted ?? progress.soundMuted,
  };
  saveIronDawnProgress(next);
  return next;
}

export function recordIronDawnStageClear(
  progress: IronDawnProgress,
  stageId: string,
  globalIndex: number,
  stars: number,
  score: number,
  medalsEarned: number,
  kills: number,
  hostages: number,
  secrets: number,
  isBoss: boolean,
): IronDawnProgress {
  const prevStars = progress.starsByStage[stageId] ?? 0;
  const prevHigh = progress.highScoresByStage[stageId] ?? 0;
  const totalKills = progress.totalKills + kills;
  const totalHostages = progress.totalHostages + hostages;
  const totalSecrets = progress.totalSecrets + secrets;
  const totalWins = progress.totalWins + 1;
  const unlockedStage = Math.min(24, Math.max(progress.unlockedStage, globalIndex + 1));

  const ach = new Set(progress.achievements);
  ach.add("first_blood");
  if (isBoss) ach.add("boss_slayer");
  if (totalHostages >= 5) ach.add("hostage_hero");
  if (totalSecrets >= 3) ach.add("secret_hunter");
  if (globalIndex >= 24) ach.add("campaign_hero");

  const next: IronDawnProgress = {
    ...progress,
    unlockedStage,
    starsByStage: {
      ...progress.starsByStage,
      [stageId]: Math.max(prevStars, stars),
    },
    highScoresByStage: {
      ...progress.highScoresByStage,
      [stageId]: Math.max(prevHigh, score),
    },
    medals: progress.medals + medalsEarned,
    totalKills,
    totalHostages,
    totalSecrets,
    totalWins,
    achievements: Array.from(ach),
  };
  saveIronDawnProgress(next);
  return next;
}

export function purchaseIronDawnUpgrade(
  progress: IronDawnProgress,
  key: keyof IronDawnUpgrades,
): { ok: boolean; reason?: string; progress: IronDawnProgress } {
  const meta = IRON_DAWN_UPGRADE_ITEMS.find((u) => u.key === key);
  if (!meta) return { ok: false, reason: "Unknown upgrade.", progress };
  const current = progress.upgrades[key];
  if (current >= meta.maxLevel) {
    return { ok: false, reason: "Max level reached.", progress };
  }
  const cost = meta.baseCost * (current + 1);
  if (progress.medals < cost) {
    return { ok: false, reason: `Need ${cost} medals.`, progress };
  }
  const next: IronDawnProgress = {
    ...progress,
    medals: progress.medals - cost,
    upgrades: {
      ...progress.upgrades,
      [key]: current + 1,
    },
  };
  saveIronDawnProgress(next);
  return { ok: true, progress: next };
}

export function purchaseIronDawnSkin(
  progress: IronDawnProgress,
  type: "hero" | "weapon",
  skinId: string,
): { ok: boolean; reason?: string; progress: IronDawnProgress } {
  const list = type === "hero" ? IRON_DAWN_HERO_SKINS : IRON_DAWN_WEAPON_SKINS;
  const skin = list.find((s) => s.id === skinId);
  if (!skin) return { ok: false, reason: "Skin not found.", progress };

  const unlockedList =
    type === "hero" ? progress.unlockedHeroSkins : progress.unlockedWeaponSkins;
  if (unlockedList.includes(skinId)) {
    const equipped: IronDawnProgress = {
      ...progress,
      equippedHeroSkin: type === "hero" ? skinId : progress.equippedHeroSkin,
      equippedWeaponSkin: type === "weapon" ? skinId : progress.equippedWeaponSkin,
    };
    saveIronDawnProgress(equipped);
    return { ok: true, progress: equipped };
  }

  if (progress.medals < skin.cost) {
    return { ok: false, reason: `Need ${skin.cost} medals.`, progress };
  }
  const next: IronDawnProgress = {
    ...progress,
    medals: progress.medals - skin.cost,
    unlockedHeroSkins:
      type === "hero" ? [...progress.unlockedHeroSkins, skinId] : progress.unlockedHeroSkins,
    unlockedWeaponSkins:
      type === "weapon" ? [...progress.unlockedWeaponSkins, skinId] : progress.unlockedWeaponSkins,
    equippedHeroSkin: type === "hero" ? skinId : progress.equippedHeroSkin,
    equippedWeaponSkin: type === "weapon" ? skinId : progress.equippedWeaponSkin,
  };
  saveIronDawnProgress(next);
  return { ok: true, progress: next };
}
