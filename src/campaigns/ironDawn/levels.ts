import {
  IronDawnEnemySpawn,
  IronDawnMissionMeta,
  IronDawnPickupKind,
  IronDawnPickupSpawn,
  IronDawnPlatformDef,
  IronDawnPropDef,
  IronDawnStageDef,
  IronDawnStageMode,
} from "./types";

export const IRON_DAWN_MISSIONS: IronDawnMissionMeta[] = [
  {
    missionIndex: 1,
    id: "m1_jungle",
    name: "Jungle Outpost",
    codename: "Operation Vinebreaker",
    theme: "jungle",
    skyTop: "#062c22",
    skyBottom: "#15803d",
    groundColor: "#14532d",
    accentColor: "#4ade80",
    bossName: "Arachno-Mech MK-I",
    bossKind: "mech_spider",
    musicTrack: "jungle_ops",
  },
  {
    missionIndex: 2,
    id: "m2_ship",
    name: "Night Ship Deck",
    codename: "Operation Blackwake",
    theme: "night_sea",
    skyTop: "#020617",
    skyBottom: "#1e3a8a",
    groundColor: "#334155",
    accentColor: "#38bdf8",
    bossName: "Dreadnought Turret Core",
    bossKind: "battleship_deck",
    musicTrack: "steel_carrier",
  },
  {
    missionIndex: 3,
    id: "m3_volcano",
    name: "Volcanic Cave Base",
    codename: "Operation Magma Shaft",
    theme: "volcano",
    skyTop: "#1f0808",
    skyBottom: "#9a3412",
    groundColor: "#451a03",
    accentColor: "#fb923c",
    bossName: "Pyro-Borer Leviathan",
    bossKind: "magma_drill",
    musicTrack: "volcano_siege",
  },
  {
    missionIndex: 4,
    id: "m4_frozen",
    name: "Frozen Fortress",
    codename: "Operation Frostbite",
    theme: "snow",
    skyTop: "#0c2238",
    skyBottom: "#38bdf8",
    groundColor: "#1e293b",
    accentColor: "#bae6fd",
    bossName: "Valkyrie Cryo-Gunship",
    bossKind: "cryo_gunship",
    musicTrack: "action_assault",
  },
  {
    missionIndex: 5,
    id: "m5_desert",
    name: "Desert Train",
    codename: "Operation Iron Rail",
    theme: "desert",
    skyTop: "#451a03",
    skyBottom: "#f59e0b",
    groundColor: "#78350f",
    accentColor: "#facc15",
    bossName: "Colossus War-Locomotive",
    bossKind: "war_train",
    musicTrack: "desert_convoy",
  },
  {
    missionIndex: 6,
    id: "m6_orbital",
    name: "Orbital Station",
    codename: "Operation Starfall",
    theme: "orbit_station",
    skyTop: "#020412",
    skyBottom: "#312e81",
    groundColor: "#1e1b4b",
    accentColor: "#c084fc",
    bossName: "Ember Citadel Core",
    bossKind: "orbital_core",
    musicTrack: "orbit_overdrive",
  },
];

const STAGE_TITLES: string[][] = [
  ["Beachhead Perimeter", "Canopy Watchtowers", "armored Jungle Convoy", "Mech-Spider Nest"],
  ["Stern Cargo Hold", "Storm-Swept Deck", "Radar Bridge Gauntlet", "Dreadnought Citadel"],
  ["Lava Vent Entry", "Smelter Refinery", "Magma Lift Escape", "Core Drilling Chamber"],
  ["Glacier Trench", "Radar Turret Perimeter", "Blizzard Ridge Chase", "Hangar Cryo-Gunship"],
  ["Canyon Rail Yard", "Flatcar Ambush", "Armored Caboose Run", "Locomotive Engine Room"],
  ["Docking Airlock", "Zero-G Reactor Hall", "Orbital Turret Spine", "Ember Command Core"],
];

const AMMO_POOL: IronDawnPickupKind[] = [
  "ammo_machine_gun",
  "ammo_shotgun",
  "ammo_rocket_launcher",
  "ammo_laser",
  "ammo_flamethrower",
];

