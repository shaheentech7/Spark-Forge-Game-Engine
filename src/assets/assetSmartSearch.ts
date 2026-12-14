import { AssetGenre, AssetTheme, AssetUsedFor, SceneObject } from "../types/game";
import { AssetCategoryId, ExpandedAssetItem } from "./assetCatalog";

export type AssetSortMode = "popular" | "newest" | "az";

export interface SmartSearchOptions {
  category: "all" | "favorites" | "recent" | "action_pack" | AssetCategoryId;
  subCategory?: string | null;
  query: string;
  dimensionFilter?: "all" | "2d" | "3d";
  themeFilter?: "all" | AssetTheme;
  genreFilter?: "all" | AssetGenre;
  usedForFilter?: "all" | AssetUsedFor;
  collectionId?: string | null;
  sortBy?: AssetSortMode;
  favoriteIds: string[];
  recentIds: string[];
}

export interface AssetCollectionKit {
  id: string;
  title: string;
  subtitle: string;
  accent: string;
  assetIds: string[];
}

export const ASSET_COLLECTIONS: AssetCollectionKit[] = [
  {
    id: "col_forest_plat",
    title: "Forest Platformer Starter",
    subtitle: "Hero, mossy platforms, coins, flag, oak & forest music",
    accent: "#22c55e",
    assetIds: [
      "hero_ranger",
      "ex_nat_oak",
      "ex_arch_leaf_canopy",
      "coin",
      "slime",
      "ex_col_checkpoint_rune",
      "ex_mus_aether_forest",
      "bg_forest",
    ],
  },
  {
    id: "col_dungeon_boss",
    title: "Dungeon & Boss Pack",
    subtitle: "Stone walls, torches, skeletons, spikes & Ember Boss",
    accent: "#ef4444",
    assetIds: [
      "hero_knight",
      "ex_arch_castle_wall",
      "ex_prop_torch_wall",
      "ex_cre_skeleton",
      "ex_haz_floor_spikes",
      "ex_boss_core",
      "ex_col_skeleton_key",
      "ex_mus_dungeon_stealth",
    ],
  },
  {
    id: "col_scifi_base",
    title: "Sci-Fi Starbase Kit",
    subtitle: "Alloy decks, neon walkways, drones, laser barriers & space sky",
    accent: "#22d3ee",
    assetIds: [
      "hero_astronaut",
      "ex_arch_scifi_floor",
      "ex_arch_neon_trim",
      "ex_arch_forcefield",
      "enemy_mech_drone",
      "ex_prop_holo_table",
      "ex_veh_starfighter",
      "bg_space",
    ],
  },
  {
    id: "col_village_rpg",
    title: "Cozy Medieval Village",
    subtitle: "Inn, blacksmith, merchant NPCs, well, lanterns & tavern lute",
    accent: "#f59e0b",
    assetIds: [
      "ex_hero_aether",
      "ex_arch_inn_cottage",
      "ex_npc_blacksmith",
      "npc_merchant",
      "ex_prop_well",
      "ex_prop_lantern_post",
      "ex_prop_campfire",
      "ex_mus_ambient_tavern",
    ],
  },
  {
    id: "col_action_squad",
    title: "Retro Action Squad",
    subtitle: "Commando heroes, turrets, vehicles, explosions & synth assault",
    accent: "#f97316",
    assetIds: [
      "ap_hero_commando",
      "ap_mus_assault",
      "ex_veh_hoverbike",
      "ex_prop_arcade_cab",
      "shooter",
      "ex_haz_saw_twin",
      "ex_col_battery",
    ],
  },
  {
    id: "col_frost_summit",
    title: "Frost Citadel Adventure",
    subtitle: "Snow shelves, ice bridges, Frost Yeti, Aurora sky & snowstorm",
    accent: "#38bdf8",
    assetIds: [
      "ex_hero_valkyrie",
      "ex_arch_ice_bridge",
      "ex_arch_snow_shelf",
      "enemy_ice_yeti",
      "ex_fx_blizzard",
      "ex_mus_aether_frost",
      "ex_bg_frost_citadel",
    ],
  },
];

