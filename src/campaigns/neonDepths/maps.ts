import {
  NeonDepthsEnemyKind,
  NeonDepthsEntitySpawn,
  NeonDepthsEpisodeMeta,
  NeonDepthsMapDef,
} from "./types";

export const NEON_DEPTHS_EPISODES: NeonDepthsEpisodeMeta[] = [
  {
    episodeIndex: 1,
    id: "ep1_bunker",
    name: "Bunker Complex",
    subtitle: "Sub-Level Security Grid",
    wallColor: "#334155",
    floorColor: "#1e293b",
    ceilingColor: "#0f172a",
    accentColor: "#38bdf8",
    fogColor: "#081020",
    bossKind: "boss_warden",
    bossName: "Bunker Warden MK-IV",
    musicTrack: "bunker_pulse",
  },
  {
    episodeIndex: 2,
    id: "ep2_sewers",
    name: "Toxic Sewers",
    subtitle: "Coolant Waste Conduits",
    wallColor: "#14532d",
    floorColor: "#052e16",
    ceilingColor: "#061a0e",
    accentColor: "#4ade80",
    fogColor: "#04190c",
    bossKind: "boss_hydra",
    bossName: "Sludge Hydra Core",
    musicTrack: "volcano_siege",
  },
  {
    episodeIndex: 3,
    id: "ep3_hive",
    name: "Alien Hive",
    subtitle: "Bio-Mechanical Warren",
    wallColor: "#581c87",
    floorColor: "#2e1065",
    ceilingColor: "#170633",
    accentColor: "#e879f9",
    fogColor: "#140529",
    bossKind: "boss_brood",
    bossName: "Hive Matriarch Prime",
    musicTrack: "boss_overload",
  },
  {
    episodeIndex: 4,
    id: "ep4_orbital",
    name: "Orbital Core",
    subtitle: "Zero-G Reactor Citadel",
    wallColor: "#1e3a8a",
    floorColor: "#0f172a",
    ceilingColor: "#020617",
    accentColor: "#f43f5e",
    fogColor: "#030712",
    bossKind: "boss_overmind",
    bossName: "Neon Overmind Omega",
    musicTrack: "orbit_overdrive",
  },
];

export const NEON_DEPTHS_ENEMY_CATALOG: NeonDepthsEnemyKind[] = [
  "trooper",
  "enforcer",
  "cyber_hound",
  "sentry_drone",
  "turret",
  "sewer_slime",
  "tox_spitter",
  "hive_stalker",
  "spore_wasp",
  "void_knight",
  "shield_mech",
  "heavy_borg",
];

const MAP_NAMES: string[][] = [
  ["Airlock Entry", "Armory Wing", "Laser Corridor", "Reactor Lift", "Command Vault", "Warden Citadel"],
  ["Drainage Gate", "Acid Aqueduct", "Pump Station", "Sludge Cistern", "Filter Spine", "Hydra Basin"],
  ["Spore Breach", "Chitin Halls", "Incubator Lab", "Cocoon Tunnels", "Resonance Pit", "Brood Chamber"],
  ["Docking Bay", "Shield Relay", "Plasma Foundry", "Telemetry Core", "Apex Bridge", "Overmind Throne"],
];

