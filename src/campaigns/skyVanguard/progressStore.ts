import { getSkyVanguardJet } from "./jets";
import { SkyVanguardDifficulty, SkyVanguardProgress } from "./types";

const STORAGE_KEY = "sparkforge_sky_vanguard_progress_v1";

export interface SkyVanguardAchievementMeta {
  id: string;
  title: string;
  description: string;
}

export const SKY_VANGUARD_ACHIEVEMENTS: SkyVanguardAchievementMeta[] = [
  { id: "first_sortie", title: "Cleared for Takeoff", description: "Complete your first Sky Vanguard stage." },
  { id: "ace_pilot", title: "Wing Commander", description: "Destroy 150 enemy craft." },
  { id: "boss_breaker", title: "Fortress Breaker", description: "Defeat a multi-part Zone Boss." },
  { id: "fleet_collector", title: "Hangar Captain", description: "Unlock at least 3 fighter jets." },
  { id: "orbital_victor", title: "Steel Storm Victor", description: "Clear all 30 Sky Vanguard stages." },
];

export function defaultSkyVanguardProgress(): SkyVanguardProgress {
  return {
    unlockedStage: 1,
    starsByStage: {},
    highScoresByStage: {},
    dailyBestByDate: {},
    medals: 0,
    totalKills: 0,
    totalWins: 0,
    difficulty: "normal",
    equippedJetId: "vanguard_alpha",
    unlockedJetIds: ["vanguard_alpha"],
    jetUpgradeLevel: { vanguard_alpha: 0 },
    achievements: [],
    soundMuted: false,
  };
}

export function loadSkyVanguardProgress(): SkyVanguardProgress {
  if (typeof window === "undefined") return defaultSkyVanguardProgress();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultSkyVanguardProgress();
    const parsed = JSON.parse(raw) as Partial<SkyVanguardProgress>;
    const def = defaultSkyVanguardProgress();
    return {
      ...def,
      ...parsed,
      unlockedJetIds: parsed.unlockedJetIds?.length ? parsed.unlockedJetIds : def.unlockedJetIds,
      jetUpgradeLevel: { ...def.jetUpgradeLevel, ...(parsed.jetUpgradeLevel ?? {}) },
      achievements: Array.isArray(parsed.achievements) ? parsed.achievements : [],
    };
  } catch {
    return defaultSkyVanguardProgress();
  }
}

export function saveSkyVanguardProgress(progress: SkyVanguardProgress): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // ignore storage quota
  }
}

export function resetSkyVanguardProgress(): SkyVanguardProgress {
  const fresh = defaultSkyVanguardProgress();
  saveSkyVanguardProgress(fresh);
  return fresh;
}

export function setSkyVanguardSettings(
  progress: SkyVanguardProgress,
  patch: { difficulty?: SkyVanguardDifficulty; soundMuted?: boolean },
): SkyVanguardProgress {
  const next: SkyVanguardProgress = {
    ...progress,
    difficulty: patch.difficulty ?? progress.difficulty,
    soundMuted: patch.soundMuted ?? progress.soundMuted,
  };
  saveSkyVanguardProgress(next);
  return next;
}

export function recordSkyVanguardClear(
  progress: SkyVanguardProgress,
  stageId: string,
  globalIndex: number,
  stars: number,
  score: number,
  medalsEarned: number,
  kills: number,
  isBoss: boolean,
  dailyDate?: string,
): SkyVanguardProgress {
  const totalKills = progress.totalKills + kills;
  const totalWins = progress.totalWins + 1;
  const unlockedStage = dailyDate
    ? progress.unlockedStage
    : Math.min(30, Math.max(progress.unlockedStage, globalIndex + 1));

  const ach = new Set(progress.achievements);
  ach.add("first_sortie");
  if (totalKills >= 150) ach.add("ace_pilot");
  if (isBoss) ach.add("boss_breaker");
  if (progress.unlockedJetIds.length >= 3) ach.add("fleet_collector");
  if (!dailyDate && globalIndex >= 30) ach.add("orbital_victor");

  const next: SkyVanguardProgress = {
    ...progress,
    unlockedStage,
    starsByStage: dailyDate
      ? progress.starsByStage
      : {
          ...progress.starsByStage,
          [stageId]: Math.max(progress.starsByStage[stageId] ?? 0, stars),
        },
    highScoresByStage: dailyDate
      ? progress.highScoresByStage
      : {
          ...progress.highScoresByStage,
          [stageId]: Math.max(progress.highScoresByStage[stageId] ?? 0, score),
        },
    dailyBestByDate: dailyDate
      ? {
          ...progress.dailyBestByDate,
          [dailyDate]: Math.max(progress.dailyBestByDate[dailyDate] ?? 0, score),
        }
      : progress.dailyBestByDate,
    medals: progress.medals + medalsEarned,
    totalKills,
    totalWins,
    achievements: Array.from(ach),
  };
  saveSkyVanguardProgress(next);
  return next;
}

export function unlockOrEquipJet(
  progress: SkyVanguardProgress,
  jetId: string,
): { ok: boolean; reason?: string; progress: SkyVanguardProgress } {
  const jet = getSkyVanguardJet(jetId);
  if (progress.unlockedJetIds.includes(jet.id)) {
    const next = { ...progress, equippedJetId: jet.id };
    saveSkyVanguardProgress(next);
    return { ok: true, progress: next };
  }
  if (progress.medals < jet.unlockCost) {
    return { ok: false, reason: `Need ${jet.unlockCost} medals.`, progress };
  }
  const unlockedJetIds = [...progress.unlockedJetIds, jet.id];
  const ach = new Set(progress.achievements);
  if (unlockedJetIds.length >= 3) ach.add("fleet_collector");
  const next: SkyVanguardProgress = {
    ...progress,
    medals: progress.medals - jet.unlockCost,
    unlockedJetIds,
    equippedJetId: jet.id,
    jetUpgradeLevel: { ...progress.jetUpgradeLevel, [jet.id]: 0 },
    achievements: Array.from(ach),
  };
  saveSkyVanguardProgress(next);
  return { ok: true, progress: next };
}

export function upgradeJet(
  progress: SkyVanguardProgress,
  jetId: string,
): { ok: boolean; reason?: string; progress: SkyVanguardProgress } {
  if (!progress.unlockedJetIds.includes(jetId)) {
    return { ok: false, reason: "Unlock this jet first.", progress };
  }
  const current = progress.jetUpgradeLevel[jetId] ?? 0;
  if (current >= 3) {
    return { ok: false, reason: "Jet already at max MK-III.", progress };
  }
  const cost = 15 * (current + 1);
  if (progress.medals < cost) {
    return { ok: false, reason: `Need ${cost} medals.`, progress };
  }
  const next: SkyVanguardProgress = {
    ...progress,
    medals: progress.medals - cost,
    jetUpgradeLevel: {
      ...progress.jetUpgradeLevel,
      [jetId]: current + 1,
    },
  };
  saveSkyVanguardProgress(next);
  return { ok: true, progress: next };
}
