import { SparkQuestLevelDef, SparkQuestSlotSummary, SparkQuestWorldMeta } from "./types";

export const SPARK_QUEST_WORLDS: SparkQuestWorldMeta[] = [
  {
    worldIndex: 1,
    id: "world_1",
    name: "Green Meadow",
    subtitle: "Sunlit hills, crystal springs & the Slime King's mossy keep",
    themeColor: "#10b981",
    skyTop: "#0f2e4a",
    skyBottom: "#38bdf8",
    groundColor: "#16a34a",
    stoneColor: "#475569",
    levelsTotal: 10,
    implemented: true,
  },
  {
    worldIndex: 2,
    id: "world_2",
    name: "Dark Cave",
    subtitle: "Bioluminescent caverns, minecart rails & shadow bats",
    themeColor: "#6366f1",
    skyTop: "#090a18",
    skyBottom: "#1e1b4b",
    groundColor: "#4338ca",
    stoneColor: "#312e81",
    levelsTotal: 10,
    implemented: false,
  },
  {
    worldIndex: 3,
    id: "world_3",
    name: "Desert Ruins",
    subtitle: "Shifting sandstone temples, wind currents & scarab golems",
    themeColor: "#f59e0b",
    skyTop: "#451a03",
    skyBottom: "#fb923c",
    groundColor: "#d97706",
    stoneColor: "#92400e",
    levelsTotal: 10,
    implemented: false,
  },
  {
    worldIndex: 4,
    id: "world_4",
    name: "Frozen Peaks",
    subtitle: "Glacial ridges, slick ice bridges & crystal blizzards",
    themeColor: "#06b6d4",
    skyTop: "#082f49",
    skyBottom: "#bae6fd",
    groundColor: "#0284c7",
    stoneColor: "#334155",
    levelsTotal: 10,
    implemented: false,
  },
  {
    worldIndex: 5,
    id: "world_5",
    name: "Lava Castle",
    subtitle: "Obsidian battlements, magma vents & the Crystal Dragon",
    themeColor: "#ef4444",
    skyTop: "#1f0809",
    skyBottom: "#7f1d1d",
    groundColor: "#dc2626",
    stoneColor: "#1e293b",
    levelsTotal: 10,
    implemented: false,
  },
];

interface GridOps {
  pit: (startCol: number, width: number) => void;
  spikes: (startCol: number, width: number) => void;
  plat: (row: number, startCol: number, width: number, ch?: string) => void;
  fill: (col: number, fromRow: number, toRow: number, ch?: string) => void;
}

// Build a clean 14-row tile grid of exact width `cols` (40px per tile => 4400-5800 px wide)
function buildLevelGrid(cols: number, paint: (ops: GridOps) => void): string[] {
  const rows = 14;
  const grid: string[][] = Array.from({ length: rows }, (_, r) =>
    Array.from({ length: cols }, () => (r >= 12 ? "#" : ".")),
  );

  const ops: GridOps = {
    pit(startCol, width) {
      for (let c = startCol; c < startCol + width && c < cols; c++) {
        if (c < 0) continue;
        grid[12][c] = ".";
        grid[13][c] = ".";
      }
    },
    spikes(startCol, width) {
      for (let c = startCol; c < startCol + width && c < cols; c++) {
        if (c < 0) continue;
        grid[12][c] = "^";
        grid[13][c] = "#";
      }
    },
    plat(row, startCol, width, ch = "#") {
      if (row < 0 || row >= rows) return;
      for (let c = startCol; c < startCol + width && c < cols; c++) {
        if (c < 0) continue;
        grid[row][c] = ch;
      }
    },
    fill(col, fromRow, toRow, ch = "=") {
      if (col < 0 || col >= cols) return;
      for (let r = Math.max(0, fromRow); r <= Math.min(rows - 1, toRow); r++) {
        grid[r][col] = ch;
      }
    },
  };

  paint(ops);
  return grid.map((r) => r.join(""));
}