function buildMap(episodeIndex: number, mapInEpisode: number): NeonDepthsMapDef {
  const ep = NEON_DEPTHS_EPISODES[episodeIndex - 1];
  const globalIndex = (episodeIndex - 1) * 6 + mapInEpisode;
  const isBoss = mapInEpisode === 6;

  let grid: string[];
  const entities: NeonDepthsEntitySpawn[] = [];
  const enemyOffset = (episodeIndex - 1) * 3;

  if (isBoss) {
    // Open tactical boss arena with pillars, toxic/laser corners, teleporter pads & powerups
    grid = [
      "###############",
      "#S.....L.....E#",
      "#..##.....##..#",
      "#..#.......#..#",
      "#.....P.P.....#",
      "#..T.......Z..#",
      "#.....###.....#",
      "#..C.......T..#",
      "#..##.....##..#",
      "#.............#",
      "###############",
    ];
    entities.push(
      { id: "ammo_1", kind: "ammo", col: 3, row: 1 },
      { id: "med_1", kind: "medkit", col: 11, row: 1 },
      { id: "arm_1", kind: "armor", col: 2, row: 9 },
      { id: "dmg_1", kind: "power_damage", col: 12, row: 9 },
      { id: "bar_1", kind: "barrel", col: 5, row: 3 },
      { id: "bar_2", kind: "barrel", col: 9, row: 7 },
      {
        id: `boss_${globalIndex}`,
        kind: "enemy",
        enemyKind: ep.bossKind,
        col: 7,
        row: 4,
      },
      {
        id: `esc_1_${globalIndex}`,
        kind: "enemy",
        enemyKind: NEON_DEPTHS_ENEMY_CATALOG[(enemyOffset + 1) % NEON_DEPTHS_ENEMY_CATALOG.length],
        col: 4,
        row: 8,
      },
      {
        id: `esc_2_${globalIndex}`,
        kind: "enemy",
        enemyKind: NEON_DEPTHS_ENEMY_CATALOG[(enemyOffset + 2) % NEON_DEPTHS_ENEMY_CATALOG.length],
        col: 10,
        row: 8,
      },
    );
  } else {
    // 15x11 interconnected bunker layout with RGB keycard doors, secret room (D), switch, teleporter, hazards
    const variant = mapInEpisode % 3;
    if (variant === 1) {
      grid = [
        "###############",
        "#S....#...D...#",
        "#.##..#..###..#",
        "#.#...R...#...#",
        "#.#..###..#...#",
        "#....#T#..B...#",
        "###..#.#..#...#",
        "#P...L....#.P.#",
        "#..##.###.#.G.#",
        "#.........#..E#",
        "###############",
      ];
    } else if (variant === 2) {
      grid = [
        "###############",
        "#S..#.....#...#",
        "#...#.##..#.D.#",
        "#...R.#...#...#",
        "###.#.#.#####.#",
        "#...#...Z...B.#",
        "#.P.###.#.###.#",
        "#...T...L...C.#",
        "#..###.###..G.#",
        "#...........#E#",
        "###############",
      ];
    } else {
      grid = [
        "###############",
        "#S....#.......#",
        "#.##..#.###.#.#",
        "#..R....#D#.#.#",
        "#..###..###.#.#",
        "#....#..Z...B.#",
        "#.L..#..###.#.#",
        "#....#..T...P.#",
        "#..P.##.###.G.#",
        "#...........#E#",
        "###############",
      ];
    }

    const e1 = NEON_DEPTHS_ENEMY_CATALOG[(enemyOffset + mapInEpisode) % NEON_DEPTHS_ENEMY_CATALOG.length];
    const e2 = NEON_DEPTHS_ENEMY_CATALOG[(enemyOffset + mapInEpisode + 2) % NEON_DEPTHS_ENEMY_CATALOG.length];
    const e3 = NEON_DEPTHS_ENEMY_CATALOG[(enemyOffset + mapInEpisode + 5) % NEON_DEPTHS_ENEMY_CATALOG.length];

    entities.push(
      { id: "k_red", kind: "key_red", col: 3, row: 7 },
      { id: "k_blue", kind: "key_blue", col: 8, row: 1 },
      { id: "k_gold", kind: "key_gold", col: 13, row: 7 },
      { id: "sw_1", kind: "switch", col: 1, row: 5, linkId: "gate_a" },
      { id: "sec_1", kind: "secret_cache", col: 10, row: 1 },
      { id: "med_1", kind: "medkit", col: 5, row: 9 },
      { id: "arm_1", kind: "armor", col: 12, row: 2 },
      { id: "ammo_1", kind: "ammo", col: 2, row: 1 },
      { id: "ammo_2", kind: "ammo", col: 9, row: 5 },
      {
        id: "pwr_1",
        kind: mapInEpisode % 2 === 0 ? "power_speed" : "power_invuln",
        col: 7,
        row: 9,
      },
      { id: "bar_1", kind: "barrel", col: 4, row: 5 },
      { id: "bar_2", kind: "barrel", col: 11, row: 4 },
      { id: "en_1", kind: "enemy", enemyKind: e1, col: 4, row: 1 },
      { id: "en_2", kind: "enemy", enemyKind: e2, col: 7, row: 3 },
      { id: "en_3", kind: "enemy", enemyKind: e3, col: 11, row: 6 },
      { id: "en_4", kind: "enemy", enemyKind: e1, col: 9, row: 9 },
      { id: "en_5", kind: "enemy", enemyKind: e2, col: 13, row: 3 },
    );
  }

  return {
    id: `nd_e${episodeIndex}_m${mapInEpisode}`,
    episodeIndex,
    mapInEpisode,
    globalIndex,
    name: `E${episodeIndex}M${mapInEpisode}: ${MAP_NAMES[episodeIndex - 1]?.[mapInEpisode - 1] ?? "Sector"}`,
    isBoss,
    cellSize: 4,
    grid,
    entities,
    parTimeSec: isBoss ? 90 : 120,
    hint:
      globalIndex === 1
        ? "Click canvas for mouse look (or use Q/E arrows to turn). Find Red/Blue/Gold keycards to unlock doors and reach Exit (E)."
        : isBoss
          ? `BOSS ARENA: Defeat ${ep.bossName} to open the Exit Lift!`
          : undefined,
  };
}

export const NEON_DEPTHS_MAPS: NeonDepthsMapDef[] = (() => {
  const list: NeonDepthsMapDef[] = [];
  for (let e = 1; e <= 4; e++) {
    for (let m = 1; m <= 6; m++) {
      list.push(buildMap(e, m));
    }
  }
  return list;
})();

export function getNeonDepthsMap(globalIndex: number): NeonDepthsMapDef {
  return (
    NEON_DEPTHS_MAPS.find((m) => m.globalIndex === globalIndex) ??
    NEON_DEPTHS_MAPS[0]
  );
}