const SYNONYM_MAP: Record<string, string[]> = {
  jump: ["platform", "spring", "platformer", "hero", "bounce"],
  jumping: ["platform", "spring", "platformer", "hero", "bounce"],
  platformer: ["platform", "coin", "goal", "hero", "spring"],
  castle: ["medieval", "stone", "knight", "tower", "gate", "throne", "torch"],
  medieval: ["castle", "knight", "oak", "tavern", "sword", "village"],
  village: ["house", "inn", "npc", "merchant", "well", "lantern", "cozy"],
  cozy: ["farm", "flower", "oak", "campfire", "tavern", "inn", "fox"],
  boss: ["colossus", "hydra", "sphinx", "sovereign", "core", "king"],
  fight: ["enemy", "boss", "shooter", "weapon", "knight", "soldier"],
  shoot: ["shooter", "turret", "laser", "rocket", "pistol", "rifle"],
  shooter: ["turret", "laser", "rocket", "soldier", "drone"],
  space: ["scifi", "astronaut", "rocket", "starfighter", "orbit", "holo"],
  scifi: ["space", "cyber", "neon", "robot", "drone", "alloy", "laser"],
  cyber: ["neon", "scifi", "urban", "hoverbike", "arcade"],
  racing: ["car", "rally", "buggy", "cycle", "curb", "boost"],
  car: ["vehicle", "rally", "buggy", "jeep", "rover"],
  music: ["loop", "bgm", "audio", "ambient", "tavern"],
  sound: ["sfx", "audio", "jump", "coin", "hit"],
  lava: ["volcano", "fire", "magma", "ember", "caldera"],
  ice: ["snow", "frost", "glacier", "winter", "yeti"],
  forest: ["tree", "oak", "nature", "fern", "moss", "ranger"],
  desert: ["sand", "dune", "cactus", "oasis", "pyramid", "temple"],
  money: ["coin", "gold", "gem", "treasure"],
  heal: ["heart", "potion", "medic", "apple"],
};

const STOP_WORDS = new Set([
  "a",
  "an",
  "the",
  "i",
  "want",
  "to",
  "make",
  "build",
  "create",
  "with",
  "and",
  "or",
  "for",
  "in",
  "of",
  "game",
  "assets",
  "need",
  "find",
]);

function boundedEditDistance(a: string, b: string, maxDist = 2): number {
  const la = a.length;
  const lb = b.length;
  if (Math.abs(la - lb) > maxDist) return maxDist + 1;
  if (a === b) return 0;

  let prev = new Array(lb + 1);
  let curr = new Array(lb + 1);
  for (let j = 0; j <= lb; j++) prev[j] = j;

  for (let i = 1; i <= la; i++) {
    curr[0] = i;
    let rowMin = curr[0];
    const ca = a.charCodeAt(i - 1);
    for (let j = 1; j <= lb; j++) {
      const cost = ca === b.charCodeAt(j - 1) ? 0 : 1;
      const val = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
      curr[j] = val;
      if (val < rowMin) rowMin = val;
    }
    if (rowMin > maxDist) return maxDist + 1;
    const tmp = prev;
    prev = curr;
    curr = tmp;
  }
  return prev[lb];
}

export interface ParsedIntent {
  tokens: string[];
  expandedGroups: string[][];
}

export function parseCreatorIntent(rawQuery: string): ParsedIntent {
  const cleanTokens = rawQuery
    .toLowerCase()
    .replace(/[^a-z0-9_\s-]/g, " ")
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => t.length > 0 && !STOP_WORDS.has(t));

  if (cleanTokens.length === 0) {
    return { tokens: [], expandedGroups: [] };
  }

  const expandedGroups = cleanTokens.map((tok) => {
    const syns = SYNONYM_MAP[tok] ?? [];
    return [tok, ...syns];
  });

  return { tokens: cleanTokens, expandedGroups };
}

function scoreItemMatch(
  item: ExpandedAssetItem,
  intent: ParsedIntent,
): number {
  if (intent.tokens.length === 0) return 1;

  const labelLower = item.label.toLowerCase();
  const idLower = item.id.toLowerCase();
  const descLower = item.description.toLowerCase();
  const tagWords = item.tags.map((t) => t.toLowerCase());
  const themeWords = (item.themes ?? []).map((t) => t.toLowerCase());
  const genreWords = (item.genres ?? []).map((g) => g.toLowerCase());
  const subCatLower = (item.subCategory ?? "").toLowerCase();
  const bag = `${labelLower} ${idLower} ${descLower} ${tagWords.join(" ")} ${themeWords.join(" ")} ${genreWords.join(" ")} ${subCatLower}`;
  const splitWords = bag.split(/[^a-z0-9]+/).filter(Boolean);

  let totalScore = 0;
  let matchedGroups = 0;

  for (const group of intent.expandedGroups) {
    const primary = group[0];
    let groupScore = 0;

    // Direct exact / substring hit on primary token
    if (labelLower === primary) groupScore = Math.max(groupScore, 30);
    else if (labelLower.includes(primary)) groupScore = Math.max(groupScore, 22);
    if (tagWords.includes(primary) || themeWords.includes(primary) || genreWords.includes(primary)) {
      groupScore = Math.max(groupScore, 18);
    } else if (bag.includes(primary)) {
      groupScore = Math.max(groupScore, 12);
    }

    // Synonym hits
    if (groupScore === 0) {
      for (let s = 1; s < group.length; s++) {
        const syn = group[s];
        if (bag.includes(syn)) {
          groupScore = Math.max(groupScore, 8);
          break;
        }
      }
    }

    // Typo tolerance (fuzzy Levenshtein <= 1 for len >=4, <=2 for len >=6)
    if (groupScore === 0 && primary.length >= 4) {
      const maxDist = primary.length >= 6 ? 2 : 1;
      for (const word of splitWords) {
        if (Math.abs(word.length - primary.length) > maxDist) continue;
        const d = boundedEditDistance(primary, word, maxDist);
        if (d <= maxDist) {
          groupScore = maxDist === 1 ? 7 : 6 - d;
          break;
        }
      }
    }

    if (groupScore > 0) {
      matchedGroups++;
      totalScore += groupScore;
    }
  }

  // Require at least half of query concepts to match when multi-word natural language, or exact 1-term match
  const minRequired = intent.expandedGroups.length === 1 ? 1 : Math.ceil(intent.expandedGroups.length * 0.5);
  if (matchedGroups < minRequired) return 0;

  // Bonus if all query terms matched
  if (matchedGroups === intent.expandedGroups.length) {
    totalScore += 15;
  }

  return totalScore;
}

