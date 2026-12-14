import {
  SkyVanguardEnemyKind,
  SkyVanguardStageDef,
  SkyVanguardStageKind,
  SkyVanguardWaveEvent,
  SkyVanguardZoneMeta,
} from "./types";

export const SKY_VANGUARD_ZONES: SkyVanguardZoneMeta[] = [
  {
    zoneIndex: 1,
    id: "z1_coastal",
    name: "Coastal Airbase",
    skyTop: "#0c4a6e",
    skyBottom: "#0284c7",
    groundStripe: "#0369a1",
    accentColor: "#38bdf8",
    bossName: "Sea-Skimmer Carrier",
    musicTrack: "steel_carrier",
  },
  {
    zoneIndex: 2,
    id: "z2_storm",
    name: "Storm Clouds",
    skyTop: "#1e1b4b",
    skyBottom: "#475569",
    groundStripe: "#334155",
    accentColor: "#a855f7",
    bossName: "Tempest Sky-Fortress",
    musicTrack: "action_assault",
  },
  {
    zoneIndex: 3,
    id: "z3_desert",
    name: "Desert Fortress",
    skyTop: "#451a03",
    skyBottom: "#b45309",
    groundStripe: "#92400e",
    accentColor: "#facc15",
    bossName: "Sandstorm Dreadnought",
    musicTrack: "desert_convoy",
  },
  {
    zoneIndex: 4,
    id: "z4_arctic",
    name: "Arctic Carrier",
    skyTop: "#082f49",
    skyBottom: "#0ea5e9",
    groundStripe: "#e0f2fe",
    accentColor: "#7dd3fc",
    bossName: "Glacier Super-Cruiser",
    musicTrack: "volcano_siege",
  },
  {
    zoneIndex: 5,
    id: "z5_orbit",
    name: "Orbit Station",
    skyTop: "#020617",
    skyBottom: "#312e81",
    groundStripe: "#1e1b4b",
    accentColor: "#22d3ee",
    bossName: "Orbital Bastion Prime",
    musicTrack: "orbit_overdrive",
  },
];

const STAGE_NAMES: string[][] = [
  ["Harbor Breakwater", "Radar Archipelago", "Convoy Escort", "Runway Blitz", "Destroyer Strait", "Sea-Skimmer Carrier"],
  ["Thunderhead Climb", "Cloudburst Canyon", "Meteorite Squall", "Lightning Corridor", "High-Altitude Wing", "Tempest Sky-Fortress"],
  ["Dune Patrol", "Canyon Tank Line", "Supply Convoy Escort", "Mesa Turret Run", "Citadel Outer Wall", "Sandstorm Dreadnought"],
  ["Iceberg Channel", "Sub-Zero Trench", "Polar Asteroid Belt", "Deck Sweeper Dash", "Fleet Vanguard", "Glacier Super-Cruiser"],
  ["Low-Orbit Launch", "Satellite Debris", "Freighter Escort", "Laser Grid Run", "Core Approach", "Orbital Bastion Prime"],
];

