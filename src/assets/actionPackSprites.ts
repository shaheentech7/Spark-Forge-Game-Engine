import { CharacterCostume } from "../types/game";

export type ActionSpriteArchetype =
  | "soldier_hero"
  | "enemy_rifle"
  | "enemy_shield"
  | "enemy_knife"
  | "enemy_grenadier"
  | "enemy_sniper"
  | "enemy_jetpack"
  | "enemy_heavy"
  | "enemy_commander"
  | "robot_turret"
  | "robot_drone"
  | "robot_walker"
  | "robot_tank"
  | "robot_mech"
  | "boss_spider"
  | "boss_battleship"
  | "boss_train"
  | "boss_heli"
  | "boss_core"
  | "weapon_pistol"
  | "weapon_rifle"
  | "weapon_shotgun"
  | "weapon_mg"
  | "weapon_rocket"
  | "weapon_laser"
  | "weapon_flamer"
  | "weapon_grenade"
  | "fx_bullet"
  | "fx_rocket"
  | "fx_laser"
  | "fx_explosion"
  | "fx_spark"
  | "fx_smoke"
  | "fx_muzzle"
  | "pickup_ammo"
  | "pickup_medkit"
  | "pickup_armor"
  | "pickup_crate"
  | "pickup_shield"
  | "pickup_medal"
  | "pickup_keycard"
  | "veh_jet"
  | "veh_heli"
  | "veh_tank"
  | "veh_jeep"
  | "veh_boat"
  | "env_metal"
  | "env_crate"
  | "env_barrel"
  | "env_ladder"
  | "env_door"
  | "env_jungle"
  | "env_lava"
  | "env_snow"
  | "env_ship"
  | "env_space"
  | "env_ruins"
  | "hud_bar"
  | "hud_ammo"
  | "hud_minimap"
  | "hud_buttons"
  | "audio_sfx"
  | "audio_music"
  | "backdrop_card";

export type SoldierFrame = "idle" | "run" | "jump" | "shoot" | "crouch" | "hurt";

const svgCache = new Map<string, string>();

