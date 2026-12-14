import {
  AetherDifficulty,
  AetherSaveContainer,
  AetherSaveSlot,
  AetherShopItemDef,
  AetherSkillDef,
} from "./types";

const STORAGE_KEY = "sparkforge_echoes_of_aether_v1";

export const AETHER_SKILLS: AetherSkillDef[] = [
  // Blade Branch
  { id: "blade_1", branch: "blade", tier: 1, name: "Tempered Edge", description: "+1 melee combo damage", costPoints: 1 },
  { id: "blade_2", branch: "blade", tier: 2, name: "Whirlwind Cleave", description: "Wider sword arc + stronger knockback", costPoints: 1 },
  { id: "blade_3", branch: "blade", tier: 3, name: "Solar Finisher", description: "3rd combo hit deals critical shockwave", costPoints: 2 },
  // Mobility Branch
  { id: "mob_1", branch: "mobility", tier: 1, name: "Windstride", description: "+15% movement & sprint speed", costPoints: 1 },
  { id: "mob_2", branch: "mobility", tier: 2, name: "Aether Pinions", description: "Slower fall speed & longer glide", costPoints: 1 },
  { id: "mob_3", branch: "mobility", tier: 3, name: "Phantom Dash", description: "Faster dodge-roll cooldown & brief shield", costPoints: 2 },
  // Aether Branch
  { id: "aeth_1", branch: "aether", tier: 1, name: "Crystal Focus", description: "+20 Max Mana & faster mana regen", costPoints: 1 },
  { id: "aeth_2", branch: "aether", tier: 2, name: "Piercing Bolt", description: "Aether Bolts deal +1 bonus damage", costPoints: 1 },
  { id: "aeth_3", branch: "aether", tier: 3, name: "Vitality Halo", description: "+2 Max Hearts on every level", costPoints: 2 },
];

export const AETHER_SHOP_ITEMS: AetherShopItemDef[] = [
  { id: "skin_aether_knight", kind: "skin", name: "Aether Vanguard", description: "Cerulean & gold knight armor", costCoins: 0, primaryColor: "#0ea5e9", accentColor: "#facc15" },
  { id: "skin_emerald_warden", kind: "skin", name: "Emerald Ranger", description: "Forest guardian cloak & emerald plate", costCoins: 35, primaryColor: "#10b981", accentColor: "#a3e635" },
  { id: "skin_sun_paladin", kind: "skin", name: "Solar Paladin", description: "Desert gilded radiance armor", costCoins: 65, primaryColor: "#f59e0b", accentColor: "#fef08a" },
  { id: "skin_frost_valkyrie", kind: "skin", name: "Frost Valkyrie", description: "Aurora crystal helm & sapphire cape", costCoins: 95, primaryColor: "#38bdf8", accentColor: "#e0f2fe" },
  { id: "skin_ember_drake", kind: "skin", name: "Obsidian Drake", description: "Volcanic forged armor with ember visor", costCoins: 130, primaryColor: "#ef4444", accentColor: "#fb923c" },
  { id: "gear_heart_amulet", kind: "gear", name: "Heartstone Amulet", description: "+1 permanent Max Heart", costCoins: 45 },
  { id: "gear_swift_greaves", kind: "gear", name: "Zephyr Greaves", description: "+12% sprint speed & jump lift", costCoins: 55 },
  { id: "gear_runic_blade", kind: "gear", name: "Runeforged Greatsword", description: "+1 base melee attack damage", costCoins: 85 },
];

export const AETHER_ACHIEVEMENTS: Array<{ id: string; title: string; description: string }> = [
  { id: "first_trial", title: "First Step into Aether", description: "Clear your first stage in Echoes of Aether" },
  { id: "relic_hunter", title: "Relic Seeker", description: "Collect all 3 Aether Relics in a single level" },
  { id: "wyvern_slayer", title: "Skybreaker", description: "Defeat the Aether Wyvern in World 1" },
  { id: "skill_adept", title: "Path of Mastery", description: "Unlock 3 or more Hero Skills" },
  { id: "world_conqueror", title: "Echoes Restored", description: "Defeat the Ember Sovereign & clear Stage 30" },
];

export function xpNeededForLevel(level: number): number {
  return 60 + (level - 1) * 45;
}