function buildStage(zoneIndex: number, stageInZone: number): SkyVanguardStageDef {
  const zone = SKY_VANGUARD_ZONES[zoneIndex - 1];
  const globalIndex = (zoneIndex - 1) * 6 + stageInZone;
  const isBoss = stageInZone === 6;

  let kind: SkyVanguardStageKind = "standard";
  if (isBoss) kind = "boss";
  else if (stageInZone === 3 && zoneIndex % 2 === 1) kind = "escort_mission";
  else if (stageInZone === 3 && zoneIndex % 2 === 0) kind = "asteroid_gauntlet";
  else if (stageInZone === 4) kind = "speed_run";

  const durationSec = isBoss ? 80 : kind === "speed_run" ? 36 : 44;
  const scrollSpeed = kind === "speed_run" ? 240 : isBoss ? 85 : 135;

  const waves: SkyVanguardWaveEvent[] = [];
  const enemyCycle: SkyVanguardEnemyKind[] = [
    "scout",
    "kamikaze",
    "bomber",
    "gunboat",
    "ground_tank",
    "turret_nest",
  ];
  const patternCycle: SkyVanguardWaveEvent["pattern"][] = ["line", "vee", "sine", "flank"];
  const bulletCycle: SkyVanguardWaveEvent["bulletPattern"][] = ["aimed", "burst", "wall", "spiral"];

  if (isBoss) {
    waves.push(
      {
        triggerTime: 1.2,
        enemyKind: "scout",
        count: 4,
        pattern: "vee",
        bulletPattern: "aimed",
      },
      {
        triggerTime: 4.5,
        enemyKind: "boss",
        count: 1,
        pattern: "center_boss",
        bulletPattern: "spiral",
      },
    );
  } else {
    const waveCount = kind === "speed_run" ? 9 : 8;
    for (let w = 0; w < waveCount; w++) {
      const t = 1.4 + w * ((durationSec - 6) / waveCount);
      const enemyKind =
        kind === "asteroid_gauntlet" && w % 2 === 0
          ? "asteroid"
          : enemyCycle[(w + zoneIndex + stageInZone) % enemyCycle.length];
      waves.push({
        triggerTime: Number(t.toFixed(1)),
        enemyKind,
        count: enemyKind === "gunboat" || enemyKind === "bomber" ? 2 : enemyKind === "asteroid" ? 5 : 4,
        pattern: patternCycle[(w + stageInZone) % patternCycle.length],
        bulletPattern: bulletCycle[(w + zoneIndex) % bulletCycle.length],
      });
    }
  }

  return {
    id: `sv_z${zoneIndex}_s${stageInZone}`,
    zoneIndex,
    stageInZone,
    globalIndex,
    name: `${zoneIndex}-${stageInZone}: ${STAGE_NAMES[zoneIndex - 1]?.[stageInZone - 1] ?? "Sector"}`,
    kind,
    durationSec,
    scrollSpeed,
    bossName: isBoss ? zone.bossName : undefined,
    waves,
  };
}

export const SKY_VANGUARD_STAGES: SkyVanguardStageDef[] = (() => {
  const list: SkyVanguardStageDef[] = [];
  for (let z = 1; z <= 5; z++) {
    for (let s = 1; s <= 6; s++) {
      list.push(buildStage(z, s));
    }
  }
  return list;
})();

export function getSkyVanguardStage(globalIndex: number): SkyVanguardStageDef {
  return (
    SKY_VANGUARD_STAGES.find((st) => st.globalIndex === globalIndex) ??
    SKY_VANGUARD_STAGES[0]
  );
}

// Deterministic seeded Daily Challenge stage
function hashDateSeed(dateStr: string): number {
  let h = 2166136261;
  for (let i = 0; i < dateStr.length; i++) {
    h ^= dateStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function getDailyChallengeStage(dateStr: string): SkyVanguardStageDef {
  let seed = hashDateSeed(dateStr);
  const nextRand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  const zoneIndex = 1 + Math.floor(nextRand() * 5);
  const kinds: SkyVanguardEnemyKind[] = [
    "scout",
    "kamikaze",
    "bomber",
    "gunboat",
    "ground_tank",
    "turret_nest",
    "asteroid",
  ];
  const patterns: SkyVanguardWaveEvent["pattern"][] = ["line", "vee", "sine", "flank"];
  const bullets: SkyVanguardWaveEvent["bulletPattern"][] = ["aimed", "spiral", "wall", "burst"];

  const waves: SkyVanguardWaveEvent[] = [];
  for (let i = 0; i < 10; i++) {
    const enemyKind = kinds[Math.floor(nextRand() * kinds.length)];
    waves.push({
      triggerTime: 1.5 + i * 4.2,
      enemyKind,
      count: enemyKind === "gunboat" ? 2 : 4 + Math.floor(nextRand() * 3),
      pattern: patterns[Math.floor(nextRand() * patterns.length)],
      bulletPattern: bullets[Math.floor(nextRand() * bullets.length)],
    });
  }
  waves.push({
    triggerTime: 46,
    enemyKind: "boss",
    count: 1,
    pattern: "center_boss",
    bulletPattern: "spiral",
  });

  return {
    id: `sv_daily_${dateStr}`,
    zoneIndex,
    stageInZone: 6,
    globalIndex: 999,
    name: `Daily Sortie (${dateStr})`,
    kind: "boss",
    durationSec: 75,
    scrollSpeed: 150,
    bossName: SKY_VANGUARD_ZONES[zoneIndex - 1].bossName,
    waves,
    isDailyChallenge: true,
    dailyDate: dateStr,
  };
}