function buildStage(missionIndex: number, stageInMission: number): IronDawnStageDef {
  const mission = IRON_DAWN_MISSIONS[missionIndex - 1];
  const globalIndex = (missionIndex - 1) * 4 + stageInMission;
  const isBoss = stageInMission === 4;
  const height = 560;
  const groundY = 470;

  let mode: IronDawnStageMode = "standard";
  if (isBoss) mode = "boss";
  else if (missionIndex === 1 && stageInMission === 3) mode = "vehicle_assault";
  else if (missionIndex === 5 && stageInMission === 2) mode = "vehicle_assault";
  else if (missionIndex === 3 && stageInMission === 3) mode = "autoscroll_chase";
  else if (missionIndex === 4 && stageInMission === 3) mode = "autoscroll_chase";
  else if (missionIndex === 2 && stageInMission === 3) mode = "turret_defense";
  else if (missionIndex === 6 && stageInMission === 3) mode = "turret_defense";

  const width = isBoss ? 1280 : mode === "turret_defense" ? 1600 : 3800 + (missionIndex % 3) * 350;
  const squad: "red" | "green" | "blue" =
    missionIndex % 3 === 1 ? "green" : missionIndex % 3 === 2 ? "blue" : "red";

  const platforms: IronDawnPlatformDef[] = [];
  const ladders: IronDawnStageDef["ladders"] = [];
  const props: IronDawnPropDef[] = [];
  const enemies: IronDawnEnemySpawn[] = [];
  const pickups: IronDawnPickupSpawn[] = [];

  if (isBoss) {
    // Multi-tiered boss arena
    platforms.push(
      { id: "g_main", x: 0, y: groundY, w: width, h: 90, kind: "solid" },
      { id: "p_left", x: 140, y: 345, w: 180, h: 18, kind: "oneway" },
      { id: "p_right", x: 460, y: 310, w: 180, h: 18, kind: "oneway" },
      { id: "p_elev", x: 320, y: 245, w: 130, h: 18, kind: "elevator", rangeY: 95, speed: 55 },
    );
    props.push(
      { id: "b_crate1", kind: "crate", x: 210, y: groundY - 36 },
      { id: "b_tnt1", kind: "tnt_barrel", x: 540, y: groundY - 38 },
      { id: "b_crate2", kind: "crate", x: 740, y: groundY - 36 },
    );
    pickups.push(
      { id: "bp_hp", kind: "health", x: 210, y: 315 },
      { id: "bp_mg", kind: AMMO_POOL[(missionIndex - 1) % AMMO_POOL.length], x: 520, y: 275 },
      { id: "bp_rk", kind: "ammo_rocket_launcher", x: 110, y: groundY - 32 },
      { id: "bp_sh", kind: "shield", x: 360, y: groundY - 32 },
    );
    enemies.push({
      id: `boss_${globalIndex}`,
      kind: "boss",
      x: 980,
      y: groundY - 128,
      squad,
      bossName: mission.bossName,
    });
    if (missionIndex >= 2) {
      enemies.push({
        id: `boss_drone_${globalIndex}`,
        kind: "drone",
        x: 780,
        y: 190,
        squad,
      });
    }
  } else {
    // Segmented side-scrolling mission stage
    const segCount = mode === "turret_defense" ? 3 : 8;
    const segWidth = Math.floor(width / segCount);

    for (let s = 0; s < segCount; s++) {
      const sx = s * segWidth;
      const hasPit = s > 0 && s < segCount - 1 && s % 3 === 2 && mode !== "turret_defense";
      if (hasPit) {
        // Ground split with pit + moving platform bridge + hazard at pit bottom
        const leftW = Math.floor(segWidth * 0.36);
        const pitW = Math.floor(segWidth * 0.28);
        platforms.push({ id: `g_${s}_a`, x: sx, y: groundY, w: leftW, h: 90, kind: "solid" });
        platforms.push({
          id: `g_${s}_b`,
          x: sx + leftW + pitW,
          y: groundY,
          w: segWidth - leftW - pitW,
          h: 90,
          kind: "solid",
        });
        platforms.push({
          id: `mov_${s}`,
          x: sx + leftW + 16,
          y: groundY - 12,
          w: 110,
          h: 18,
          kind: "mover",
          rangeX: Math.max(40, pitW - 120),
          speed: 75 + missionIndex * 8,
        });
        props.push({
          id: `haz_pit_${s}`,
          kind: "hazard",
          x: sx + leftW + 12,
          y: groundY + 34,
          w: pitW - 24,
          h: 24,
        });
      } else {
        platforms.push({ id: `g_${s}`, x: sx, y: groundY, w: segWidth + 4, h: 90, kind: "solid" });
      }

      // Elevated catwalks, ladders, elevators & secret room ledges
      if (s % 2 === 1) {
        const platY = 335 - ((s + missionIndex) % 2) * 35;
        platforms.push({
          id: `p_hi_${s}`,
          x: sx + 70,
          y: platY,
          w: 210,
          h: 18,
          kind: "oneway",
        });
        ladders.push({
          id: `lad_${s}`,
          x: sx + 92,
          y: platY,
          h: groundY - platY,
        });
      } else if (s > 0 && s < segCount - 1) {
        platforms.push({
          id: `p_el_${s}`,
          x: sx + 120,
          y: 345,
          w: 120,
          h: 18,
          kind: "elevator",
          rangeY: 85,
          speed: 55,
        });
      }

      // Props: checkpoints, crates, explosive barrels, hostages, secrets, vehicle rides
      if (s === 0 && mode === "vehicle_assault") {
        props.push({
          id: `veh_${globalIndex}`,
          kind: "vehicle_ride",
          x: 240,
          y: groundY - 44,
          vehicleKind: missionIndex === 5 ? "mech" : "jeep",
        });
      }
      if (s === Math.floor(segCount / 2)) {
        props.push({ id: `cp_${globalIndex}`, kind: "checkpoint", x: sx + 60, y: groundY - 56 });
      }
      if (s === 2 || s === 5) {
        props.push({ id: `hos_${s}`, kind: "hostage", x: sx + 155, y: 295 });
      }
      if (s === 4) {
        // Hidden elevated secret cache
        platforms.push({
          id: `sec_plat_${s}`,
          x: sx + 160,
          y: 215,
          w: 130,
          h: 16,
          kind: "oneway",
        });
        props.push({ id: `sec_${globalIndex}`, kind: "secret", x: sx + 210, y: 178 });
        pickups.push({
          id: `sec_medal_${globalIndex}`,
          kind: "double_damage",
          x: sx + 250,
          y: 185,
        });
      }
      if (s >= 1 && s < segCount - 1) {
        props.push({ id: `cr_${s}`, kind: "crate", x: sx + 190, y: groundY - 36 });
        if (s % 2 === 0) {
          props.push({ id: `tnt_${s}`, kind: "tnt_barrel", x: sx + 280, y: groundY - 38 });
        }
        if (s % 3 === 1 && !hasPit) {
          props.push({
            id: `spk_${s}`,
            kind: "hazard",
            x: sx + 330,
            y: groundY - 18,
            w: 48,
            h: 18,
          });
        }
      }

      // Enemies per segment
      if (s >= 1) {
        const enemyPool = [
          "rifleman",
          "shield",
          "sniper",
          "jetpack",
          "turret",
          "drone",
        ] as const;
        const primaryKind = enemyPool[(s + missionIndex + stageInMission) % enemyPool.length];
        enemies.push({
          id: `en_${s}_a`,
          kind: primaryKind,
          x: sx + 260,
          y: primaryKind === "drone" || primaryKind === "jetpack" ? 210 : groundY - 46,
          squad,
        });
        if (s % 2 === 1 || missionIndex >= 3) {
          const secondaryKind = enemyPool[(s * 2 + missionIndex) % enemyPool.length];
          enemies.push({
            id: `en_${s}_b`,
            kind: secondaryKind,
            x: sx + 150,
            y: secondaryKind === "sniper" ? 260 : groundY - 46,
            squad,
          });
        }
        if (s === segCount - 2 && stageInMission === 3) {
          enemies.push({
            id: `miniboss_${globalIndex}`,
            kind: "miniboss",
            x: sx + 240,
            y: groundY - 82,
            squad,
          });
        }
      }

      // Weapon ammo & powerup pickups
      if (s % 2 === 1) {
        pickups.push({
          id: `pk_wep_${s}`,
          kind: AMMO_POOL[(s + missionIndex) % AMMO_POOL.length],
          x: sx + 140,
          y: 300,
        });
      }
      if (s === 2 || s === 6) {
        pickups.push({
          id: `pk_hp_${s}`,
          kind: s === 2 ? "health" : "armor",
          x: sx + 220,
          y: groundY - 34,
        });
      }
      if (s === 3) {
        pickups.push({
          id: `pk_boost_${s}`,
          kind: stageInMission % 2 === 1 ? "speed" : "shield",
          x: sx + 180,
          y: groundY - 34,
        });
      }
      pickups.push({
        id: `pk_medal_${s}`,
        kind: "medal",
        x: sx + 110,
        y: groundY - 30,
      });
    }
  }

  const title = STAGE_TITLES[missionIndex - 1]?.[stageInMission - 1] ?? `Sector ${stageInMission}`;
  const tutorialHint =
    globalIndex === 1
      ? "WASD move/aim, Space jump (2x!), J/F shoot, G grenade, H melee, C roll, Q swap weapon."
      : mode === "vehicle_assault"
        ? "Touch the Armored Vehicle to mount heavy twin-cannons!"
        : mode === "autoscroll_chase"
          ? "Keep moving right ahead of the advancing hazard front!"
          : mode === "turret_defense"
            ? "Hold the perimeter and clear incoming squads before pushing the gate!"
            : isBoss
              ? `BOSS ALERT: Watch ${mission.bossName}'s 3 attack phases!`
              : undefined;

  return {
    id: `id_m${missionIndex}_s${stageInMission}`,
    missionIndex,
    stageInMission,
    globalIndex,
    name: `${missionIndex}-${stageInMission}: ${title}`,
    mode,
    width,
    height,
    groundY,
    playerStartX: 80,
    playerStartY: groundY - 50,
    goalX: width - 110,
    goalY: groundY - 76,
    parTimeSec: isBoss ? 85 : 110,
    tutorialHint,
    platforms,
    ladders,
    props,
    enemies,
    pickups,
  };
}

export const IRON_DAWN_STAGES: IronDawnStageDef[] = (() => {
  const list: IronDawnStageDef[] = [];
  for (let m = 1; m <= 6; m++) {
    for (let s = 1; s <= 4; s++) {
      list.push(buildStage(m, s));
    }
  }
  return list;
})();

export function getIronDawnStage(globalIndex: number): IronDawnStageDef {
  return (
    IRON_DAWN_STAGES.find((st) => st.globalIndex === globalIndex) ??
    IRON_DAWN_STAGES[0]
  );
}