// Compact 16x16 retro pixel matrices using palette keys:
// '.' transparent, 'k' dark outline #0f172a, 'p' primary, 's' secondary/accent,
// 'w' highlight #f8fafc, 'm' metal #64748b, 'd' dark metal #334155, 'f' skin/visor #fde68a,
// 'r' fire/alert #ef4444, 'y' energy/gold #facc15, 'c' cyan #22d3ee, 'g' green #22c55e
const MATRICES: Record<string, string[]> = {
  soldier_idle: [
    ".....kkkkkk.....",
    "....kppppppk....",
    "....kpsssspk....",
    "....kpffkffk....",
    "....kpfffffk....",
    ".....kkkkkk.....",
    "...kkppppppkk...",
    "..kpppsssspppk..",
    "..kppkppppkppkkk",
    "..kpk.kppk.kmmmk",
    "...k..kppk..kdk.",
    ".....kppppk.....",
    ".....kpkkpk.....",
    "....kppkkppk....",
    "....kddkkddk....",
    "....kkkkkkkk....",
  ],
  soldier_run: [
    ".....kkkkkk.....",
    "....kppppppk....",
    "....kpsssspk....",
    "....kpffkffk....",
    "....kpfffffk....",
    ".....kkkkkk.....",
    "...kkppppppkk...",
    "..kpppsssspppkkk",
    "..kppkppppkpmmmk",
    "...k..kppk..kdk.",
    ".....kppppk.....",
    "....kppkkppk....",
    "...kppk..kppk...",
    "..kddk....kddk..",
    "..kkkk....kkkk..",
    "................",
  ],
  soldier_jump: [
    "....kkkkkkkk....",
    "...kppppppppk...",
    "...kpsssssspk...",
    "...kpfkffkffk...",
    "....kffffffk....",
    "..kk.kkkkkk.kk..",
    ".kppkppppppkppk.",
    ".kppkpsssspkppk.",
    "..kk.kppppk.kk..",
    ".....kppppk.kmmk",
    "....kppkkppk.kk.",
    "...kddk..kddk...",
    "...kkkk..kkkk...",
    "................",
    "................",
    "................",
  ],
  soldier_shoot: [
    ".....kkkkkk.....",
    "....kppppppk....",
    "....kpsssspk....",
    "....kpffkffk....",
    "....kpfffffk....",
    ".....kkkkkk.....",
    "...kkppppppkkkk.",
    "..kpppssssppmmmk",
    "..kppkppppkmmryy",
    "...k..kppk..kdk.",
    ".....kppppk.....",
    "....kppkkppk....",
    "...kppk..kppk...",
    "...kddk..kddk...",
    "...kkkk..kkkk...",
    "................",
  ],
  soldier_crouch: [
    "................",
    "................",
    "................",
    ".....kkkkkk.....",
    "....kppppppk....",
    "....kpsssspk....",
    "....kpffkffk....",
    "....kpfffffk....",
    "...kkppppppkkkk.",
    "..kpppssssppmmmk",
    "..kppkppppkkdkk.",
    "...kkppppppk....",
    "...kppk..kppk...",
    "..kdddk..kdddk..",
    "..kkkkk..kkkkk..",
    "................",
  ],
  soldier_hurt: [
    "....k......k....",
    ".....kkkkkk.....",
    "...rkppppppkr...",
    "....kprrrspk....",
    "....kpffrffk....",
    ".....kkkkkk.....",
    "..rkkppppppkkr..",
    "..kpppsssspppk..",
    "...k.kppppk.k...",
    ".....kppppk.....",
    "....kppkkppk....",
    "...kppk..kppk...",
    "...kddk..kddk...",
    "...kkkk..kkkk...",
    "................",
    "................",
  ],
  enemy_shield: [
    ".....kkkkkk.....",
    "....kppppppk....",
    "....kprrrppk....",
    "....kppppppk....",
    "..kkkkkkkkkk....",
    ".kmmmmmmmmmmk...",
    ".kmsssssssmmkppk",
    ".kmswwwwssmmkppk",
    ".kmsssssssmmkppk",
    ".kmdddddddmmpkk.",
    ".kmmmmmmmmmmk...",
    ".kddddddddddkppk",
    "..kkkkkkkkkkpddk",
    ".....kppkkppkkk.",
    "....kdddkkdddk..",
    "....kkkkkkkkk...",
  ],
  enemy_heavy: [
    "...kkkkkkkkkk...",
    "..kppppppppppk..",
    "..kpsssrrssssk..",
    "..kppppppppppk..",
    ".kkddddddddddkk.",
    "kpppppsssspppppk",
    "kpppkppppppkpppk",
    "kppkmmmmmmmmkppk",
    "kdkmmddddddmmkkk",
    ".k.kppppppppk...",
    "...kppppppppk...",
    "...kpppkkpppk...",
    "..kppppkkppppk..",
    "..kddddkkddddk..",
    "..kkkkkkkkkkkk..",
    "................",
  ],
  enemy_jetpack: [
    ".kk..kkkkkk..kk.",
    "kddkkppppppkkddk",
    "kddkpsssssspkddk",
    "kmmkpfkcckfpkmmk",
    "krrk.kkkkkk.krrk",
    "kyykppppppppkyyk",
    ".kk.kpsssspk.kk.",
    "....kppppppk....",
    "...kppk..kppk...",
    "...kppk..kppk...",
    "..kddk....kddk..",
    "..kkkk....kkkk..",
    "..r..r....r..r..",
    "..y..y....y..y..",
    "................",
    "................",
  ],
  robot_turret: [
    "................",
    "......kkkk......",
    "....kkppppkk....",
    "...kpppssdddkkkk",
    "...kpprppmmmmmmk",
    "...kpppssddddddk",
    "....kkppppkkkk..",
    ".....kddddk.....",
    "....kmmmmmmk....",
    "...kmddddddmk...",
    "..kmmmmmmmmmmk..",
    ".kddddddddddddk.",
    ".kkkkkkkkkkkkkk.",
    "................",
    "................",
    "................",
  ],
  robot_drone: [
    "................",
    ".kkkkk....kkkkk.",
    "..kck......kck..",
    "...kkkkkkkkkk...",
    "..kppppppppppk..",
    ".kppddddddddppk.",
    ".kpddrrrrrrddpk.",
    ".kppddryyrddppk.",
    ".kppddddddddppk.",
    "..kppppppppppk..",
    "...kkkkkkkkkk...",
    "....kdk..kdk....",
    "....kck..kck....",
    "................",
    "................",
    "................",
  ],
  robot_walker: [
    "....kkkkkkkk....",
    "...kppppppppk...",
    "..kppddddddppk..",
    "..kpdrryyrrdpk..",
    "..kppddddddppk..",
    "...kkppppppkk...",
    "..kmmkppppkmmk..",
    ".kmmk.kkkk.kmmk.",
    ".kdk..kddk..kdk.",
    ".....kdkkdk.....",
    "....kdk..kdk....",
    "...kdk....kdk...",
    "..kmmk....kmmk..",
    ".kddddk..kddddk.",
    ".kkkkkk..kkkkkk.",
    "................",
  ],
  robot_tank: [
    "................",
    "................",
    "......kkkkkkk...",
    "....kkpppppppk..",
    "...kpppppppsspkk",
    "...kppmmmmmmmmmk",
    "..kkkkkkkkkkkkkk",
    ".kpppppppppppppk",
    "kpppsssssssspppk",
    "kddddddddddddddk",
    "kmkmmkmmkmmkmmkk",
    "kdkddkddkddkddkk",
    ".kkkkkkkkkkkkkk.",
    "................",
    "................",
    "................",
  ],
  boss_spider: [
    "k...kkkkkkkk...k",
    "kk.kppppppppk.kk",
    "kdkppddddddppkdk",
    ".kppdrryyrrdpkk.",
    "kppddddddddddppk",
    "kpppppsssspppppk",
    "kkppppppppppppkk",
    "kdkkddddddddkkdk",
    "dk.kdkkkkkkdk.kd",
    "k..kdk....kdk..k",
    "..kdk......kdk..",
    ".kdk........kdk.",
    "kdk..........kdk",
    "kk............kk",
    "................",
    "................",
  ],
  boss_battleship: [
    "................",
    ".......kk.......",
    "......kmmk......",
    "....kkppppkk....",
    "...kpppsssppk...",
    ".kkddddddddddkk.",
    "kppppppppppppppk",
    "kpprrppppppprrpk",
    "kddddddddddddddk",
    "kmmmmmmmmmmmmmmk",
    ".kddddddddddddk.",
    "..kcccccccccck..",
    "...kkkkkkkkkk...",
    "................",
    "................",
    "................",
  ],
  boss_heli: [
    "kkkkkkkkkkkkkkkk",
    ".......kk.......",
    "....kkkppkkk....",
    "..kkpccccccpkk..",
    ".kppccwwwwccppkk",
    "kpppppssssppppmk",
    "kddddddddddddkk.",
    ".kkkkkkkkkkkk...",
    "..kdk....kdk....",
    ".kmmmk..kmmmk...",
    ".krrrk..krrrk...",
    "................",
    "................",
    "................",
    "................",
    "................",
  ],
  weapon_rifle: [
    "................",
    "................",
    "................",
    ".......kk.......",
    "..kkkkkppkkkkkk.",
    ".kppppppppppppmk",
    ".kddddddddddddkk",
    "kppkppkddk......",
    "kkk.kdk.........",
    "....kkk.........",
    "................",
    "................",
    "................",
    "................",
    "................",
    "................",
  ],
  weapon_rocket: [
    "................",
    "................",
    "................",
    "..kkkkkkkkkkkk..",
    ".kpppppppppsspkk",
    "krrppppppppddmmk",
    "krrppppppppsspkk",
    "..kkkkkppkppkkk.",
    "......kdk.kdk...",
    "......kkk.kkk...",
    "................",
    "................",
    "................",
    "................",
    "................",
    "................",
  ],
  weapon_grenade: [
    "......kkkk......",
    ".....kmmmmk.....",
    "......kddk......",
    "....kkkkkkkk....",
    "...kppppppppk...",
    "..kppkppppkppk..",
    "..kppppppppppk..",
    "..kkkkkkkkkkkk..",
    "..kppkppppkppk..",
    "..kppppppppppk..",
    "...kpsssssspk...",
    "....kkkkkkkk....",
    "................",
    "................",
    "................",
    "................",
  ],
  pickup_crate: [
    "..kkkkkkkkkkkk..",
    ".kppppppppppppk.",
    ".kpsssssssssspk.",
    ".kpkddddddddkpk.",
    ".kpkdppwwppdkpk.",
    ".kpkdpwwwwpdkpk.",
    ".kpkdppwwppdkpk.",
    ".kpkddddddddkpk.",
    ".kpsssssssssspk.",
    ".kppppppppppppk.",
    ".kddddddddddddk.",
    "..kkkkkkkkkkkk..",
    "................",
    "................",
    "................",
    "................",
  ],
  pickup_medal: [
    "....kkkkkkkk....",
    "...krrrrrrrrk...",
    "...krrwwwwrrk...",
    "....kkkkkkkk....",
    ".....kppppk.....",
    "...kkpyyyypkk...",
    "..kpyywwwwyypk..",
    "..kpyywwwwyypk..",
    "..kpyyyyyyyypk..",
    "...kkpyyyypkk...",
    ".....kkkkkk.....",
    "................",
    "................",
    "................",
    "................",
    "................",
  ],
  veh_jet: [
    ".......kk.......",
    "......kppk......",
    ".....kpccpk.....",
    ".....kpccpk.....",
    "....kppppppk....",
    "..kkppssssppkk..",
    ".kppppppppppppk.",
    "kpppssspppsssppk",
    "kddkppppppppkddk",
    ".kk..kppppk..kk.",
    ".....kpddpk.....",
    "....kpdkkdpk....",
    "....kdk..kdk....",
    "....r.y..y.r....",
    "................",
    "................",
  ],
  env_barrel: [
    "....kkkkkkkk....",
    "...kppppppppk...",
    "...kssssssssk...",
    "..kppppppppppk..",
    "..kddddddddddk..",
    "..kppprryrpppk..",
    "..kppprryrpppk..",
    "..kddddddddddk..",
    "..kppppppppppk..",
    "...kssssssssk...",
    "...kppppppppk...",
    "....kkkkkkkk....",
    "................",
    "................",
    "................",
    "................",
  ],
  env_tile: [
    "kkkkkkkkkkkkkkkk",
    "ksssssswsssssssk",
    "kppppppppppppppk",
    "kppddppppppddppk",
    "kppppppppppppppk",
    "kddddddddddddddk",
    "kppppppppppppppk",
    "kppppddppddppppk",
    "kppppppppppppppk",
    "kddddddddddddddk",
    "kppppppppppppppk",
    "kppddppppppddppk",
    "kppppppppppppppk",
    "kddddddddddddddk",
    "kssssssssssssssk",
    "kkkkkkkkkkkkkkkk",
  ],
  fx_explosion: [
    "......k..k......",
    "...k.kr..rk.k...",
    "..krkkyyyykkrk..",
    ".krrkywwwwykrrk.",
    "..kyywwwwwwyyk..",
    ".krywwwwwwwwyrk.",
    ".krywwwwwwwwyrk.",
    "..kyywwwwwwyyk..",
    ".krrkywwwwykrrk.",
    "..krkkyyyykkrk..",
    "...k.kr..rk.k...",
    "......k..k......",
    "................",
    "................",
    "................",
    "................",
  ],
  fx_bolt: [
    "................",
    "................",
    "................",
    "................",
    "......kkkkkkkk..",
    "..kkkkppppwwwwk.",
    ".kyyyppppppwwwwk",
    "..kkkkppppwwwwk.",
    "......kkkkkkkk..",
    "................",
    "................",
    "................",
    "................",
    "................",
    "................",
    "................",
  ],
  hud_bar: [
    "................",
    "................",
    ".kkkkkkkkkkkkkk.",
    "kddddddddddddddk",
    "kdpppppppppsswdk",
    "kdpppppppppsswdk",
    "kddddddddddddddk",
    ".kkkkkkkkkkkkkk.",
    "................",
    ".kkkkkkkkkkkkkk.",
    "kddccccssppppddk",
    ".kkkkkkkkkkkkkk.",
    "................",
    "................",
    "................",
    "................",
  ],
};

