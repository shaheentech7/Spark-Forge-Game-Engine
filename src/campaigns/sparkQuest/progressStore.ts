import { SparkQuestProgress, SparkQuestSkinDef } from "./types";

const STORAGE_KEY = "sparkforge_spark_quest_progress_v1";

export const SPARK_QUEST_SKINS: SparkQuestSkinDef[] = [
  { id: "azure_knight", name: "Azure Squire", bodyColor: "#38bdf8", capeColor: "#f59e0b", visorColor: "#e0f2fe", cost: 0 },
  { id: "emerald_ranger", name: "Emerald Ranger", bodyColor: "#10b981", capeColor: "#065f46", visorColor: "#d1fae5", cost: 25 },
  { id: "solar_fox", name: "Solar Fox", bodyColor: "#fb923c", capeColor: "#be123c", visorColor: "#fef3c7", cost: 45 },
  { id: "crystal_mage", name: "Crystal Mage", bodyColor: "#a855f7", capeColor: "#4c1d95", visorColor: "#f3e8ff", cost: 70 },
];

export interface SparkQuestUpgradeDef {
  id: "extraHeart" | "dashUnlocked" | "longDash";
  name: string;
  description: string;
  cost: number;
}

export const SPARK_QUEST_UPGRADES: SparkQuestUpgradeDef[] = [
  {
    id: "extraHeart",
    name: "Vitality Charm (+1 Max Heart)",
    description: "Start every level with 4 hearts instead of 3.",
    cost: 30,
  },
  {
    id: "dashUnlocked",
    name: "Crystal Dash (Shift / X)",
    description: "Burst forward across wide gaps and dodge boss attacks.",
    cost: 40,
  },
  {
    id: "longDash",
    name: "Gale Dash Extension",
    description: "Doubles dash speed burst duration & grants brief invulnerability.",
    cost: 65,
  },
];

export function defaultSparkQuestProgress(): SparkQuestProgress {
  return {
    unlockedLevel: 1,
    coins: 0,
    starsByLevel: {},
    bestTimeByLevel: {},
    ownedSkins: ["azure_knight"],
    equippedSkin: "azure_knight",
    upgrades: {
      extraHeart: false,
      dashUnlocked: false,
      longDash: false,
    },
    muted: false,
  };
}

export function loadSparkQuestProgress(): SparkQuestProgress {
  if (typeof localStorage === "undefined") return defaultSparkQuestProgress();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultSparkQuestProgress();
    const parsed = JSON.parse(raw) as Partial<SparkQuestProgress>;
    const base = defaultSparkQuestProgress();
    return {
      unlockedLevel: Math.max(1, Math.min(10, Number(parsed.unlockedLevel ?? 1))),
      coins: Math.max(0, Math.floor(Number(parsed.coins ?? 0))),
      starsByLevel: parsed.starsByLevel && typeof parsed.starsByLevel === "object" ? parsed.starsByLevel : {},
      bestTimeByLevel: parsed.bestTimeByLevel && typeof parsed.bestTimeByLevel === "object" ? parsed.bestTimeByLevel : {},
      ownedSkins: Array.isArray(parsed.ownedSkins) && parsed.ownedSkins.length > 0 ? parsed.ownedSkins : base.ownedSkins,
      equippedSkin: typeof parsed.equippedSkin === "string" ? parsed.equippedSkin : base.equippedSkin,
      upgrades: {
        extraHeart: Boolean(parsed.upgrades?.extraHeart),
        dashUnlocked: Boolean(parsed.upgrades?.dashUnlocked),
        longDash: Boolean(parsed.upgrades?.longDash),
      },
      muted: Boolean(parsed.muted),
    };
  } catch {
    return defaultSparkQuestProgress();
  }
}

export function saveSparkQuestProgress(progress: SparkQuestProgress): SparkQuestProgress {
  if (typeof localStorage !== "undefined") {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  }
  return progress;
}

export function resetSparkQuestProgress(): SparkQuestProgress {
  const fresh = defaultSparkQuestProgress();
  return saveSparkQuestProgress(fresh);
}

export function recordLevelCompletion(
  prev: SparkQuestProgress,
  levelId: string,
  levelIndex: number,
  earnedStars: number,
  collectedCoins: number,
  elapsedSec: number,
): SparkQuestProgress {
  const nextStars = Math.max(prev.starsByLevel[levelId] ?? 0, Math.min(3, Math.max(1, earnedStars)));
  const prevBest = prev.bestTimeByLevel[levelId];
  const nextBest = prevBest === undefined ? elapsedSec : Math.min(prevBest, elapsedSec);
  const next: SparkQuestProgress = {
    ...prev,
    unlockedLevel: Math.max(prev.unlockedLevel, Math.min(10, levelIndex + 1)),
    coins: prev.coins + Math.max(0, collectedCoins),
    starsByLevel: { ...prev.starsByLevel, [levelId]: nextStars },
    bestTimeByLevel: { ...prev.bestTimeByLevel, [levelId]: Math.round(nextBest * 10) / 10 },
  };
  return saveSparkQuestProgress(next);
}

export function purchaseShopSkin(prev: SparkQuestProgress, skinId: string): { ok: boolean; progress: SparkQuestProgress; message: string } {
  const skin = SPARK_QUEST_SKINS.find((s) => s.id === skinId);
  if (!skin) return { ok: false, progress: prev, message: "Skin not found." };
  if (prev.ownedSkins.includes(skinId)) {
    const equipped = saveSparkQuestProgress({ ...prev, equippedSkin: skinId });
    return { ok: true, progress: equipped, message: `Equipped ${skin.name}` };
  }
  if (prev.coins < skin.cost) {
    return { ok: false, progress: prev, message: `Need ${skin.cost - prev.coins} more coins.` };
  }
  const updated = saveSparkQuestProgress({
    ...prev,
    coins: prev.coins - skin.cost,
    ownedSkins: [...prev.ownedSkins, skinId],
    equippedSkin: skinId,
  });
  return { ok: true, progress: updated, message: `Unlocked and equipped ${skin.name}!` };
}

export function purchaseShopUpgrade(
  prev: SparkQuestProgress,
  upgradeId: SparkQuestUpgradeDef["id"],
): { ok: boolean; progress: SparkQuestProgress; message: string } {
  const def = SPARK_QUEST_UPGRADES.find((u) => u.id === upgradeId);
  if (!def) return { ok: false, progress: prev, message: "Upgrade not found." };
  if (prev.upgrades[upgradeId]) return { ok: false, progress: prev, message: "Already owned!" };
  if (prev.coins < def.cost) {
    return { ok: false, progress: prev, message: `Need ${def.cost - prev.coins} more coins.` };
  }
  const updated = saveSparkQuestProgress({
    ...prev,
    coins: prev.coins - def.cost,
    upgrades: { ...prev.upgrades, [upgradeId]: true },
  });
  return { ok: true, progress: updated, message: `Unlocked ${def.name}!` };
}
