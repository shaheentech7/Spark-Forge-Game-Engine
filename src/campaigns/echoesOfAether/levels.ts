import {
  AetherBossKind,
  AetherEnemyKind,
  AetherLevelDef,
  AetherObjDef,
  AetherWorldId,
  AetherWorldMeta,
} from "./types";

export const AETHER_WORLDS: AetherWorldMeta[] = [
  {
    index: 1,
    id: "highlands",
    name: "Sunlit Highlands",
    subtitle: "Emerald plateaus, wind bridges & ancient stone spires",
    themeColor: "#22c55e",
    skyColor: "#38bdf8",
    fogColor: "#bae6fd",
    topColor: "#22c55e",
    rockColor: "#64748b",
    surfaceKind: "grass",
    musicTrack: "aether_highlands",
    bossName: "Aether Wyvern",
    bossKind: "aether_wyvern",
  },
  {
    index: 2,
    id: "forest",
    name: "Whispering Forest",
    subtitle: "Bioluminescent canopy ruins & mossy spore hollows",
    themeColor: "#10b981",
    skyColor: "#0f766e",
    fogColor: "#134e4a",
    topColor: "#15803d",
    rockColor: "#475569",
    surfaceKind: "wood",
    musicTrack: "aether_forest",
    bossName: "Briar Colossus",
    bossKind: "briar_colossus",
  },
  {
    index: 3,
    id: "desert",
    name: "Sandstorm Temples",
    subtitle: "Sun-baked obelisks, shifting dunes & gilded vaults",
    themeColor: "#f59e0b",
    skyColor: "#ea580c",
    fogColor: "#fed7aa",
    topColor: "#eab308",
    rockColor: "#92400e",
    surfaceKind: "sand",
    musicTrack: "aether_desert",
    bossName: "Sand Sphinx Mech",
    bossKind: "sand_sphinx_mech",
  },
  {
    index: 4,
    id: "frost",
    name: "Frostbound Citadel",
    subtitle: "Crystalline glaciers, slick ice bridges & aurora towers",
    themeColor: "#60a5fa",
    skyColor: "#1e3a8a",
    fogColor: "#93c5fd",
    topColor: "#e0f2fe",
    rockColor: "#334155",
    surfaceKind: "snow",
    musicTrack: "aether_frost",
    bossName: "Glacier Warden",
    bossKind: "glacier_warden",
  },
  {
    index: 5,
    id: "ember",
    name: "Ember Core",
    subtitle: "Volcanic obsidian sanctums & forged magma bridges",
    themeColor: "#ef4444",
    skyColor: "#450a0a",
    fogColor: "#7f1d1d",
    topColor: "#3f3f46",
    rockColor: "#18181b",
    surfaceKind: "lava",
    musicTrack: "aether_ember",
    bossName: "Ember Sovereign",
    bossKind: "ember_sovereign",
  },
];

export const AETHER_ENEMY_CATALOG: Array<{
  kind: AetherEnemyKind;
  name: string;
  world: AetherWorldId;
  hp: number;
  speed: number;
  damage: number;
  xp: number;
  color: string;
  behavior: "patrol" | "chase" | "ranged" | "charger" | "bomber" | "warden";
}> = [
  { kind: "slime_scout", name: "Meadow Slime", world: "highlands", hp: 2, speed: 2.6, damage: 1, xp: 14, color: "#ec4899", behavior: "patrol" },
  { kind: "meadow_knight", name: "Highland Squire", world: "highlands", hp: 4, speed: 3.4, damage: 1, xp: 24, color: "#6366f1", behavior: "chase" },
  { kind: "gale_archer", name: "Gale Ranger", world: "highlands", hp: 3, speed: 1.8, damage: 1, xp: 22, color: "#06b6d4", behavior: "ranged" },
  { kind: "forest_stalker", name: "Canopy Stalker", world: "forest", hp: 4, speed: 4.1, damage: 1, xp: 28, color: "#10b981", behavior: "chase" },
  { kind: "spore_bomber", name: "Spore Glob", world: "forest", hp: 3, speed: 2.2, damage: 1, xp: 26, color: "#a855f7", behavior: "bomber" },
  { kind: "dune_raider", name: "Dune Raider", world: "desert", hp: 5, speed: 4.3, damage: 1, xp: 34, color: "#f97316", behavior: "charger" },
  { kind: "temple_sentinel", name: "Obelisk Turret", world: "desert", hp: 4, speed: 1.4, damage: 1, xp: 32, color: "#eab308", behavior: "ranged" },
  { kind: "frost_mage", name: "Aurora Weaver", world: "frost", hp: 4, speed: 2.0, damage: 1, xp: 38, color: "#38bdf8", behavior: "ranged" },
  { kind: "ice_charger", name: "Glacier Ram", world: "frost", hp: 6, speed: 4.6, damage: 1, xp: 42, color: "#bae6fd", behavior: "charger" },
  { kind: "ember_imp", name: "Cinder Imp", world: "ember", hp: 5, speed: 4.4, damage: 1, xp: 46, color: "#ef4444", behavior: "bomber" },
  { kind: "magma_brute", name: "Obsidian Brute", world: "ember", hp: 7, speed: 3.3, damage: 2, xp: 58, color: "#dc2626", behavior: "chase" },
  { kind: "miniboss_warden", name: "Aether Warden", world: "highlands", hp: 11, speed: 3.6, damage: 1, xp: 95, color: "#f43f5e", behavior: "warden" },
];

