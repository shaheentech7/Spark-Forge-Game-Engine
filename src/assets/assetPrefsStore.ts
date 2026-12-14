const FAVORITES_KEY = "sparkforge_asset_favorites_v1";
const RECENTS_KEY = "sparkforge_asset_recents_v1";
export const MAX_RECENT_ASSETS = 24;

export function toggleFavoriteId(favorites: string[], id: string): string[] {
  if (!id) return favorites;
  if (favorites.includes(id)) {
    return favorites.filter((x) => x !== id);
  }
  return [id, ...favorites];
}

export function recordRecentId(recents: string[], id: string, limit = MAX_RECENT_ASSETS): string[] {
  if (!id) return recents;
  const deduped = [id, ...recents.filter((x) => x !== id)];
  return deduped.slice(0, Math.max(1, limit));
}

export function loadAssetFavorites(): string[] {
  if (typeof localStorage === "undefined") return [];
  try {
    const raw = localStorage.getItem(FAVORITES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

export function saveAssetFavorites(ids: string[]): string[] {
  if (typeof localStorage !== "undefined") {
    try {
      localStorage.setItem(FAVORITES_KEY, JSON.stringify(ids));
    } catch {
      // Ignore storage quota errors
    }
  }
  return ids;
}

export function loadAssetRecents(): string[] {
  if (typeof localStorage === "undefined") return [];
  try {
    const raw = localStorage.getItem(RECENTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

export function saveAssetRecents(ids: string[]): string[] {
  if (typeof localStorage !== "undefined") {
    try {
      localStorage.setItem(RECENTS_KEY, JSON.stringify(ids.slice(0, MAX_RECENT_ASSETS)));
    } catch {
      // Ignore storage quota errors
    }
  }
  return ids;
}