export function createEmptySlot(
  slotId: "slot_1" | "slot_2" | "slot_3",
  label: string,
  difficulty: AetherDifficulty = "normal",
): AetherSaveSlot {
  return {
    slotId,
    label,
    updatedAt: Date.now(),
    difficulty,
    unlockedGlobalLevel: 1,
    xp: 0,
    heroLevel: 1,
    skillPoints: 1,
    unlockedSkills: [],
    coins: 0,
    totalRelics: 0,
    starsByLevel: {},
    relicsByLevel: {},
    bestTimeByLevel: {},
    ownedItems: ["skin_aether_knight"],
    equippedSkin: "skin_aether_knight",
    achievements: [],
  };
}

export function defaultAetherSaveContainer(): AetherSaveContainer {
  return {
    activeSlotId: "slot_1",
    muted: false,
    slots: {
      slot_1: createEmptySlot("slot_1", "Adventure Slot 1", "normal"),
      slot_2: createEmptySlot("slot_2", "Adventure Slot 2", "normal"),
      slot_3: createEmptySlot("slot_3", "Adventure Slot 3", "normal"),
    },
  };
}

export function loadAetherSaves(): AetherSaveContainer {
  if (typeof window === "undefined") return defaultAetherSaveContainer();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultAetherSaveContainer();
    const parsed = JSON.parse(raw) as Partial<AetherSaveContainer>;
    const base = defaultAetherSaveContainer();
    return {
      activeSlotId: parsed.activeSlotId ?? "slot_1",
      muted: Boolean(parsed.muted),
      slots: {
        slot_1: { ...base.slots.slot_1, ...(parsed.slots?.slot_1 ?? {}) },
        slot_2: { ...base.slots.slot_2, ...(parsed.slots?.slot_2 ?? {}) },
        slot_3: { ...base.slots.slot_3, ...(parsed.slots?.slot_3 ?? {}) },
      },
    };
  } catch {
    return defaultAetherSaveContainer();
  }
}

export function saveAetherSaves(container: AetherSaveContainer): AetherSaveContainer {
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(container));
    } catch {
      // ignore quota errors
    }
  }
  return container;
}

export function getActiveSlot(container: AetherSaveContainer): AetherSaveSlot {
  return container.slots[container.activeSlotId] ?? container.slots.slot_1;
}

export function applyXpAndRewards(
  slot: AetherSaveSlot,
  gainedXp: number,
  gainedCoins: number,
): AetherSaveSlot {
  let xp = slot.xp + Math.max(0, Math.round(gainedXp));
  let heroLevel = slot.heroLevel;
  let skillPoints = slot.skillPoints;
  while (xp >= xpNeededForLevel(heroLevel) && heroLevel < 30) {
    xp -= xpNeededForLevel(heroLevel);
    heroLevel++;
    skillPoints += 1;
  }
  return {
    ...slot,
    xp,
    heroLevel,
    skillPoints,
    coins: slot.coins + Math.max(0, Math.round(gainedCoins)),
    updatedAt: Date.now(),
  };
}

export function recordAetherLevelCompletion(
  container: AetherSaveContainer,
  levelId: string,
  globalIndex: number,
  stars: number,
  relics: number,
  coinsEarned: number,
  xpEarned: number,
  elapsedSec: number,
): AetherSaveContainer {
  const slot = getActiveSlot(container);
  let nextSlot = applyXpAndRewards(slot, xpEarned, coinsEarned);
  const prevStars = nextSlot.starsByLevel[levelId] ?? 0;
  const prevRelics = nextSlot.relicsByLevel[levelId] ?? 0;
  const prevBest = nextSlot.bestTimeByLevel[levelId];
  const nextRelicsMap = {
    ...nextSlot.relicsByLevel,
    [levelId]: Math.max(prevRelics, relics),
  };
  const totalRelics = Object.values(nextRelicsMap).reduce((sum, v) => sum + v, 0);

  const achievements = new Set(nextSlot.achievements);
  achievements.add("first_trial");
  if (relics >= 3) achievements.add("relic_hunter");
  if (globalIndex === 6) achievements.add("wyvern_slayer");
  if (globalIndex === 30) achievements.add("world_conqueror");

  nextSlot = {
    ...nextSlot,
    unlockedGlobalLevel: Math.min(30, Math.max(nextSlot.unlockedGlobalLevel, globalIndex + 1)),
    starsByLevel: { ...nextSlot.starsByLevel, [levelId]: Math.max(prevStars, stars) },
    relicsByLevel: nextRelicsMap,
    totalRelics,
    bestTimeByLevel: {
      ...nextSlot.bestTimeByLevel,
      [levelId]: prevBest !== undefined ? Math.min(prevBest, elapsedSec) : elapsedSec,
    },
    achievements: Array.from(achievements),
  };

  return saveAetherSaves({
    ...container,
    slots: { ...container.slots, [slot.slotId]: nextSlot },
  });
}