const WORLD_STAGE_TITLES: Record<AetherWorldId, string[]> = {
  highlands: [
    "Emerald Steps",
    "Windmill Crossing",
    "Shepherd's Ridge",
    "Sunspire Gate",
    "Skywarden Outpost",
    "Wyvern Crest Arena",
  ],
  forest: [
    "Mossy Threshold",
    "Hollow Trunk Bridges",
    "Sporewind Basin",
    "Elder Canopy Walk",
    "Lantern Grove Trial",
    "Briar Colossus Heart",
  ],
  desert: [
    "Amber Dunes",
    "Sunken Courtyard",
    "Shifting Aqueduct",
    "Sundial Vault",
    "Scarab Bastion",
    "Sphinx Mech Sanctum",
  ],
  frost: [
    "Frozen Causeway",
    "Shattered Ice Shelf",
    "Aurora Spire",
    "Boreal Vault",
    "Frostbite Rampart",
    "Glacier Warden Throne",
  ],
  ember: [
    "Ashfall Promenade",
    "Magma Foundry",
    "Basalt Conveyor",
    "Crucible Chambers",
    "Sovereign's Approach",
    "Ember Core Throne",
  ],
};

function worldWeather(id: AetherWorldId): AetherLevelDef["weather"] {
  if (id === "forest") return "leaves";
  if (id === "desert") return "sand";
  if (id === "frost") return "snow";
  if (id === "ember") return "embers";
  return "clear";
}

function enemiesForWorld(id: AetherWorldId): [AetherEnemyKind, AetherEnemyKind, AetherEnemyKind] {
  switch (id) {
    case "highlands":
      return ["slime_scout", "meadow_knight", "gale_archer"];
    case "forest":
      return ["forest_stalker", "spore_bomber", "gale_archer"];
    case "desert":
      return ["dune_raider", "temple_sentinel", "meadow_knight"];
    case "frost":
      return ["frost_mage", "ice_charger", "temple_sentinel"];
    case "ember":
      return ["ember_imp", "magma_brute", "frost_mage"];
  }
}

function npcDialogues(worldName: string, stageNum: number): { name: string; lines: string[] } {
  const names = ["Elder Lyra", "Scout Rowan", "Archivist Sol", "Artificer Nia", "Keeper Orin"];
  const name = names[(stageNum - 1) % names.length];
  if (stageNum === 1) {
    return {
      name,
      lines: [
        `Welcome to ${worldName}! Collect 3 Aether Relics and watch your stamina while gliding.`,
        "Use J or Click for a 3-hit sword combo, K for Aether Bolt, and Q to dodge-roll!",
      ],
    };
  }
  if (stageNum === 3) {
    return {
      name,
      lines: [
        `The stone gate ahead responds to the Runic Switch or Sun Key nearby.`,
        "Visit the Skill Tree between levels to boost your Blade, Mobility, and Aether Bolts!",
      ],
    };
  }
  return {
    name,
    lines: [
      `Danger rises across ${worldName}. Step onto the glowing Shrine to restore full health!`,
      "Take these spare coins from our scouts—safe travels, Knight!",
    ],
  };
}