export const SPARK_QUEST_WORLD1_LEVELS: SparkQuestLevelDef[] = [
  // LEVEL 1: Sunny Trail (120 cols = 4800 px)
  {
    id: "w1_l1",
    worldIndex: 1,
    levelIndex: 1,
    name: "Sunny Trail",
    subtitle: "First steps across Crystal Meadow",
    parTimeSec: 65,
    isBoss: false,
    tutorialHint: "Move with A / D or Arrow Keys · Press Space or W to Jump! Press F3 for camera & player coordinates.",
    tileSize: 40,
    tileRows: buildLevelGrid(120, ({ pit, plat }) => {
      plat(10, 7, 4);
      plat(8, 13, 4);
      pit(19, 2);
      plat(10, 29, 4);
      plat(7, 35, 4);
      pit(40, 2);
      plat(10, 46, 5);
      plat(5, 54, 5);
      pit(63, 3);
      plat(9, 72, 4);
      plat(7, 78, 4);
      pit(93, 2);
      plat(6, 100, 5);
      plat(9, 107, 4);
    }),
    objects: [
      { type: "player", col: 2, row: 11 },
      { type: "coin", col: 5, row: 11 },
      { type: "coin", col: 8, row: 9 },
      { type: "coin", col: 9, row: 9 },
      { type: "star", col: 15, row: 7 },
      { type: "slime", col: 24, row: 11, rangeCols: 3 },
      { type: "coin", col: 31, row: 9 },
      { type: "coin", col: 36, row: 6 },
      { type: "coin", col: 37, row: 6 },
      { type: "checkpoint", col: 44, row: 11 },
      { type: "slime", col: 48, row: 9, rangeCols: 2 },
      { type: "spring", col: 52, row: 11 },
      { type: "star", col: 56, row: 4 },
      { type: "coin", col: 64, row: 9 },
      { type: "slime", col: 70, row: 11, rangeCols: 3 },
      { type: "coin", col: 74, row: 8 },
      { type: "coin", col: 80, row: 6 },
      { type: "checkpoint", col: 85, row: 11 },
      { type: "slime", col: 89, row: 11, rangeCols: 3 },
      { type: "spring", col: 98, row: 11 },
      { type: "star", col: 102, row: 5 },
      { type: "coin", col: 108, row: 8 },
      { type: "coin", col: 109, row: 8 },
      { type: "slime", col: 112, row: 11, rangeCols: 2 },
      { type: "goal", col: 117, row: 11 },
    ],
  },

  // LEVEL 2: Double-Jump Hollow (125 cols = 5000 px)
  {
    id: "w1_l2",
    worldIndex: 1,
    levelIndex: 2,
    name: "Double-Jump Hollow",
    subtitle: "Reach the canopy ledges and hidden alcoves",
    parTimeSec: 72,
    isBoss: false,
    tutorialHint: "Jump across the canopy ledges, bounce on springs, and grab all 3 stars!",
    tileSize: 40,
    tileRows: buildLevelGrid(125, ({ pit, plat, fill }) => {
      plat(10, 5, 4);
      plat(7, 11, 4);
      pit(17, 2);
      plat(9, 22, 4, "=");
      plat(6, 28, 4);
      fill(35, 8, 10, "=");
      plat(7, 36, 4, "=");
      pit(41, 2);
      plat(10, 48, 4);
      plat(7, 54, 4);
      plat(5, 60, 5);
      pit(67, 3);
      plat(10, 72, 4);
      plat(8, 78, 4, "=");
      pit(88, 2);
      plat(10, 94, 4);
      plat(7, 100, 4);
      plat(5, 106, 5, "=");
      pit(113, 2);
    }),
    objects: [
      { type: "player", col: 2, row: 11 },
      { type: "coin", col: 6, row: 9 },
      { type: "coin", col: 7, row: 9 },
      { type: "star", col: 13, row: 6 },
      { type: "slime", col: 20, row: 11, rangeCols: 3 },
      { type: "coin", col: 24, row: 8 },
      { type: "bat", col: 30, row: 4, rangeCols: 3 },
      { type: "heart", col: 38, row: 6 },
      { type: "checkpoint", col: 44, row: 11 },
      { type: "slime", col: 50, row: 11, rangeCols: 3 },
      { type: "spring", col: 58, row: 11 },
      { type: "star", col: 62, row: 4 },
      { type: "coin", col: 74, row: 9 },
      { type: "slime", col: 78, row: 11, rangeCols: 3 },
      { type: "coin", col: 80, row: 7 },
      { type: "checkpoint", col: 85, row: 11 },
      { type: "slime", col: 91, row: 11, rangeCols: 2 },
      { type: "spring", col: 98, row: 11 },
      { type: "star", col: 108, row: 4 },
      { type: "slime", col: 116, row: 11, rangeCols: 3 },
      { type: "coin", col: 118, row: 11 },
      { type: "goal", col: 122, row: 11 },
    ],
  },

  // LEVEL 3: Springbrook Crossing (130 cols = 5200 px)
  {
    id: "w1_l3",
    worldIndex: 1,
    levelIndex: 3,
    name: "Springbrook Crossing",
    subtitle: "Bounce over spikes, smash crates & unlock the meadow gate",
    parTimeSec: 80,
    isBoss: false,
    tutorialHint: "Grab the Gold Key to unlock the Meadow Gate! Bounce on springs to clear spike beds.",
    tileSize: 40,
    tileRows: buildLevelGrid(130, ({ spikes, plat }) => {
      plat(10, 6, 3);
      spikes(11, 3);
      plat(7, 15, 4);
      plat(5, 21, 4, "=");
      plat(9, 27, 4, "B");
      spikes(33, 3);
      plat(8, 39, 4, "=");
      plat(10, 48, 4);
      plat(6, 55, 5);
      plat(9, 64, 3, "="); // Step ledge before door at col 68
      spikes(72, 3);
      plat(7, 74, 4);
      plat(10, 82, 4, "B");
      plat(8, 92, 4);
      spikes(98, 3);
      plat(7, 104, 4, "=");
      plat(5, 111, 5);
      spikes(118, 2);
    }),
    objects: [
      { type: "player", col: 2, row: 11 },
      { type: "coin", col: 7, row: 9 },
      { type: "spring", col: 9, row: 11 },
      { type: "bat", col: 17, row: 5, rangeCols: 3 },
      { type: "star", col: 23, row: 4 },
      { type: "powerup_magnet", col: 29, row: 8 },
      { type: "spring", col: 31, row: 11 },
      { type: "slime", col: 42, row: 11, rangeCols: 3 },
      { type: "checkpoint", col: 46, row: 11 },
      { type: "coin", col: 50, row: 9 },
      { type: "key", col: 57, row: 5, linkId: "gate1" },
      { type: "door", col: 68, row: 11, linkId: "gate1" },
      { type: "spring", col: 70, row: 11 },
      { type: "star", col: 76, row: 6 },
      { type: "coin", col: 83, row: 9 },
      { type: "checkpoint", col: 88, row: 11 },
      { type: "slime", col: 93, row: 11, rangeCols: 3 },
      { type: "spring", col: 96, row: 11 },
      { type: "bat", col: 106, row: 5, rangeCols: 3 },
      { type: "star", col: 113, row: 4 },
      { type: "slime", col: 122, row: 11, rangeCols: 3 },
      { type: "goal", col: 127, row: 11 },
    ],
  },

  // LEVEL 4: Skybridge Ruins (135 cols = 5400 px)
  {
    id: "w1_l4",
    worldIndex: 1,
    levelIndex: 4,
    name: "Skybridge Ruins",
    subtitle: "Ride floating stone ferries and dodge tumbling boulders",
    parTimeSec: 85,
    isBoss: false,
    tileSize: 40,
    tileRows: buildLevelGrid(135, ({ pit, plat }) => {
      plat(10, 5, 3);
      pit(10, 6);
      plat(8, 19, 4);
      plat(5, 25, 4, "=");
      pit(31, 7);
      plat(10, 40, 4);
      plat(9, 50, 4);
      pit(56, 6);
      plat(7, 66, 4, "=");
      plat(5, 76, 6, "=");
      plat(9, 88, 3); // Step ledge before door at col 92
      pit(96, 6);
      plat(8, 106, 4);
      plat(5, 114, 5, "=");
      pit(121, 5);
    }),
    objects: [
      { type: "player", col: 2, row: 11 },
      { type: "coin", col: 6, row: 9 },
      { type: "moving_platform", col: 10, row: 11, rangeCols: 3, axis: "x" },
      { type: "falling_rock", col: 21, row: 2, interval: 2.5 },
      { type: "star", col: 27, row: 4 },
      { type: "powerup_shield", col: 29, row: 11 },
      { type: "moving_platform", col: 32, row: 11, rangeCols: 4, axis: "x" },
      { type: "checkpoint", col: 44, row: 11 },
      { type: "bat", col: 52, row: 6, rangeCols: 3 },
      { type: "moving_platform", col: 57, row: 11, rangeCols: 3, axis: "x" },
      { type: "spring", col: 64, row: 11 },
      { type: "falling_rock", col: 70, row: 2, interval: 2.4 },
      { type: "switch", col: 79, row: 4, linkId: "ruin_door" },
      { type: "star", col: 77, row: 4 },
      { type: "door", col: 92, row: 11, linkId: "ruin_door" },
      { type: "checkpoint", col: 94, row: 11 },
      { type: "moving_platform", col: 97, row: 11, rangeCols: 3, axis: "x" },
      { type: "coin", col: 108, row: 7 },
      { type: "spring", col: 111, row: 11 },
      { type: "star", col: 116, row: 4 },
      { type: "moving_platform", col: 121, row: 11, rangeCols: 3, axis: "x" },
      { type: "coin", col: 129, row: 11 },
      { type: "goal", col: 132, row: 11 },
    ],
  },

  // LEVEL 5: BOSS 1 — Moss Guardian (110 cols = 4400 px)
  {
    id: "w1_l5_boss",
    worldIndex: 1,
    levelIndex: 5,
    name: "Moss Guardian",
    subtitle: "Approach the ancient glade and stomp the Moss Guardian!",
    parTimeSec: 90,
    isBoss: true,
    tutorialHint: "Fight through the mossy approach to reach the arena — stomp the Moss Guardian's glowing crown!",
    tileSize: 40,
    tileRows: buildLevelGrid(110, ({ pit, spikes, plat }) => {
      plat(10, 7, 4);
      pit(14, 2);
      plat(8, 20, 4);
      plat(6, 27, 4);
      spikes(33, 2);
      plat(9, 41, 4);
      plat(6, 47, 5);
      pit(55, 3);
      plat(9, 62, 4);
      plat(10, 69, 4);
      // Boss Arena (cols 76..109)
      plat(9, 78, 4, "=");
      plat(6, 83, 4, "=");
      plat(4, 89, 7, "=");
      plat(6, 98, 4, "=");
      plat(9, 103, 4, "=");
    }),
    objects: [
      { type: "player", col: 2, row: 11 },
      { type: "coin", col: 9, row: 9 },
      { type: "slime", col: 18, row: 11, rangeCols: 3 },
      { type: "coin", col: 22, row: 7 },
      { type: "spring", col: 31, row: 11 },
      { type: "checkpoint", col: 38, row: 11 },
      { type: "slime", col: 44, row: 11, rangeCols: 3 },
      { type: "star", col: 49, row: 5 },
      { type: "coin", col: 56, row: 9 },
      { type: "bat", col: 64, row: 6, rangeCols: 3 },
      { type: "checkpoint", col: 74, row: 11 },
      // Boss Arena objects
      { type: "spring", col: 80, row: 11 },
      { type: "powerup_speed", col: 84, row: 5 },
      { type: "heart", col: 91, row: 3 },
      { type: "star", col: 93, row: 3 },
      { type: "coin", col: 87, row: 11 },
      { type: "coin", col: 98, row: 11 },
      { type: "spring", col: 101, row: 11 },
      { type: "star", col: 105, row: 8 },
      { type: "boss", col: 93, row: 10, rangeCols: 11, bossKind: "moss_guardian", hp: 10 },
      { type: "goal", col: 107, row: 11 },
    ],
  },

  // LEVEL 6: Bramble Watch (135 cols = 5400 px)
  {
    id: "w1_l6",
    worldIndex: 1,
    levelIndex: 6,
    name: "Bramble Watch",
    subtitle: "Outmaneuver crystal turrets and swift meadow chasers",
    parTimeSec: 88,
    isBoss: false,
    tileSize: 40,
    tileRows: buildLevelGrid(135, ({ spikes, plat }) => {
      plat(10, 5, 4);
      spikes(11, 3);
      plat(8, 16, 4);
      plat(5, 22, 5, "=");
      plat(9, 29, 4, "B");
      plat(7, 37, 4, "=");
      spikes(43, 2);
      plat(9, 50, 4);
      plat(6, 58, 4, "=");
      plat(8, 66, 5);
      spikes(74, 3);
      plat(7, 79, 4, "=");
      plat(10, 86, 4);
      plat(6, 95, 5, "=");
      spikes(104, 3);
      plat(9, 109, 4);
      plat(5, 116, 5);
      spikes(123, 2);
    }),
    objects: [
      { type: "player", col: 2, row: 11 },
      { type: "coin", col: 7, row: 9 },
      { type: "spring", col: 9, row: 11 },
      { type: "chaser", col: 19, row: 11, rangeCols: 4 },
      { type: "star", col: 24, row: 4 },
      { type: "turret", col: 39, row: 6, interval: 2.2 },
      { type: "checkpoint", col: 47, row: 11 },
      { type: "powerup_jump", col: 52, row: 8 },
      { type: "bat", col: 62, row: 5, rangeCols: 3 },
      { type: "star", col: 68, row: 7 },
      { type: "spring", col: 72, row: 11 },
      { type: "turret", col: 81, row: 6, interval: 2.0 },
      { type: "checkpoint", col: 92, row: 11 },
      { type: "chaser", col: 98, row: 11, rangeCols: 4 },
      { type: "spring", col: 102, row: 11 },
      { type: "coin", col: 111, row: 8 },
      { type: "star", col: 118, row: 4 },
      { type: "chaser", col: 127, row: 11, rangeCols: 3 },
      { type: "goal", col: 132, row: 11 },
    ],
  },

  // LEVEL 7: Windmill Tunnels (140 cols = 5600 px)
  {
    id: "w1_l7",
    worldIndex: 1,
    levelIndex: 7,
    name: "Windmill Tunnels",
    subtitle: "Unlock twin vaults beneath the old stone mill",
    parTimeSec: 95,
    isBoss: false,
    tileSize: 40,
    tileRows: buildLevelGrid(140, ({ spikes, pit, plat }) => {
      plat(10, 5, 4);
      plat(7, 12, 4, "=");
      pit(19, 2);
      plat(9, 25, 4);
      plat(6, 33, 6, "=");
      plat(9, 42, 3); // Step ledge before door A at col 46
      spikes(52, 3);
      plat(8, 58, 4, "B");
      plat(6, 68, 5);
      pit(76, 3);
      plat(9, 82, 4);
      plat(5, 86, 5, "=");
      plat(9, 94, 3); // Step ledge before door B at col 98
      spikes(106, 3);
      plat(8, 113, 4, "=");
      plat(5, 121, 5);
      pit(128, 2);
    }),
    objects: [
      { type: "player", col: 2, row: 11 },
      { type: "coin", col: 7, row: 9 },
      { type: "slime", col: 14, row: 11, rangeCols: 3 },
      { type: "coin", col: 27, row: 8 },
      { type: "spring", col: 30, row: 11 },
      { type: "star", col: 34, row: 5 },
      { type: "switch", col: 37, row: 5, linkId: "mill_a" },
      { type: "door", col: 46, row: 11, linkId: "mill_a" },
      { type: "checkpoint", col: 49, row: 11 },
      { type: "falling_rock", col: 60, row: 2, interval: 2.3 },
      { type: "powerup_magnet", col: 64, row: 11 },
      { type: "star", col: 70, row: 5 },
      { type: "bat", col: 78, row: 5, rangeCols: 3 },
      { type: "spring", col: 84, row: 11 },
      { type: "key", col: 88, row: 4, linkId: "mill_b" },
      { type: "door", col: 98, row: 11, linkId: "mill_b" },
      { type: "checkpoint", col: 101, row: 11 },
      { type: "chaser", col: 116, row: 11, rangeCols: 4 },
      { type: "spring", col: 119, row: 11 },
      { type: "star", col: 123, row: 4 },
      { type: "slime", col: 132, row: 11, rangeCols: 3 },
      { type: "goal", col: 137, row: 11 },
    ],
  },

  // LEVEL 8: Crystal Viaduct (140 cols = 5600 px)
  {
    id: "w1_l8",
    worldIndex: 1,
    levelIndex: 8,
    name: "Crystal Viaduct",
    subtitle: "High-altitude aqueducts over misty meadow chasms",
    parTimeSec: 95,
    isBoss: false,
    tileSize: 40,
    tileRows: buildLevelGrid(140, ({ pit, plat }) => {
      plat(10, 5, 4);
      pit(10, 6);
      plat(8, 19, 4);
      plat(5, 25, 5, "=");
      pit(32, 7);
      plat(10, 41, 4);
      plat(7, 50, 5);
      pit(57, 7);
      plat(9, 68, 4, "=");
      plat(5, 75, 5, "=");
      pit(82, 7);
      plat(10, 91, 4);
      pit(98, 7);
      plat(8, 108, 4);
      plat(5, 119, 5, "=");
      pit(126, 5);
    }),
    objects: [
      { type: "player", col: 2, row: 11 },
      { type: "coin", col: 6, row: 9 },
      { type: "moving_platform", col: 10, row: 11, rangeCols: 3, axis: "x" },
      { type: "bat", col: 21, row: 5, rangeCols: 3 },
      { type: "star", col: 27, row: 4 },
      { type: "moving_platform", col: 33, row: 11, rangeCols: 4, axis: "x" },
      { type: "powerup_speed", col: 43, row: 9 },
      { type: "checkpoint", col: 47, row: 11 },
      { type: "turret", col: 52, row: 6, interval: 2.0 },
      { type: "moving_platform", col: 58, row: 11, rangeCols: 4, axis: "x" },
      { type: "spring", col: 73, row: 11 },
      { type: "star", col: 77, row: 4 },
      { type: "moving_platform", col: 83, row: 11, rangeCols: 4, axis: "x" },
      { type: "checkpoint", col: 95, row: 11 },
      { type: "moving_platform", col: 99, row: 11, rangeCols: 4, axis: "x" },
      { type: "bat", col: 112, row: 5, rangeCols: 3 },
      { type: "spring", col: 116, row: 11 },
      { type: "star", col: 121, row: 4 },
      { type: "heart", col: 124, row: 11 },
      { type: "moving_platform", col: 126, row: 11, rangeCols: 3, axis: "x" },
      { type: "goal", col: 137, row: 11 },
    ],
  },

  // LEVEL 9: Citadel Approach (145 cols = 5800 px)
  {
    id: "w1_l9",
    worldIndex: 1,
    levelIndex: 9,
    name: "Citadel Approach",
    subtitle: "Storm the outer walls of the Slime King's crystal keep",
    parTimeSec: 105,
    isBoss: false,
    tileSize: 40,
    tileRows: buildLevelGrid(145, ({ spikes, pit, plat }) => {
      plat(10, 5, 3);
      spikes(10, 3);
      plat(7, 16, 4);
      plat(5, 25, 5, "=");
      plat(8, 33, 4, "B");
      pit(39, 3);
      plat(9, 44, 4);
      spikes(52, 3);
      plat(7, 58, 5, "=");
      plat(10, 68, 4);
      plat(6, 76, 6, "=");
      plat(9, 92, 3); // Step ledge before keep door at col 96
      spikes(102, 3);
      plat(8, 108, 4, "=");
      plat(5, 117, 5);
      pit(125, 3);
      plat(9, 130, 4);
    }),
    objects: [
      { type: "player", col: 2, row: 11 },
      { type: "spring", col: 8, row: 11 },
      { type: "bat", col: 18, row: 5, rangeCols: 3 },
      { type: "star", col: 27, row: 4 },
      { type: "chaser", col: 30, row: 11, rangeCols: 3 },
      { type: "falling_rock", col: 36, row: 2, interval: 2.2 },
      { type: "checkpoint", col: 48, row: 11 },
      { type: "spring", col: 50, row: 11 },
      { type: "turret", col: 60, row: 6, interval: 1.9 },
      { type: "powerup_shield", col: 70, row: 9 },
      { type: "star", col: 78, row: 5 },
      { type: "key", col: 85, row: 11, linkId: "keep_gate" },
      { type: "door", col: 96, row: 11, linkId: "keep_gate" },
      { type: "checkpoint", col: 99, row: 11 },
      { type: "slime", col: 110, row: 11, rangeCols: 3 },
      { type: "spring", col: 114, row: 11 },
      { type: "star", col: 119, row: 4 },
      { type: "bat", col: 126, row: 5, rangeCols: 3 },
      { type: "chaser", col: 134, row: 11, rangeCols: 4 },
      { type: "goal", col: 142, row: 11 },
    ],
  },

  // LEVEL 10: BOSS 2 — Crystal Slime King (115 cols = 4600 px)
  {
    id: "w1_l10_boss",
    worldIndex: 1,
    levelIndex: 10,
    name: "Crystal Slime King",
    subtitle: "World 1 Finale: Storm the keep & defeat the Crystal Slime King!",
    parTimeSec: 110,
    isBoss: true,
    tutorialHint: "Cross the fortress bridge, watch the Slime King's crystal orbs, and stomp his crown!",
    tileSize: 40,
    tileRows: buildLevelGrid(115, ({ spikes, pit, plat }) => {
      plat(10, 6, 4);
      spikes(12, 3);
      plat(7, 17, 4, "=");
      pit(24, 3);
      plat(9, 30, 4);
      plat(6, 38, 5);
      spikes(46, 3);
      plat(9, 53, 4, "=");
      pit(60, 2);
      plat(10, 66, 5);
      // Royal Throne Arena (cols 77..114)
      plat(9, 80, 4, "=");
      plat(6, 85, 5, "=");
      plat(4, 92, 8, "=");
      plat(6, 102, 5, "=");
      plat(9, 107, 4, "=");
    }),
    objects: [
      { type: "player", col: 2, row: 11 },
      { type: "spring", col: 10, row: 11 },
      { type: "chaser", col: 20, row: 11, rangeCols: 3 },
      { type: "turret", col: 32, row: 8, interval: 2.0 },
      { type: "checkpoint", col: 36, row: 11 },
      { type: "star", col: 40, row: 5 },
      { type: "spring", col: 44, row: 11 },
      { type: "bat", col: 56, row: 5, rangeCols: 3 },
      { type: "chaser", col: 68, row: 11, rangeCols: 3 },
      { type: "checkpoint", col: 76, row: 11 },
      // Throne Arena
      { type: "spring", col: 82, row: 11 },
      { type: "powerup_shield", col: 87, row: 5 },
      { type: "heart", col: 93, row: 3 },
      { type: "star", col: 96, row: 3 },
      { type: "heart", col: 81, row: 8 },
      { type: "powerup_speed", col: 104, row: 5 },
      { type: "coin", col: 90, row: 11 },
      { type: "coin", col: 100, row: 11 },
      { type: "spring", col: 105, row: 11 },
      { type: "star", col: 109, row: 8 },
      { type: "boss", col: 96, row: 10, rangeCols: 12, bossKind: "crystal_slime_king", hp: 16 },
      { type: "goal", col: 112, row: 11 },
    ],
  },
];

