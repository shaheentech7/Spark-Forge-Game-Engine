import { SkyRealmsLevelDef, SkyRealmsSlotSummary, SkyRealmsWorldMeta } from "./types";

export const SKY_REALMS_WORLDS: SkyRealmsWorldMeta[] = [
  {
    worldIndex: 1,
    id: "sr_world_1",
    name: "Floating Meadow Islands",
    subtitle: "Emerald sky archipelagos, ancient windmills & the Sky Titan's citadel",
    themeColor: "#10b981",
    skyColor: "#38bdf8",
    fogColor: "#93c5fd",
    islandTopColor: "#22c55e",
    islandRockColor: "#64748b",
    levelsTotal: 8,
    implemented: true,
  },
  {
    worldIndex: 2,
    id: "sr_world_2",
    name: "Haunted Forest",
    subtitle: "Lantern-lit canopy bridges, spectral wisps & twilight hollows",
    themeColor: "#8b5cf6",
    skyColor: "#1e1b4b",
    fogColor: "#312e81",
    islandTopColor: "#065f46",
    islandRockColor: "#334155",
    levelsTotal: 8,
    implemented: false,
  },
  {
    worldIndex: 3,
    id: "sr_world_3",
    name: "Desert Temple",
    subtitle: "Sun-baked sandstone monoliths, sandstorms & solar gates",
    themeColor: "#f59e0b",
    skyColor: "#fb923c",
    fogColor: "#fdba74",
    islandTopColor: "#eab308",
    islandRockColor: "#92400e",
    levelsTotal: 8,
    implemented: false,
  },
  {
    worldIndex: 4,
    id: "sr_world_4",
    name: "Ice & Lava Volcano",
    subtitle: "Glacial spires colliding with molten obsidian calderas",
    themeColor: "#ef4444",
    skyColor: "#450a0a",
    fogColor: "#7f1d1d",
    islandTopColor: "#bae6fd",
    islandRockColor: "#1e293b",
    levelsTotal: 8,
    implemented: false,
  },
];