function buildStandardLevelObjects(
  world: AetherWorldMeta,
  stageIndex: number, // 1..5
): AetherObjDef[] {
  const [ePrimary, eSecondary, eRanged] = enemiesForWorld(world.id);
  const objs: AetherObjDef[] = [];
  const stepZ = -13.5 - (stageIndex % 2) * 0.8;
  const variant = stageIndex;
  const baseTop = world.topColor;

  // Starting plaza
  objs.push({
    type: "platform",
    x: 0,
    y: 0,
    z: 0,
    w: 11,
    h: 2.8,
    d: 11,
    color: baseTop,
    surfaceKind: world.surfaceKind,
  });
  objs.push({ type: "player", x: 0, y: 0.4, z: 2.5 });

  // Friendly NPC on stages 1, 2, 3, 5
  const npcInfo = npcDialogues(world.name, stageIndex);
  objs.push({
    type: "npc",
    x: -3.2,
    y: 0,
    z: -1.8,
    npcName: npcInfo.name,
    npcLines: npcInfo.lines,
    questRewardCoins: 15,
  });

  // Decorative trees/rocks/lanterns on starting plaza
  objs.push({ type: world.id === "desert" || world.id === "ember" ? "pillar" : "tree", x: 3.8, y: 0, z: -2.4 });
  objs.push({ type: "lantern", x: -3.8, y: 0, z: 2.4 });

  // Island 2: intro jump + enemy
  const z2 = stepZ;
  const y2 = 0.8 + (variant % 2) * 0.6;
  objs.push({
    type: "platform",
    x: variant === 2 ? 2.5 : -2.0,
    y: y2,
    z: z2,
    w: 9.5,
    h: 2.4,
    d: 9.5,
    color: baseTop,
    surfaceKind: world.surfaceKind,
  });
  objs.push({ type: "coin", x: variant === 2 ? 1.5 : -1.2, y: y2 + 0.9, z: z2 + 2.2 });
  objs.push({ type: "coin", x: variant === 2 ? 3.0 : -2.6, y: y2 + 0.9, z: z2 - 0.5 });
  objs.push({ type: "enemy", x: variant === 2 ? 2.5 : -2.0, y: y2 + 0.3, z: z2 - 1.2, enemyKind: ePrimary, range: 2.8 });
  // Side high ledge with Relic #1 (reachable with double-jump or bounce pad)
  const r1X = variant === 2 ? 8.5 : -8.5;
  objs.push({ type: "bounce_pad", x: variant === 2 ? 5.8 : -5.4, y: y2, z: z2 });
  objs.push({
    type: "platform",
    x: r1X,
    y: y2 + 2.6,
    z: z2 - 1,
    w: 5.5,
    h: 1.6,
    d: 5.5,
    color: "#38bdf8",
    surfaceKind: "stone",
  });
  objs.push({ type: "relic", x: r1X, y: y2 + 3.4, z: z2 - 1 });

  // Segment 3: Dynamic traversal (moving platform + crumbling / ice / conveyor bridge)
  const z3 = z2 + stepZ;
  const y3 = y2 + 0.8;
  if (variant % 2 === 1) {
    objs.push({
      type: "moving_platform",
      x: 0,
      y: y2 + 0.6,
      z: (z2 + z3) * 0.5,
      w: 5.2,
      h: 0.9,
      d: 5.2,
      range: 3.2,
      axis: "x",
      speed: 1.6,
      surfaceKind: "metal",
    });
  } else {
    objs.push({
      type: "crumbling_tile",
      x: 0,
      y: y2 + 0.6,
      z: (z2 + z3) * 0.5,
      w: 5.4,
      h: 0.9,
      d: 5.4,
      surfaceKind: "stone",
    });
  }

  // Island 3: Mid-point Shrine, Checkpoint & Puzzle Switch / Locked Gate
  objs.push({
    type: "platform",
    x: 0,
    y: y3,
    z: z3,
    w: 11.5,
    h: 2.6,
    d: 11.5,
    color: baseTop,
    surfaceKind: world.surfaceKind,
  });
  objs.push({ type: "checkpoint", x: 3.4, y: y3, z: z3 + 2.6 });
  objs.push({ type: "shrine", x: -3.5, y: y3, z: z3 + 2.2 });
  objs.push({ type: "enemy", x: 0, y: y3 + 0.3, z: z3 - 1.2, enemyKind: eSecondary, range: 3.4 });
  objs.push({ type: "coin", x: -1.8, y: y3 + 0.9, z: z3 - 2.6 });
  objs.push({ type: "coin", x: 1.8, y: y3 + 0.9, z: z3 - 2.6 });

  if (world.id === "frost") {
    objs.push({ type: "ice_pad", x: 0, y: y3 + 0.05, z: z3 + 0.5, w: 4.8, d: 4.8 });
  } else if (world.id === "ember" || world.id === "desert") {
    objs.push({ type: "conveyor_pad", x: 0, y: y3 + 0.05, z: z3 + 0.5, w: 4.5, d: 4.5, axis: "z", speed: -3.2 });
  }

  // Side switch or key island for Relic #2 + Gate unlock
  const linkId = `gate_${world.id}_${stageIndex}`;
  objs.push({
    type: "platform",
    x: 9.2,
    y: y3 + 0.9,
    z: z3 - 1.5,
    w: 6.2,
    h: 1.8,
    d: 6.2,
    color: world.rockColor,
    surfaceKind: "stone",
  });
  objs.push({
    type: stageIndex % 2 === 0 ? "key" : "switch",
    x: 9.2,
    y: y3 + 1.0,
    z: z3 - 1.5,
    linkId,
  });
  objs.push({ type: "relic", x: 10.6, y: y3 + 1.8, z: z3 - 2.8 });
  objs.push({ type: "enemy", x: 8.2, y: y3 + 1.2, z: z3 - 0.5, enemyKind: eRanged, range: 2 });

  // Segment 4: Combat ridge + hazards + gate
  const z4 = z3 + stepZ - 1.5;
  const y4 = y3 + 1.2;
  objs.push({
    type: "platform",
    x: 0,
    y: y4,
    z: z4,
    w: 11,
    h: 2.6,
    d: 12,
    color: baseTop,
    surfaceKind: world.surfaceKind,
  });
  objs.push({
    type: "gate",
    x: 0,
    y: y4,
    z: z4 + 3.8,
    w: 4.8,
    h: 3.4,
    d: 1.4,
    linkId,
  });
  if (world.id === "ember") {
    objs.push({ type: "lava", x: -3.2, y: y4 + 0.06, z: z4, w: 2.4, d: 3.2 });
  } else if (world.id === "highlands" || world.id === "forest") {
    objs.push({ type: "water", x: -3.2, y: y4 + 0.04, z: z4, w: 2.8, d: 3.4 });
  } else {
    objs.push({ type: "spikes", x: -3.0, y: y4 + 0.05, z: z4, w: 2.2, d: 2.2 });
  }
  objs.push({ type: "heart", x: 3.4, y: y4 + 0.9, z: z4 + 1.5 });
  objs.push({ type: "mana_orb", x: 3.4, y: y4 + 0.9, z: z4 - 1.5 });

  // Stage 5 features a Mini-Boss Warden guarding the portal ridge!
  if (stageIndex === 5) {
    objs.push({
      type: "enemy",
      x: 0,
      y: y4 + 0.3,
      z: z4 - 1.4,
      enemyKind: "miniboss_warden",
      range: 4.0,
    });
  } else {
    objs.push({
      type: "enemy",
      x: 1.2,
      y: y4 + 0.3,
      z: z4 - 1.4,
      enemyKind: eSecondary,
      range: 3.2,
    });
    objs.push({
      type: "enemy",
      x: -1.8,
      y: y4 + 0.3,
      z: z4 - 2.6,
      enemyKind: eRanged,
      range: 2.2,
    });
  }

  // Final Portal Sanctuary + Relic #3 behind spire
  const z5 = z4 + stepZ;
  const y5 = y4 + 1.0;
  objs.push({
    type: "moving_platform",
    x: 0,
    y: y4 + 0.5,
    z: (z4 + z5) * 0.5,
    w: 5.0,
    h: 0.9,
    d: 5.0,
    range: 2.6,
    axis: "y",
    speed: 1.4,
    surfaceKind: "stone",
  });
  objs.push({
    type: "platform",
    x: 0,
    y: y5,
    z: z5,
    w: 11,
    h: 2.8,
    d: 11,
    color: baseTop,
    surfaceKind: world.surfaceKind,
  });
  objs.push({ type: "pillar", x: -3.8, y: y5, z: z5 - 2.5 });
  objs.push({ type: "pillar", x: 3.8, y: y5, z: z5 - 2.5 });
  objs.push({ type: "lantern", x: -2.4, y: y5, z: z5 + 1.6 });
  objs.push({ type: "lantern", x: 2.4, y: y5, z: z5 + 1.6 });
  objs.push({ type: "coin", x: -2.0, y: y5 + 0.9, z: z5 });
  objs.push({ type: "coin", x: 2.0, y: y5 + 0.9, z: z5 });
  objs.push({ type: "relic", x: 0, y: y5 + 1.0, z: z5 - 4.2 });
  objs.push({ type: "portal", x: 0, y: y5, z: z5 - 1.6 });

  return objs;
}

