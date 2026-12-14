import { NeonDepthsDifficulty, NeonDepthsMapDef, NeonDepthsProgress } from "./types";

const STORAGE_KEY = "sparkforge_neon_depths_progress_v1";

export interface NeonDepthsAchievementMeta {
  id: string;
  title: string;
  description: string;
}

export const NEON_DEPTHS_ACHIEVEMENTS: NeonDepthsAchievementMeta[] = [
  { id: "bunker_breach", title: "Sector Cleared", description: "Exit your first Neon Depths bunker map." },
  { id: "keymaster", title: "Secret Operative", description: "Discover 3 hidden bunker caches." },
  { id: "cyber_slayer", title: "Cyber Hunter", description: "Defeat 60 hostile units across the depths." },
  { id: "map_architect", title: "Level Architect", description: "Save a custom bunker map in the Map Editor." },
  { id: "overmind_down", title: "Orbital Liberator", description: "Clear all 24 Neon Depths maps." },
];

export function defaultNeonDepthsProgress(): NeonDepthsProgress {
  return {
    unlockedMap: 1,
    statsByMap: {},
    totalKills: 0,
    totalSecrets: 0,
    difficulty: "normal",
    customMaps: [],
    achievements: [],
    soundMuted: false,
  };
}

export function loadNeonDepthsProgress(): NeonDepthsProgress {
  if (typeof window === "undefined") return defaultNeonDepthsProgress();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultNeonDepthsProgress();
    const parsed = JSON.parse(raw) as Partial<NeonDepthsProgress>;
    const def = defaultNeonDepthsProgress();
    return {
      ...def,
      ...parsed,
      customMaps: Array.isArray(parsed.customMaps) ? parsed.customMaps : [],
      achievements: Array.isArray(parsed.achievements) ? parsed.achievements : [],
    };
  } catch {
    return defaultNeonDepthsProgress();
  }
}

export function saveNeonDepthsProgress(progress: NeonDepthsProgress): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // ignore storage quota
  }
}

export function resetNeonDepthsProgress(): NeonDepthsProgress {
  const fresh = defaultNeonDepthsProgress();
  saveNeonDepthsProgress(fresh);
  return fresh;
}

export function setNeonDepthsSettings(
  progress: NeonDepthsProgress,
  patch: { difficulty?: NeonDepthsDifficulty; soundMuted?: boolean },
): NeonDepthsProgress {
  const next: NeonDepthsProgress = {
    ...progress,
    difficulty: patch.difficulty ?? progress.difficulty,
    soundMuted: patch.soundMuted ?? progress.soundMuted,
  };
  saveNeonDepthsProgress(next);
  return next;
}

export function recordNeonDepthsClear(
  progress: NeonDepthsProgress,
  mapId: string,
  globalIndex: number,
  kills: number,
  totalEnemies: number,
  secrets: number,
  totalSecretsInMap: number,
  elapsedSec: number,
): NeonDepthsProgress {
  const killsPct = totalEnemies > 0 ? Math.round((kills / totalEnemies) * 100) : 100;
  const secretsPct =
    totalSecretsInMap > 0 ? Math.round((secrets / totalSecretsInMap) * 100) : 100;
  const prev = progress.statsByMap[mapId];
  const totalKills = progress.totalKills + kills;
  const totalSecrets = progress.totalSecrets + secrets;
  const unlockedMap = Math.min(24, Math.max(progress.unlockedMap, globalIndex + 1));

  const ach = new Set(progress.achievements);
  ach.add("bunker_breach");
  if (totalSecrets >= 3) ach.add("keymaster");
  if (totalKills >= 60) ach.add("cyber_slayer");
  if (globalIndex >= 24) ach.add("overmind_down");

  const next: NeonDepthsProgress = {
    ...progress,
    unlockedMap,
    statsByMap: {
      ...progress.statsByMap,
      [mapId]: {
        killsPct: Math.max(prev?.killsPct ?? 0, killsPct),
        secretsPct: Math.max(prev?.secretsPct ?? 0, secretsPct),
        bestTimeSec: prev ? Math.min(prev.bestTimeSec, elapsedSec) : elapsedSec,
      },
    },
    totalKills,
    totalSecrets,
    achievements: Array.from(ach),
  };
  saveNeonDepthsProgress(next);
  return next;
}

export function saveCustomNeonDepthsMap(
  progress: NeonDepthsProgress,
  map: NeonDepthsMapDef,
): NeonDepthsProgress {
  const existingIdx = progress.customMaps.findIndex((m) => m.id === map.id);
  const customMaps = [...progress.customMaps];
  if (existingIdx >= 0) customMaps[existingIdx] = map;
  else customMaps.unshift(map);
  const ach = new Set(progress.achievements);
  ach.add("map_architect");
  const next: NeonDepthsProgress = {
    ...progress,
    customMaps: customMaps.slice(0, 10),
    achievements: Array.from(ach),
  };
  saveNeonDepthsProgress(next);
  return next;
}