export const SKY_REALMS_WORLD1_LEVELS: SkyRealmsLevelDef[] = [
  // LEVEL 1: Parkour Intro
  {
    id: "sr_w1_l1",
    worldIndex: 1,
    levelIndex: 1,
    name: "Skyfall Landing",
    subtitle: "Leap across sunlit meadow islands to reach the Sky Portal",
    archetype: "parkour",
    parTimeSec: 45,
    isBoss: false,
    tutorialHint: "WASD Move · Mouse / Q-E Orbit · Space Jump & Double Jump · Hold Space to Glide · Shift Sprint",
    skyColor: "#38bdf8",
    fogColor: "#bae6fd",
    dayNightCycle: true,
    initialTimeOfDay: 11.5,
    objects: [
      // Start Island (z: 18 -> 6, w: 12, d: 12)
      { type: "island", x: 0, y: 0, z: 12, w: 12, h: 2.2, d: 12 },
      { type: "player", x: 0, y: 0, z: 15 },
      { type: "tree", x: -4.2, y: 0, z: 14 },
      { type: "tree", x: 4.3, y: 0, z: 9 },
      { type: "gem", x: 0, y: 0.7, z: 10 },
      { type: "gem", x: 0, y: 0.7, z: 7.5 },

      // Island 2 (gap 3m: z from 6 to 3 -> center z = -1, d=8 => z: 3 to -5)
      { type: "island", x: 0, y: 0.6, z: -1, w: 9, h: 2.2, d: 8 },
      { type: "gem", x: 0, y: 1.3, z: 0 },
      { type: "enemy_patrol", x: 0, y: 0.6, z: -2, range: 3 },
      { type: "rock", x: -3.2, y: 0.6, z: -3.2 },

      // Island 3 (gap 3m: z from -5 to -8 -> center z=-13, d=10 => -8 to -18)
      { type: "island", x: 0, y: 1.2, z: -13, w: 10, h: 2.2, d: 10 },
      { type: "checkpoint", x: 0, y: 1.2, z: -10 },
      { type: "bounce_pad", x: 0, y: 1.2, z: -15.5 },
      { type: "gem", x: -2.8, y: 1.9, z: -13 },
      { type: "gem", x: 2.8, y: 1.9, z: -13 },

      // High Summit Island (reached easily from bounce pad or double jump, gap 3.5m -> -21.5 to -33.5)
      { type: "island", x: 0, y: 3.4, z: -27.5, w: 12, h: 2.6, d: 12 },
      { type: "tree", x: -4.2, y: 3.4, z: -29 },
      { type: "tree", x: 4.2, y: 3.4, z: -29 },
      { type: "gem", x: 0, y: 4.1, z: -24 },
      { type: "portal", x: 0, y: 3.4, z: -31 },
    ],
  },

  // LEVEL 2: Gem Exploration
  {
    id: "sr_w1_l2",
    worldIndex: 1,
    levelIndex: 2,
    name: "Emerald Archipelago",
    subtitle: "Explore 3 sky islands and collect 5 Sky Gems to awaken the Portal",
    archetype: "exploration",
    parTimeSec: 65,
    targetGems: 5,
    isBoss: false,
    tutorialHint: "Collect at least 5 Sky Gems across the islands to open the Portal! Follow the Compass.",
    skyColor: "#60a5fa",
    fogColor: "#dbeafe",
    dayNightCycle: true,
    initialTimeOfDay: 14.5,
    objects: [
      // Central Hub Island (-8..8, -8..8)
      { type: "island", x: 0, y: 0, z: 0, w: 16, h: 2.5, d: 16 },
      { type: "player", x: 0, y: 0, z: 5.5 },
      { type: "water", x: -4, y: 0.04, z: 1, w: 4.5, h: 0.2, d: 4.5 },
      { type: "tree", x: 5.5, y: 0, z: 4.5 },
      { type: "checkpoint", x: 0, y: 0, z: -2 },
      { type: "gem", x: 0, y: 0.7, z: 1.5 },

      // West Gem Island (x: -11 -> -19, gap 3m)
      { type: "island", x: -15, y: 0.6, z: 0, w: 8, h: 2.2, d: 9 },
      { type: "gem", x: -15, y: 1.3, z: -2 },
      { type: "gem", x: -15, y: 1.3, z: 2 },
      { type: "enemy_patrol", x: -15, y: 0.6, z: 0, range: 2.6 },

      // East Gem Island (x: 11 -> 19, gap 3m)
      { type: "island", x: 15, y: 0.8, z: 0, w: 8, h: 2.2, d: 9 },
      { type: "gem", x: 15, y: 1.5, z: -2 },
      { type: "gem", x: 15, y: 1.5, z: 2 },
      { type: "powerup_glide", x: 13, y: 1.5, z: 0 },
      { type: "tree", x: 17, y: 0.8, z: -2.5 },

      // North Sanctum Island (z: -11 -> -23, gap 3m)
      { type: "island", x: 0, y: 1.4, z: -17, w: 12, h: 2.5, d: 12 },
      { type: "gem", x: -3, y: 2.1, z: -15 },
      { type: "gem", x: 3, y: 2.1, z: -15 },
      { type: "enemy_chaser", x: 0, y: 1.4, z: -17, range: 4 },
      { type: "portal", x: 0, y: 1.4, z: -21 },
    ],
  },

  // LEVEL 3: Sunlit Sky Maze
  {
    id: "sr_w1_l3",
    worldIndex: 1,
    levelIndex: 3,
    name: "Hedgekeeper's Maze",
    subtitle: "Find the Sun Key inside the garden labyrinth to unlock the Exit Gate",
    archetype: "maze",
    parTimeSec: 70,
    isBoss: false,
    tutorialHint: "Navigate the 2-tile-wide corridors, grab the Gold Key, and unlock the Sanctum Gate!",
    skyColor: "#38bdf8",
    fogColor: "#bae6fd",
    dayNightCycle: true,
    initialTimeOfDay: 16.0,
    objects: [
      // Huge Base Island (w: 32, d: 32 -> x: -16..16, z: -16..16)
      { type: "island", x: 0, y: 0, z: 0, w: 32, h: 2.6, d: 32 },
      { type: "player", x: 0, y: 0, z: 12 },

      // Outer Maze Borders + Wide Interior Walls (>= 4.5m corridors)
      { type: "ruin_pillar", x: -15, y: 0, z: 0, w: 1.6, h: 3.4, d: 30 },
      { type: "ruin_pillar", x: 15, y: 0, z: 0, w: 1.6, h: 3.4, d: 30 },
      { type: "ruin_pillar", x: 0, y: 0, z: 15, w: 30, h: 3.4, d: 1.6 },
      { type: "ruin_pillar", x: 0, y: 0, z: -15, w: 30, h: 3.4, d: 1.6 },

      // Interior Maze Hedges (clear wide lanes)
      { type: "ruin_pillar", x: -6, y: 0, z: 7, w: 12, h: 3.0, d: 1.8 },
      { type: "ruin_pillar", x: 6, y: 0, z: 1, w: 12, h: 3.0, d: 1.8 },
      { type: "ruin_pillar", x: -6, y: 0, z: -5, w: 12, h: 3.0, d: 1.8 },
      // Corridor gate walls flanking the locked door at x=0, z=-9.5
      { type: "ruin_pillar", x: -9, y: 0, z: -10, w: 12, h: 3.4, d: 1.8 },
      { type: "ruin_pillar", x: 9, y: 0, z: -10, w: 12, h: 3.4, d: 1.8 },
      { type: "door", x: 0, y: 0, z: -10, w: 6, h: 3.4, d: 1.8, linkId: "maze_gate" },

      { type: "key", x: -11, y: 0.7, z: -1.5, linkId: "maze_gate" },
      { type: "powerup_speed", x: 11, y: 0.7, z: 10 },
      { type: "gem", x: -11, y: 0.7, z: 11 },
      { type: "gem", x: 11, y: 0.7, z: -2 },
      { type: "gem", x: 0, y: 0.7, z: 4 },
      { type: "gem", x: 0, y: 0.7, z: -7 },
      { type: "enemy_patrol", x: 0, y: 0, z: 4, range: 5 },
      { type: "enemy_patrol", x: 4, y: 0, z: -2.5, range: 4.5 },
      { type: "heart", x: 11, y: 0.7, z: -7.5 },
      { type: "portal", x: 0, y: 0, z: -13 },
    ],
  },

  // LEVEL 4: BOSS 1 — Storm Golem
  {
    id: "sr_w1_l4_boss",
    worldIndex: 1,
    levelIndex: 4,
    name: "Storm Golem",
    subtitle: "Boss Island: Leap onto the Storm Golem's core to shatter its armor!",
    archetype: "boss",
    parTimeSec: 75,
    isBoss: true,
    tutorialHint: "Jump above the Storm Golem and stomp down onto its glowing crystal head!",
    skyColor: "#1e3a8a",
    fogColor: "#60a5fa",
    dayNightCycle: false,
    initialTimeOfDay: 18.0,
    objects: [
      // Main Circular/Square Arena (26x26)
      { type: "island", x: 0, y: 0, z: 0, w: 26, h: 3.0, d: 26 },
      { type: "player", x: 0, y: 0, z: 10 },
      { type: "bounce_pad", x: -9, y: 0, z: 0 },
      { type: "bounce_pad", x: 9, y: 0, z: 0 },
      { type: "bounce_pad", x: 0, y: 0, z: -9 },
      { type: "ruin_pillar", x: -10, y: 0, z: -10, w: 2, h: 3.5, d: 2 },
      { type: "ruin_pillar", x: 10, y: 0, z: -10, w: 2, h: 3.5, d: 2 },
      { type: "ruin_pillar", x: -10, y: 0, z: 10, w: 2, h: 3.5, d: 2 },
      { type: "ruin_pillar", x: 10, y: 0, z: 10, w: 2, h: 3.5, d: 2 },
      { type: "heart", x: -9, y: 0.7, z: 9 },
      { type: "heart", x: 9, y: 0.7, z: 9 },
      { type: "powerup_shield", x: -9, y: 0.7, z: -9 },
      { type: "gem", x: -5, y: 0.7, z: 5 },
      { type: "gem", x: 5, y: 0.7, z: 5 },
      { type: "gem", x: 0, y: 3.2, z: 0 },
      { type: "boss", x: 0, y: 0, z: -3, bossKind: "storm_golem", hp: 10 },
      { type: "portal", x: 0, y: 0, z: -11 },
    ],
  },

  // LEVEL 5: Timed Race — Zephyr Sprint
  {
    id: "sr_w1_l5",
    worldIndex: 1,
    levelIndex: 5,
    name: "Zephyr Sprint",
    subtitle: "Beat the 55-second sky clock across spinning blades and moving bridges!",
    archetype: "timed_race",
    parTimeSec: 42,
    timeLimitSec: 55,
    isBoss: false,
    tutorialHint: "Hold Shift to Sprint across bridges and beat the 55-second race timer!",
    skyColor: "#fb923c",
    fogColor: "#fed7aa",
    dayNightCycle: true,
    initialTimeOfDay: 17.2,
    objects: [
      { type: "island", x: 0, y: 0, z: 22, w: 10, h: 2.2, d: 10 },
      { type: "player", x: 0, y: 0, z: 24.5 },
      { type: "powerup_speed", x: 0, y: 0.7, z: 20 },

      // Bridge 1 (z: 17 -> 5)
      { type: "island", x: 0, y: 0.2, z: 10.5, w: 6, h: 1.5, d: 11 },
      { type: "rotating_blade", x: 0, y: 0.2, z: 11, w: 4.5 },
      { type: "gem", x: 0, y: 0.9, z: 7 },

      // Moving Ferry 1 (z: 4 -> -4)
      { type: "moving_platform", x: 0, y: 0.6, z: 0, w: 5.5, h: 0.8, d: 5.5, range: 4.5, axis: "x" },
      { type: "gem", x: 0, y: 1.5, z: 0 },

      // Checkpoint Island (z: -5 -> -15)
      { type: "island", x: 0, y: 1.0, z: -10, w: 9, h: 2.0, d: 10 },
      { type: "checkpoint", x: 0, y: 1.0, z: -7 },
      { type: "rotating_blade", x: 0, y: 1.0, z: -11, w: 5.0 },
      { type: "bounce_pad", x: 0, y: 1.0, z: -13.5 },

      // Finish Sky Island (z: -18 -> -30)
      { type: "island", x: 0, y: 3.0, z: -24, w: 10, h: 2.4, d: 12 },
      { type: "gem", x: -2.5, y: 3.7, z: -21 },
      { type: "gem", x: 2.5, y: 3.7, z: -21 },
      { type: "portal", x: 0, y: 3.0, z: -28 },
    ],
  },

  // LEVEL 6: Puzzle — Skybridge Lock
  {
    id: "sr_w1_l6",
    worldIndex: 1,
    levelIndex: 6,
    name: "Skybridge Lock",
    subtitle: "Activate the Runic Switch, ride sky lifts & open twin temple gates",
    archetype: "puzzle",
    parTimeSec: 75,
    isBoss: false,
    tutorialHint: "Step on the Cyan Switch on the West Tower to lower the East Bridge Gate!",
    skyColor: "#0284c7",
    fogColor: "#bae6fd",
    dayNightCycle: true,
    initialTimeOfDay: 13.0,
    objects: [
      // Start Island (0,0,14)
      { type: "island", x: 0, y: 0, z: 14, w: 12, h: 2.4, d: 10 },
      { type: "player", x: 0, y: 0, z: 16.5 },
      { type: "gem", x: 0, y: 0.7, z: 12 },

      // West Switch Tower (gap 3m west)
      { type: "island", x: -11, y: 0.8, z: 14, w: 8, h: 2.2, d: 8 },
      { type: "switch", x: -11, y: 0.8, z: 14, linkId: "puz_gate_1" },
      { type: "gem", x: -11, y: 1.5, z: 11.5 },

      // Center Corridor Island (z: 7 -> -5) with Locked Gate 1
      { type: "island", x: 0, y: 0.4, z: 1, w: 10, h: 2.2, d: 12 },
      { type: "ruin_pillar", x: -3.5, y: 0.4, z: 1, w: 3, h: 3.4, d: 1.8 },
      { type: "ruin_pillar", x: 3.5, y: 0.4, z: 1, w: 3, h: 3.4, d: 1.8 },
      { type: "door", x: 0, y: 0.4, z: 1, w: 4, h: 3.4, d: 1.8, linkId: "puz_gate_1" },
      { type: "checkpoint", x: 0, y: 0.4, z: -2.5 },

      // East Key Island via moving platform
      { type: "moving_platform", x: 8.5, y: 0.8, z: -2, w: 5, h: 0.8, d: 5, range: 3.2, axis: "x" },
      { type: "island", x: 16, y: 1.0, z: -2, w: 8, h: 2.2, d: 8 },
      { type: "key", x: 16, y: 1.7, z: -2, linkId: "puz_gate_2" },
      { type: "gem", x: 16, y: 1.7, z: -4.5 },

      // Falling Tiles Bonus Bridge to Sanctum (z: -6 -> -12)
      { type: "falling_tile", x: 0, y: 0.6, z: -7.5, w: 4.5, h: 0.7, d: 4.5 },
      { type: "gem", x: 0, y: 1.3, z: -7.5 },

      // Sanctum Island with Locked Gate 2
      { type: "island", x: 0, y: 1.0, z: -17, w: 12, h: 2.4, d: 12 },
      { type: "ruin_pillar", x: -4.2, y: 1.0, z: -13, w: 3.5, h: 3.4, d: 1.8 },
      { type: "ruin_pillar", x: 4.2, y: 1.0, z: -13, w: 3.5, h: 3.4, d: 1.8 },
      { type: "door", x: 0, y: 1.0, z: -13, w: 4.8, h: 3.4, d: 1.8, linkId: "puz_gate_2" },
      { type: "gem", x: 0, y: 1.7, z: -17 },
      { type: "portal", x: 0, y: 1.0, z: -20.5 },
    ],
  },

  // LEVEL 7: Gauntlet — Tempest Crossing
  {
    id: "sr_w1_l7",
    worldIndex: 1,
    levelIndex: 7,
    name: "Tempest Crossing",
    subtitle: "Dodge shooter pylons, crumbling tiles, and magma vents",
    archetype: "parkour",
    parTimeSec: 72,
    isBoss: false,
    skyColor: "#4f46e5",
    fogColor: "#818cf8",
    dayNightCycle: true,
    initialTimeOfDay: 19.2,
    objects: [
      { type: "island", x: 0, y: 0, z: 20, w: 10, h: 2.2, d: 10 },
      { type: "player", x: 0, y: 0, z: 23 },
      { type: "powerup_glide", x: 0, y: 0.7, z: 18 },

      // Falling Tiles Hop
      { type: "falling_tile", x: 0, y: 0.4, z: 12, w: 4.5, h: 0.8, d: 4.5 },
      { type: "falling_tile", x: 0, y: 0.8, z: 6.5, w: 4.5, h: 0.8, d: 4.5 },
      { type: "gem", x: 0, y: 1.5, z: 6.5 },

      // Combat Plaza
      { type: "island", x: 0, y: 1.0, z: -3, w: 14, h: 2.4, d: 12 },
      { type: "lava", x: -4.5, y: 1.03, z: -3, w: 3.2, h: 0.2, d: 5 },
      { type: "enemy_shooter", x: 4.5, y: 1.0, z: -4, interval: 2.2 },
      { type: "enemy_chaser", x: 0, y: 1.0, z: -2, range: 4.5 },
      { type: "checkpoint", x: 0, y: 1.0, z: -7 },
      { type: "heart", x: 4.5, y: 1.7, z: 0.5 },

      // Moving Platform + Blades
      { type: "moving_platform", x: 0, y: 1.6, z: -13.5, w: 5.5, h: 0.8, d: 5.5, range: 4.5, axis: "x" },
      { type: "gem", x: 0, y: 2.4, z: -13.5 },

      // Upper Spire
      { type: "island", x: 0, y: 2.2, z: -23, w: 12, h: 2.6, d: 11 },
      { type: "rotating_blade", x: 0, y: 2.2, z: -21, w: 5.0 },
      { type: "gem", x: -3, y: 2.9, z: -25 },
      { type: "gem", x: 3, y: 2.9, z: -25 },
      { type: "portal", x: 0, y: 2.2, z: -26.5 },
    ],
  },

  // LEVEL 8: FINAL WORLD 1 BOSS — Sky Titan Citadel
  {
    id: "sr_w1_l8_boss",
    worldIndex: 1,
    levelIndex: 8,
    name: "Sky Titan Citadel",
    subtitle: "World 1 Finale: Topple the mighty Sky Titan to unlock the horizon!",
    archetype: "boss",
    parTimeSec: 90,
    isBoss: true,
    tutorialHint: "Use the corner Bounce Pads & Glide to stomp the Sky Titan's radiant crown!",
    skyColor: "#312e81",
    fogColor: "#7c3aed",
    dayNightCycle: true,
    initialTimeOfDay: 20.5,
    objects: [
      { type: "island", x: 0, y: 0, z: 0, w: 30, h: 3.2, d: 30 },
      { type: "player", x: 0, y: 0, z: 12 },

      // Raised Corner Platforms
      { type: "island", x: -11, y: 2.2, z: -11, w: 6, h: 2.2, d: 6 },
      { type: "island", x: 11, y: 2.2, z: -11, w: 6, h: 2.2, d: 6 },
      { type: "bounce_pad", x: -7, y: 0, z: -7 },
      { type: "bounce_pad", x: 7, y: 0, z: -7 },
      { type: "bounce_pad", x: -11, y: 0, z: 8 },
      { type: "bounce_pad", x: 11, y: 0, z: 8 },

      { type: "heart", x: -11, y: 2.9, z: -11 },
      { type: "heart", x: 11, y: 2.9, z: -11 },
      { type: "powerup_shield", x: -11, y: 0.7, z: 11 },
      { type: "powerup_speed", x: 11, y: 0.7, z: 11 },
      { type: "gem", x: -6, y: 0.7, z: 4 },
      { type: "gem", x: 6, y: 0.7, z: 4 },
      { type: "gem", x: 0, y: 3.6, z: 0 },

      { type: "boss", x: 0, y: 0, z: -4, bossKind: "sky_titan", hp: 16 },
      { type: "portal", x: 0, y: 0, z: -13 },
    ],
  },
];