function buildBossLevelObjects(world: AetherWorldMeta): AetherObjDef[] {
  const objs: AetherObjDef[] = [
    // Spawn bridge
    {
      type: "platform",
      x: 0,
      y: 0,
      z: 17,
      w: 8,
      h: 2.6,
      d: 8,
      color: world.topColor,
      surfaceKind: world.surfaceKind,
    },
    { type: "player", x: 0, y: 0.4, z: 18 },
    { type: "shrine", x: -2.4, y: 0, z: 16 },
    { type: "lantern", x: 2.4, y: 0, z: 16 },
    // Grand circular-style Boss Arena plateau
    {
      type: "platform",
      x: 0,
      y: 0.4,
      z: 0,
      w: 24,
      h: 3.4,
      d: 24,
      color: world.topColor,
      surfaceKind: world.surfaceKind,
    },
    { type: "pillar", x: -8.5, y: 0.4, z: -8.5 },
    { type: "pillar", x: 8.5, y: 0.4, z: -8.5 },
    { type: "pillar", x: -8.5, y: 0.4, z: 8.5 },
    { type: "pillar", x: 8.5, y: 0.4, z: 8.5 },
    { type: "bounce_pad", x: -7.5, y: 0.4, z: 0 },
    { type: "bounce_pad", x: 7.5, y: 0.4, z: 0 },
    { type: "heart", x: -9.5, y: 1.2, z: 2.2 },
    { type: "heart", x: 9.5, y: 1.2, z: 2.2 },
    { type: "mana_orb", x: 0, y: 1.2, z: 9.5 },
    // 3 Relics tucked around arena corners
    { type: "relic", x: -9.5, y: 1.3, z: -9.5 },
    { type: "relic", x: 9.5, y: 1.3, z: -9.5 },
    { type: "relic", x: 0, y: 2.8, z: -10.5 },
    {
      type: "boss",
      x: 0,
      y: 0.6,
      z: -4.5,
      bossKind: world.bossKind as AetherBossKind,
    },
    { type: "portal", x: 0, y: 0.4, z: -9.5 },
  ];
  return objs;
}