export function smartSearchAssets(
  items: ExpandedAssetItem[],
  options: SmartSearchOptions,
): ExpandedAssetItem[] {
  const {
    category,
    subCategory,
    query,
    dimensionFilter = "all",
    themeFilter = "all",
    genreFilter = "all",
    usedForFilter = "all",
    collectionId,
    sortBy = "popular",
    favoriteIds,
    recentIds,
  } = options;

  let pool: ExpandedAssetItem[];

  if (collectionId) {
    const col = ASSET_COLLECTIONS.find((c) => c.id === collectionId);
    if (col) {
      const colSet = new Set(col.assetIds);
      pool = items.filter((it) => colSet.has(it.id));
    } else {
      pool = items;
    }
  } else if (category === "favorites") {
    const favSet = new Set(favoriteIds);
    pool = items.filter((it) => favSet.has(it.id));
  } else if (category === "recent") {
    const byId = new Map(items.map((it) => [it.id, it]));
    pool = recentIds.map((id) => byId.get(id)).filter((x): x is ExpandedAssetItem => Boolean(x));
  } else if (category === "action_pack") {
    pool = items.filter((it) => Boolean(it.isActionPack));
  } else if (category === "all") {
    pool = items;
  } else {
    pool = items.filter((it) => it.category === category);
  }

  if (subCategory) {
    pool = pool.filter((it) => it.subCategory === subCategory);
  }
  if (dimensionFilter !== "all") {
    pool = pool.filter((it) => it.dimension === "both" || it.dimension === dimensionFilter);
  }
  if (themeFilter !== "all") {
    pool = pool.filter((it) => it.themes?.includes(themeFilter));
  }
  if (genreFilter !== "all") {
    pool = pool.filter((it) => it.genres?.includes(genreFilter));
  }
  if (usedForFilter !== "all") {
    pool = pool.filter((it) => it.usedFor?.includes(usedForFilter));
  }

  const trimmed = query.trim();
  if (!trimmed) {
    if (category === "recent") return pool;
    const sorted = [...pool];
    if (sortBy === "az") {
      sorted.sort((a, b) => a.label.localeCompare(b.label));
    } else if (sortBy === "newest") {
      sorted.sort((a, b) => (b.createdOrder ?? 0) - (a.createdOrder ?? 0));
    } else {
      sorted.sort((a, b) => (b.popularity ?? 0) - (a.popularity ?? 0));
    }
    return sorted;
  }

  const intent = parseCreatorIntent(trimmed);
  const scored: Array<{ item: ExpandedAssetItem; score: number }> = [];
  for (const item of pool) {
    const s = scoreItemMatch(item, intent);
    if (s > 0) {
      scored.push({ item, score: s });
    }
  }

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (sortBy === "az") return a.item.label.localeCompare(b.item.label);
    if (sortBy === "newest") return (b.item.createdOrder ?? 0) - (a.item.createdOrder ?? 0);
    return (b.item.popularity ?? 0) - (a.item.popularity ?? 0);
  });

  return scored.map((entry) => entry.item);
}

