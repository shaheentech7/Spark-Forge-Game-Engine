import { SkyRealmsProgress, SkyRealmsSkinDef, SkyRealmsUpgrades } from "./types";

const STORAGE_KEY = "sparkforge_sky_realms_progress_v1";

export const SKY_REALMS_SKINS: SkyRealmsSkinDef[] = [
  { id: "sky_pilot", name: "Sky Explorer", suitColor: "#38bdf8", trimColor: "#f59e0b", visorColor: "#e0f2fe", cost: 0 },
  { id: "emerald_glide", name: "Meadow Strider", suitColor: "#10b981", trimColor: "#fde047", visorColor: "#ecfdf5", cost: 18 },
  { id: "sun_valkyrie", name: "Sunburst Ranger", suitColor: "#fb923c", trimColor: "#fef08a", visorColor: "#fff7ed", cost: 30 },
  { id: "nebula_ace", name: "Celestial Knight", suitColor: "#8b5cf6", trimColor: "#38bdf8", visorColor: "#f5f3ff", cost: 48 },
];

export interface SkyRealmsUpgradeDef {
  id: keyof SkyRealmsUpgrades;
  name: string;
  description: string;
  cost: number;
}

export const SKY_REALMS_UPGRADES: SkyRealmsUpgradeDef[] = [
  {
    id: "extraHeart",
    name: "Aether Heart (+1 HP)",
    description: "Start every floating island with 4 Hearts instead of 3.",
    cost: 20,
  },
  {
    id: "swiftBoots",
    name: "Zephyr Boots",
    description: "Boosts base walk and sprint speed by 18% across wide gaps.",
    cost: 28,
  },
  {
    id: "skyWings",
    name: "Tempest Glider Wings",
    description: "Cuts glide descent speed in half for effortless long crossings.",
    cost: 40,
  },
];

export function defaultSkyRealmsProgress(): SkyRealmsProgress {
  return {
    unlockedLevel: 1,
    gems: 0,
    starsByLevel: {},
    bestTimeByLevel: {},
    ownedSkins: ["sky_pilot"],
    equippedSkin: "sky_pilot",
    upgrades: {
      extraHeart: false,
      swiftBoots: false,
      skyWings: false,
    },
    muted: false,
  };
}

export function loadSkyRealmsProgress(): SkyRealmsProgress {
  if (typeof localStorage === "undefined") return defaultSkyRealmsProgress();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultSkyRealmsProgress();
    const parsed = JSON.parse(raw) as Partial<SkyRealmsProgress>;
    const base = defaultSkyRealmsProgress();
    return {
      unlockedLevel: Math.max(1, Math.min(8, Number(parsed.unlockedLevel ?? 1))),
      gems: Math.max(0, Math.floor(Number(parsed.gems ?? 0))),
      starsByLevel: parsed.starsByLevel && typeof parsed.starsByLevel === "object" ? parsed.starsByLevel : {},
      bestTimeByLevel: parsed.bestTimeByLevel && typeof parsed.bestTimeByLevel === "object" ? parsed.bestTimeByLevel : {},
      ownedSkins: Array.isArray(parsed.ownedSkins) && parsed.ownedSkins.length > 0 ? parsed.ownedSkins : base.ownedSkins,
      equippedSkin: typeof parsed.equippedSkin === "string" ? parsed.equippedSkin : base.equippedSkin,
      upgrades: {
        extraHeart: Boolean(parsed.upgrades?.extraHeart),
        swiftBoots: Boolean(parsed.upgrades?.swiftBoots),
        skyWings: Boolean(parsed.upgrades?.skyWings),
      },
      muted: Boolean(parsed.muted),
    };
  } catch {
    return defaultSkyRealmsProgress();
  }
}

export function saveSkyRealmsProgress(progress: SkyRealmsProgress): SkyRealmsProgress {
  if (typeof localStorage !== "undefined") {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  }
  return progress;
}

export function resetSkyRealmsProgress(): SkyRealmsProgress {
  return saveSkyRealmsProgress(defaultSkyRealmsProgress());
}

export function recordSkyRealmsCompletion(
  prev: SkyRealmsProgress,
  levelId: string,
  levelIndex: number,
  earnedStars: number,
  gemsCollected: number,
  elapsedSec: number,
): SkyRealmsProgress {
  const nextStars = Math.max(prev.starsByLevel[levelId] ?? 0, Math.min(3, Math.max(1, earnedStars)));
  const prevBest = prev.bestTimeByLevel[levelId];
  const nextBest = prevBest === undefined ? elapsedSec : Math.min(prevBest, elapsedSec);
  return saveSkyRealmsProgress({
    ...prev,
    unlockedLevel: Math.max(prev.unlockedLevel, Math.min(8, levelIndex + 1)),
    gems: prev.gems + Math.max(0, gemsCollected),
    starsByLevel: { ...prev.starsByLevel, [levelId]: nextStars },
    bestTimeByLevel: { ...prev.bestTimeByLevel, [levelId]: Math.round(nextBest * 10) / 10 },
  });
}

export function purchaseSkyRealmsSkin(
  prev: SkyRealmsProgress,
  skinId: string,
): { ok: boolean; progress: SkyRealmsProgress; message: string } {
  const skin = SKY_REALMS_SKINS.find((s) => s.id === skinId);
  if (!skin) return { ok: false, progress: prev, message: "Skin not found." };
  if (prev.ownedSkins.includes(skinId)) {
    return {
      ok: true,
      progress: saveSkyRealmsProgress({ ...prev, equippedSkin: skinId }),
      message: `Equipped ${skin.name}`,
    };
  }
  if (prev.gems < skin.cost) {
    return { ok: false, progress: prev, message: `Need ${skin.cost - prev.gems} more gems.` };
  }
  return {
    ok: true,
    progress: saveSkyRealmsProgress({
      ...prev,
      gems: prev.gems - skin.cost,
      ownedSkins: [...prev.ownedSkins, skinId],
      equippedSkin: skinId,
    }),
    message: `Unlocked ${skin.name}!`,
  };
}

export function purchaseSkyRealmsUpgrade(
  prev: SkyRealmsProgress,
  upgradeId: keyof SkyRealmsUpgrades,
): { ok: boolean; progress: SkyRealmsProgress; message: string } {
  const def = SKY_REALMS_UPGRADES.find((u) => u.id === upgradeId);
  if (!def) return { ok: false, progress: prev, message: "Upgrade not found." };
  if (prev.upgrades[upgradeId]) return { ok: false, progress: prev, message: "Already owned!" };
  if (prev.gems < def.cost) {
    return { ok: false, progress: prev, message: `Need ${def.cost - prev.gems} more gems.` };
  }
  return {
    ok: true,
    progress: saveSkyRealmsProgress({
      ...prev,
      gems: prev.gems - def.cost,
      upgrades: { ...prev.upgrades, [upgradeId]: true },
    }),
    message: `Unlocked ${def.name}!`,
  };
}