// Full 50-level metadata table across 5 worlds × 10 levels
const FUTURE_WORLD_LEVEL_NAMES: Record<number, string[]> = {
  2: [
    "Lantern Shaft",
    "Echo Bridge",
    "Glowworm Grotto",
    "Cartway Descent",
    "Shadow Bat Matriarch",
    "Crystal Bore",
    "Fungal Vault",
    "Obsidian Chasm",
    "Depths Citadel",
    "Amethyst Warden",
  ],
  3: [
    "Dune Gate",
    "Sunken Courtyard",
    "Sunburst Obelisk",
    "Mirage Steps",
    "Scarab Colossus",
    "Sandstone Conduit",
    "Oasis Sanctum",
    "Solar Pendulum",
    "Pharaoh Rampart",
    "Sphinx Construct",
  ],
  4: [
    "Frostbite Trail",
    "Icicle Cavern",
    "Glacier Span",
    "Aurora Spire",
    "Yeti Sentinel",
    "Shatter Ridge",
    "Snowdrift Lift",
    "Diamond Fjord",
    "Blizzard Bastion",
    "Frost Titan",
  ],
  5: [
    "Ash Causeway",
    "Cinder Foundry",
    "Basalt Pillars",
    "Magma Viaduct",
    "Obsidian Golem",
    "Ember Spire",
    "Caldera Crossing",
    "Infernal Gates",
    "Throne Approach",
    "Crystal Dragon",
  ],
};

export const SPARK_QUEST_ALL_50_SLOTS: SparkQuestSlotSummary[] = SPARK_QUEST_WORLDS.flatMap<SparkQuestSlotSummary>((w) => {
  if (w.worldIndex === 1) {
    return SPARK_QUEST_WORLD1_LEVELS.map((lvl) => ({
      id: lvl.id,
      worldIndex: w.worldIndex,
      levelIndex: lvl.levelIndex,
      name: lvl.name,
      isBoss: lvl.isBoss,
      implemented: true,
    }));
  }
  const names = FUTURE_WORLD_LEVEL_NAMES[w.worldIndex] ?? [];
  return Array.from({ length: 10 }, (_, i) => {
    const levelIndex = i + 1;
    return {
      id: `w${w.worldIndex}_l${levelIndex}`,
      worldIndex: w.worldIndex,
      levelIndex,
      name: names[i] ?? `${w.name} ${levelIndex}`,
      isBoss: levelIndex === 5 || levelIndex === 10,
      implemented: false,
    };
  });
});