export function getSimilarAndCompanionAssets(
  target: ExpandedAssetItem,
  allItems: ExpandedAssetItem[],
): { similar: ExpandedAssetItem[]; usedWith: ExpandedAssetItem[] } {
  const targetTags = new Set(target.tags);
  const targetThemes = new Set(target.themes ?? []);

  const similarScored: Array<{ item: ExpandedAssetItem; score: number }> = [];
  const usedWithScored: Array<{ item: ExpandedAssetItem; score: number }> = [];

  for (const cand of allItems) {
    if (cand.id === target.id) continue;
    let tagOverlap = 0;
    for (const t of cand.tags) {
      if (targetTags.has(t)) tagOverlap++;
    }
    let themeOverlap = 0;
    for (const th of cand.themes ?? []) {
      if (targetThemes.has(th)) themeOverlap++;
    }

    if (cand.category === target.category || cand.subCategory === target.subCategory) {
      const s = (cand.subCategory === target.subCategory ? 6 : 2) + tagOverlap * 2 + themeOverlap;
      if (s > 2) similarScored.push({ item: cand, score: s });
    } else {
      // Companion items share a theme or complement game role
      let roleBonus = 0;
      if (target.kind === "player" && (cand.kind === "coin" || cand.kind === "goal" || cand.kind === "platform" || cand.actionType === "music")) {
        roleBonus = 5;
      } else if (target.kind === "platform" && (cand.kind === "coin" || cand.kind === "enemy" || cand.kind === "light")) {
        roleBonus = 4;
      } else if (target.kind === "enemy" && (cand.actionType === "sound" || cand.kind === "light" || cand.kind === "coin")) {
        roleBonus = 4;
      }
      const u = roleBonus + themeOverlap * 3 + tagOverlap;
      if (u >= 5) usedWithScored.push({ item: cand, score: u });
    }
  }

  similarScored.sort((a, b) => b.score - a.score);
  usedWithScored.sort((a, b) => b.score - a.score);

  return {
    similar: similarScored.slice(0, 6).map((x) => x.item),
    usedWith: usedWithScored.slice(0, 6).map((x) => x.item),
  };
}

export function getContextSuggestions(
  sceneObjects: SceneObject[],
  allItems: ExpandedAssetItem[],
): ExpandedAssetItem[] {
  const byId = new Map(allItems.map((it) => [it.id, it]));
  const pick = (ids: string[]) => ids.map((id) => byId.get(id)).filter((x): x is ExpandedAssetItem => Boolean(x));

  const hasPlayer = sceneObjects.some((o) => o.kind === "player" || o.controlledByPlayer);
  const hasGoal = sceneObjects.some((o) => o.kind === "goal");
  const hasCoins = sceneObjects.some((o) => o.kind === "coin");
  const hasEnemy = sceneObjects.some((o) => o.kind === "enemy" || o.kind === "shooter");
  const hasLight = sceneObjects.some((o) => o.kind === "light");
  const hasCastle = sceneObjects.some((o) => /castle|stone|knight|medieval/i.test(`${o.name} ${o.tags?.join(" ") ?? ""}`));
  const hasScifi = sceneObjects.some((o) => /scifi|neon|cyber|space|robot|laser/i.test(`${o.name} ${o.tags?.join(" ") ?? ""}`));

  const suggestedIds: string[] = [];
  if (!hasPlayer) suggestedIds.push("hero", "ex_hero_aether");
  if (!hasCoins) suggestedIds.push("coin", "ex_col_aether_shard");
  if (!hasGoal) suggestedIds.push("goal", "ex_col_beacon_goal");
  if (!hasEnemy) suggestedIds.push(hasScifi ? "enemy_mech_drone" : hasCastle ? "ex_cre_skeleton" : "slime");
  if (!hasLight) suggestedIds.push(hasScifi ? "ex_fx_spot_cyan" : "ex_prop_torch_wall");

  if (hasCastle) suggestedIds.push("ex_prop_banner_gold", "ex_arch_portcullis", "ex_npc_blacksmith");
  if (hasScifi) suggestedIds.push("ex_arch_neon_trim", "ex_prop_holo_table", "ex_veh_hoverbike");
  if (suggestedIds.length < 6) {
    suggestedIds.push("ex_nat_oak", "ex_prop_campfire", "ex_mus_aether_highlands");
  }

  const deduped = Array.from(new Set(suggestedIds));
  return pick(deduped).slice(0, 6);
}

export function buildSubCategoryTree(
  items: ExpandedAssetItem[],
): Record<AssetCategoryId, Array<{ name: string; count: number }>> {
  const counts = new Map<AssetCategoryId, Map<string, number>>();
  for (const item of items) {
    let subMap = counts.get(item.category);
    if (!subMap) {
      subMap = new Map<string, number>();
      counts.set(item.category, subMap);
    }
    const sub = item.subCategory || "General";
    subMap.set(sub, (subMap.get(sub) ?? 0) + 1);
  }

  const out = {} as Record<AssetCategoryId, Array<{ name: string; count: number }>>;
  for (const [cat, subMap] of counts.entries()) {
    out[cat] = Array.from(subMap.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  }
  return out;
}