function resolveMatrixKey(archetype: ActionSpriteArchetype, frame: SoldierFrame): string {
  if (archetype === "soldier_hero") {
    return `soldier_${frame}`;
  }
  if (archetype === "enemy_shield") return "enemy_shield";
  if (archetype === "enemy_heavy" || archetype === "enemy_commander") return "enemy_heavy";
  if (archetype === "enemy_jetpack") return "enemy_jetpack";
  if (
    archetype === "enemy_rifle" ||
    archetype === "enemy_knife" ||
    archetype === "enemy_grenadier" ||
    archetype === "enemy_sniper"
  ) {
    return frame === "shoot" ? "soldier_shoot" : "soldier_idle";
  }
  if (archetype === "robot_turret") return "robot_turret";
  if (archetype === "robot_drone") return "robot_drone";
  if (archetype === "robot_walker" || archetype === "robot_mech") return "robot_walker";
  if (archetype === "robot_tank" || archetype === "veh_tank" || archetype === "veh_jeep") return "robot_tank";
  if (archetype === "boss_spider") return "boss_spider";
  if (archetype === "boss_battleship" || archetype === "boss_train" || archetype === "boss_core") {
    return "boss_battleship";
  }
  if (archetype === "boss_heli" || archetype === "veh_heli") return "boss_heli";
  if (archetype === "veh_jet" || archetype === "veh_boat") return "veh_jet";
  if (archetype === "weapon_rocket" || archetype === "weapon_laser" || archetype === "weapon_flamer") {
    return "weapon_rocket";
  }
  if (archetype === "weapon_grenade") return "weapon_grenade";
  if (archetype.startsWith("weapon_")) return "weapon_rifle";
  if (archetype === "fx_explosion" || archetype === "fx_spark" || archetype === "fx_muzzle") {
    return "fx_explosion";
  }
  if (archetype.startsWith("fx_")) return "fx_bolt";
  if (archetype === "pickup_medal") return "pickup_medal";
  if (archetype.startsWith("pickup_")) return "pickup_crate";
  if (archetype === "env_barrel") return "env_barrel";
  if (archetype.startsWith("env_")) return "env_tile";
  if (archetype.startsWith("hud_")) return "hud_bar";
  if (archetype === "audio_music" || archetype === "audio_sfx") return "pickup_medal";
  return "env_tile";
}