export const ECHOES_OF_AETHER_LEVELS: AetherLevelDef[] = (() => {
  const levels: AetherLevelDef[] = [];
  let globalIdx = 1;
  for (const world of AETHER_WORLDS) {
    const titles = WORLD_STAGE_TITLES[world.id];
    for (let s = 1; s <= 6; s++) {
      const isBoss = s === 6;
      const lvlGlobal = globalIdx++;
      levels.push({
        id: `ea_w${world.index}_l${s}`,
        worldIndex: world.index,
        worldId: world.id,
        levelIndex: s,
        globalIndex: lvlGlobal,
        name: titles[s - 1],
        subtitle: isBoss
          ? `Boss Arena: Defeat ${world.bossName} (3 Phases)`
          : `${world.name} — Stage ${s}`,
        isBoss,
        isMiniBoss: s === 5,
        parTimeSec: isBoss ? 120 : 65 + s * 8,
        skyColor: world.skyColor,
        fogColor: world.fogColor,
        initialTimeOfDay: world.id === "ember" ? 20 : world.id === "frost" ? 18 : world.id === "desert" ? 15 : 10,
        dayNightCycle: !isBoss && world.id !== "ember",
        weather: worldWeather(world.id),
        tutorialHint:
          lvlGlobal === 1
            ? "WASD/Arrows to move · Space to Jump & Double-Jump · Hold Space to Glide · J/Click Sword · K Aether Bolt · Q Dodge · E Talk"
            : isBoss
              ? `${world.bossName} has 3 battle phases! Watch telegraph rings, dodge with Q, and strike with J & K.`
              : s === 5
                ? "The Aether Warden guards this outpost—defeat it to claim extra XP and unlock the Boss Sanctum!"
                : undefined,
        objects: isBoss ? buildBossLevelObjects(world) : buildStandardLevelObjects(world, s),
      });
    }
  }
  return levels;
})();