// Full 32-level metadata table across 4 worlds × 8 levels
const FUTURE_WORLD_ISLAND_NAMES: Record<number, Array<{ name: string; archetype: SkyRealmsLevelDef["archetype"] }>> = {
  2: [
    { name: "Lantern Canopy", archetype: "parkour" },
    { name: "Wisp Hollow", archetype: "exploration" },
    { name: "Thornwood Labyrinth", archetype: "maze" },
    { name: "Duskbark Golem", archetype: "boss" },
    { name: "Owlflight Run", archetype: "timed_race" },
    { name: "Moonstone Gates", archetype: "puzzle" },
    { name: "Mist Gorge", archetype: "parkour" },
    { name: "Phantom Sovereign", archetype: "boss" },
  ],
  3: [
    { name: "Sandstone Steps", archetype: "parkour" },
    { name: "Oasis Mirrors", archetype: "exploration" },
    { name: "Scarab Catacombs", archetype: "maze" },
    { name: "Solar Sentinel", archetype: "boss" },
    { name: "Dune Gust Race", archetype: "timed_race" },
    { name: "Obelisk Locks", archetype: "puzzle" },
    { name: "Sunken Aqueduct", archetype: "parkour" },
    { name: "Sunforge Colossus", archetype: "boss" },
  ],
  4: [
    { name: "Frostbridge Spires", archetype: "parkour" },
    { name: "Glacier Basin", archetype: "exploration" },
    { name: "Cinder Ice Vault", archetype: "maze" },
    { name: "Magma Yeti", archetype: "boss" },
    { name: "Avalanche Dash", archetype: "timed_race" },
    { name: "Thermal Valves", archetype: "puzzle" },
    { name: "Caldera Crossing", archetype: "parkour" },
    { name: "Infernal Sky Wyrm", archetype: "boss" },
  ],
};

export const SKY_REALMS_ALL_32_SLOTS: SkyRealmsSlotSummary[] = SKY_REALMS_WORLDS.flatMap<SkyRealmsSlotSummary>((w) => {
  if (w.worldIndex === 1) {
    return SKY_REALMS_WORLD1_LEVELS.map((lvl) => ({
      id: lvl.id,
      worldIndex: w.worldIndex,
      levelIndex: lvl.levelIndex,
      name: lvl.name,
      archetype: lvl.archetype,
      isBoss: lvl.isBoss,
      implemented: true,
    }));
  }
  const list = FUTURE_WORLD_ISLAND_NAMES[w.worldIndex] ?? [];
  return Array.from({ length: 8 }, (_, i) => {
    const levelIndex = i + 1;
    const item = list[i];
    return {
      id: `sr_w${w.worldIndex}_l${levelIndex}`,
      worldIndex: w.worldIndex,
      levelIndex,
      name: item?.name ?? `${w.name} ${levelIndex}`,
      archetype: item?.archetype ?? (levelIndex === 4 || levelIndex === 8 ? "boss" : "parkour"),
      isBoss: levelIndex === 4 || levelIndex === 8,
      implemented: false,
    };
  });
});