export function renderActionSpriteSvg(
  archetype: ActionSpriteArchetype,
  primaryColor: string,
  secondaryColor: string,
  frame: SoldierFrame = "idle",
): string {
  const key = `${archetype}|${primaryColor}|${secondaryColor}|${frame}`;
  const cached = svgCache.get(key);
  if (cached) return cached;

  const matrixKey = resolveMatrixKey(archetype, frame);
  const rows = MATRICES[matrixKey] ?? MATRICES.soldier_idle;

  const palette: Record<string, string> = {
    k: "#0f172a",
    p: primaryColor || "#38bdf8",
    s: secondaryColor || "#facc15",
    w: "#f8fafc",
    m: "#64748b",
    d: "#334155",
    f: "#fed7aa",
    r: "#ef4444",
    y: "#fde047",
    c: "#22d3ee",
    g: "#22c55e",
  };

  let rects = "";
  for (let y = 0; y < rows.length; y++) {
    const row = rows[y];
    let x = 0;
    while (x < row.length) {
      const ch = row[x];
      if (ch === "." || !palette[ch]) {
        x++;
        continue;
      }
      let run = 1;
      while (x + run < row.length && row[x + run] === ch) {
        run++;
      }
      rects += `<rect x="${x}" y="${y}" width="${run}" height="1" fill="${palette[ch]}"/>`;
      x += run;
    }
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" shape-rendering="crispEdges">${rects}</svg>`;
  svgCache.set(key, svg);
  return svg;
}

export function buildActionSoldierCostumes(
  archetype: ActionSpriteArchetype,
  primaryColor: string,
  secondaryColor: string,
  variantColors?: [string, string],
): CharacterCostume[] {
  const frames: SoldierFrame[] = ["idle", "run", "jump", "shoot", "crouch", "hurt"];
  const list: CharacterCostume[] = frames.map((frame, i) => ({
    id: `act_${frame}_${i}`,
    name: frame === "idle" ? "costume1" : frame,
    kind: "svg",
    svgMarkup: renderActionSpriteSvg(archetype, primaryColor, secondaryColor, frame),
  }));
  if (variantColors) {
    list.push({
      id: "act_alt_variant",
      name: "costume2",
      kind: "svg",
      svgMarkup: renderActionSpriteSvg(archetype, variantColors[0], variantColors[1], "idle"),
    });
  }
  return list;
}