export function unlockAetherSkill(
  container: AetherSaveContainer,
  skillId: string,
): { ok: boolean; reason?: string; container: AetherSaveContainer } {
  const slot = getActiveSlot(container);
  const def = AETHER_SKILLS.find((s) => s.id === skillId);
  if (!def) return { ok: false, reason: "Unknown skill", container };
  if (slot.unlockedSkills.includes(skillId)) {
    return { ok: false, reason: "Already unlocked", container };
  }
  if (def.tier > 1) {
    const prev = AETHER_SKILLS.find((s) => s.branch === def.branch && s.tier === def.tier - 1);
    if (prev && !slot.unlockedSkills.includes(prev.id)) {
      return { ok: false, reason: `Unlock ${prev.name} first`, container };
    }
  }
  if (slot.skillPoints < def.costPoints) {
    return { ok: false, reason: "Not enough Skill Points", container };
  }
  const unlockedSkills = [...slot.unlockedSkills, skillId];
  const achievements = new Set(slot.achievements);
  if (unlockedSkills.length >= 3) achievements.add("skill_adept");
  const nextSlot: AetherSaveSlot = {
    ...slot,
    skillPoints: slot.skillPoints - def.costPoints,
    unlockedSkills,
    achievements: Array.from(achievements),
    updatedAt: Date.now(),
  };
  return {
    ok: true,
    container: saveAetherSaves({
      ...container,
      slots: { ...container.slots, [slot.slotId]: nextSlot },
    }),
  };
}

export function purchaseAetherShopItem(
  container: AetherSaveContainer,
  itemId: string,
): { ok: boolean; reason?: string; container: AetherSaveContainer } {
  const slot = getActiveSlot(container);
  const item = AETHER_SHOP_ITEMS.find((i) => i.id === itemId);
  if (!item) return { ok: false, reason: "Item not found", container };
  if (slot.ownedItems.includes(itemId)) {
    if (item.kind === "skin") {
      const nextSlot = { ...slot, equippedSkin: itemId, updatedAt: Date.now() };
      return {
        ok: true,
        container: saveAetherSaves({ ...container, slots: { ...container.slots, [slot.slotId]: nextSlot } }),
      };
    }
    return { ok: false, reason: "Already owned", container };
  }
  if (slot.coins < item.costCoins) {
    return { ok: false, reason: "Not enough Coins", container };
  }
  const nextSlot: AetherSaveSlot = {
    ...slot,
    coins: slot.coins - item.costCoins,
    ownedItems: [...slot.ownedItems, itemId],
    equippedSkin: item.kind === "skin" ? itemId : slot.equippedSkin,
    updatedAt: Date.now(),
  };
  return {
    ok: true,
    container: saveAetherSaves({
      ...container,
      slots: { ...container.slots, [slot.slotId]: nextSlot },
    }),
  };
}

export function switchAetherSlot(
  container: AetherSaveContainer,
  slotId: "slot_1" | "slot_2" | "slot_3",
): AetherSaveContainer {
  return saveAetherSaves({ ...container, activeSlotId: slotId });
}

export function setSlotDifficulty(
  container: AetherSaveContainer,
  difficulty: AetherDifficulty,
): AetherSaveContainer {
  const slot = getActiveSlot(container);
  return saveAetherSaves({
    ...container,
    slots: {
      ...container.slots,
      [slot.slotId]: { ...slot, difficulty, updatedAt: Date.now() },
    },
  });
}

export function resetActiveAetherSlot(container: AetherSaveContainer): AetherSaveContainer {
  const slot = getActiveSlot(container);
  return saveAetherSaves({
    ...container,
    slots: {
      ...container.slots,
      [slot.slotId]: createEmptySlot(slot.slotId, slot.label, slot.difficulty),
    },
  });
}
