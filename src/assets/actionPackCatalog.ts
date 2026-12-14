import {
  AssetSubKind,
  BackdropThemeId,
  BehaviorType,
  MusicLoopId,
  ObjectKind,
  ObjectShape,
  SoundPresetId,
} from "../types/game";
import type { ActionSpriteArchetype } from "./actionPackSprites";
import type {
  AssetActionType,
  AssetCategoryId,
  AssetIconGlyph,
  HudActionId,
} from "./assetCatalog";

export interface ActionPackCatalogEntry {
  id: string;
  label: string;
  category: AssetCategoryId;
  legacyCategory: "characters" | "world" | "lights";
  kind: ObjectKind;
  shape: ObjectShape;
  subKind?: AssetSubKind;
  behavior: BehaviorType;
  color: string;
  secondaryColor: string;
  dimension: "2d" | "3d" | "both";
  description: string;
  tags: string[];
  iconGlyph: AssetIconGlyph;
  actionType: AssetActionType;
  isActionPack: true;
  actionGroup:
    | "soldier_heroes"
    | "enemy_soldiers"
    | "robots_machines"
    | "bosses"
    | "weapons"
    | "projectiles_fx"
    | "pickups"
    | "vehicles_aircraft"
    | "environment"
    | "backdrops"
    | "hud_ui"
    | "audio";
  actionArchetype: ActionSpriteArchetype;
  bossPhases?: number;
  weaponId?: string;
  hudAction?: HudActionId;
  soundPreset?: SoundPresetId;
  musicTrack?: MusicLoopId;
  backdropTheme?: BackdropThemeId;
  points?: number;
  speed?: number;
  animStyle?: "none" | "bob" | "spin" | "pulse";
  sizeScale?: number;
}

function legacyCat(category: AssetCategoryId): "characters" | "world" | "lights" {
  if (category === "characters_enemies" || category === "goals_collectibles") return "characters";
  if (category === "lights_fx") return "lights";
  return "world";
}

function mk(
  partial: Omit<ActionPackCatalogEntry, "legacyCategory" | "isActionPack" | "dimension"> & {
    dimension?: "2d" | "3d" | "both";
  },
): ActionPackCatalogEntry {
  return {
    ...partial,
    legacyCategory: legacyCat(partial.category),
    dimension: partial.dimension ?? "both",
    isActionPack: true,
    tags: Array.from(new Set([...partial.tags, "action_pack", "pixel"])),
  };
}

// 1. SOLDIER HEROES (12) — with idle/run/jump/shoot/crouch/hurt frames & color variants
const SOLDIER_HEROES_DATA: Array<[string, string, string, string, string, number]> = [
  ["ap_hero_commando", "Commando Striker", "#22c55e", "#f97316", "Jungle commando with bandana & rifle (6 anim frames)", 255],
  ["ap_hero_desert", "Desert Ranger", "#eab308", "#dc2626", "Sand-camo trooper with goggles & tactical vest", 260],
  ["ap_hero_cyber", "Cyber Gunner", "#0ea5e9", "#22d3ee", "Neon-visored futuristic pulse soldier", 270],
  ["ap_hero_frost", "Frost Operative", "#e2e8f0", "#38bdf8", "Arctic white-coat elite marksman", 250],
  ["ap_hero_stealth", "Stealth Recon", "#334155", "#a855f7", "Shadow night-ops infiltrator unit", 285],
  ["ap_hero_jungle", "Vanguard Scout", "#16a34a", "#facc15", "Agile emerald jungle guerrilla fighter", 275],
  ["ap_hero_medic", "Combat Medic", "#f8fafc", "#ef4444", "Armored field medic specialist", 250],
  ["ap_hero_orbit", "Orbit Marine", "#2563eb", "#facc15", "Zero-G pressurized starship marine", 260],
  ["ap_hero_demo", "Demolition Ace", "#dc2626", "#facc15", "Heavy ordnance rocket & grenade trooper", 240],
  ["ap_hero_trench", "Trench Raider", "#78716c", "#f59e0b", "Armored frontline bunker breacher", 245],
  ["ap_hero_flame", "Pyro Specialist", "#ea580c", "#fde047", "Heat-shielded thermal flamethrower hero", 250],
  ["ap_hero_mechpilot", "Mech Squadron Ace", "#6366f1", "#f43f5e", "Flight-suit ace commander hero", 275],
];

const SOLDIER_HEROES: ActionPackCatalogEntry[] = SOLDIER_HEROES_DATA.map(
  ([id, label, color, secondaryColor, description, speed]) =>
    mk({
      id,
      label,
      category: "characters_enemies",
      kind: "player",
      shape: "sprite_hero",
      behavior: "player",
      color,
      secondaryColor,
      description,
      tags: ["soldier", "hero", "player", "commando", "frames"],
      iconGlyph: "hero",
      actionType: "spawn",
      actionGroup: "soldier_heroes",
      actionArchetype: "soldier_hero",
      speed,
    }),
);

// 2. ENEMY SOLDIERS (20) — across Red, Green, and Blue squads
const ENEMY_SOLDIERS_SPECS: Array<{
  id: string;
  label: string;
  squad: "red" | "green" | "blue";
  role: string;
  arch: ActionSpriteArchetype;
  behavior: BehaviorType;
  kind: ObjectKind;
  speed: number;
  scale?: number;
}> = [
  { id: "ap_en_red_rifle", label: "Red Rifleman", squad: "red", role: "rifleman", arch: "enemy_rifle", behavior: "enemy_patrol", kind: "enemy", speed: 105 },
  { id: "ap_en_green_rifle", label: "Green Rifleman", squad: "green", role: "rifleman", arch: "enemy_rifle", behavior: "enemy_patrol", kind: "enemy", speed: 110 },
  { id: "ap_en_blue_rifle", label: "Blue Rifleman", squad: "blue", role: "rifleman", arch: "enemy_rifle", behavior: "enemy_patrol", kind: "enemy", speed: 115 },
  { id: "ap_en_red_shield", label: "Red Shield Bearer", squad: "red", role: "shield", arch: "enemy_shield", behavior: "enemy_patrol", kind: "enemy", speed: 80, scale: 1.1 },
  { id: "ap_en_green_shield", label: "Green Shield Bearer", squad: "green", role: "shield", arch: "enemy_shield", behavior: "enemy_patrol", kind: "enemy", speed: 82, scale: 1.1 },
  { id: "ap_en_blue_shield", label: "Blue Shield Bearer", squad: "blue", role: "shield", arch: "enemy_shield", behavior: "enemy_patrol", kind: "enemy", speed: 84, scale: 1.1 },
  { id: "ap_en_red_knife", label: "Red Knife Rusher", squad: "red", role: "knife", arch: "enemy_knife", behavior: "enemy_chase", kind: "enemy", speed: 175 },
  { id: "ap_en_green_knife", label: "Green Knife Rusher", squad: "green", role: "knife", arch: "enemy_knife", behavior: "enemy_chase", kind: "enemy", speed: 180 },
  { id: "ap_en_blue_knife", label: "Blue Knife Rusher", squad: "blue", role: "knife", arch: "enemy_knife", behavior: "enemy_chase", kind: "enemy", speed: 185 },
  { id: "ap_en_red_grenadier", label: "Red Grenadier", squad: "red", role: "grenadier", arch: "enemy_grenadier", behavior: "shooter", kind: "shooter", speed: 85 },
  { id: "ap_en_green_grenadier", label: "Green Grenadier", squad: "green", role: "grenadier", arch: "enemy_grenadier", behavior: "shooter", kind: "shooter", speed: 85 },
  { id: "ap_en_red_sniper", label: "Red Sniper", squad: "red", role: "sniper", arch: "enemy_sniper", behavior: "shooter", kind: "shooter", speed: 60 },
  { id: "ap_en_blue_sniper", label: "Blue Sniper", squad: "blue", role: "sniper", arch: "enemy_sniper", behavior: "shooter", kind: "shooter", speed: 60 },
  { id: "ap_en_red_jetpack", label: "Red Jetpack Trooper", squad: "red", role: "jetpack", arch: "enemy_jetpack", behavior: "enemy_chase", kind: "enemy", speed: 145 },
  { id: "ap_en_green_jetpack", label: "Green Jetpack Trooper", squad: "green", role: "jetpack", arch: "enemy_jetpack", behavior: "enemy_chase", kind: "enemy", speed: 150 },
  { id: "ap_en_blue_jetpack", label: "Blue Jetpack Trooper", squad: "blue", role: "jetpack", arch: "enemy_jetpack", behavior: "enemy_chase", kind: "enemy", speed: 155 },
  { id: "ap_en_red_heavy", label: "Red Heavy Gunner", squad: "red", role: "heavy", arch: "enemy_heavy", behavior: "shooter", kind: "shooter", speed: 70, scale: 1.25 },
  { id: "ap_en_blue_heavy", label: "Blue Heavy Gunner", squad: "blue", role: "heavy", arch: "enemy_heavy", behavior: "shooter", kind: "shooter", speed: 72, scale: 1.25 },
  { id: "ap_en_red_cmdr", label: "Red Squad Commander", squad: "red", role: "commander", arch: "enemy_commander", behavior: "enemy_chase", kind: "enemy", speed: 120, scale: 1.2 },
  { id: "ap_en_blue_cmdr", label: "Blue Squad Commander", squad: "blue", role: "commander", arch: "enemy_commander", behavior: "enemy_chase", kind: "enemy", speed: 125, scale: 1.2 },
];

const SQUAD_COLORS = {
  red: ["#dc2626", "#facc15"],
  green: ["#16a34a", "#fde047"],
  blue: ["#2563eb", "#38bdf8"],
} as const;

const ENEMY_SOLDIERS: ActionPackCatalogEntry[] = ENEMY_SOLDIERS_SPECS.map((s) =>
  mk({
    id: s.id,
    label: s.label,
    category: "characters_enemies",
    kind: s.kind,
    shape: "sprite_hero",
    behavior: s.behavior,
    color: SQUAD_COLORS[s.squad][0],
    secondaryColor: SQUAD_COLORS[s.squad][1],
    description: `${s.squad.toUpperCase()} squad ${s.role} combatant`,
    tags: ["enemy", "soldier", s.squad, s.role, "squad"],
    iconGlyph: s.kind === "shooter" ? "turret" : "knight",
    actionType: "spawn",
    actionGroup: "enemy_soldiers",
    actionArchetype: s.arch,
    speed: s.speed,
    sizeScale: s.scale,
    animStyle: s.role === "jetpack" ? "bob" : "none",
  }),
);

// 3. ROBOTS & MACHINES (20)
const ROBOTS_SPECS: Array<[string, string, ActionSpriteArchetype, ObjectKind, BehaviorType, string, string, number?]> = [
  ["ap_bot_turret_std", "Auto-Sentry Turret", "robot_turret", "shooter", "shooter", "#64748b", "#ef4444"],
  ["ap_bot_turret_laser", "Laser Tripod Turret", "robot_turret", "shooter", "shooter", "#334155", "#22d3ee"],
  ["ap_bot_turret_twin", "Twin-Barrel Bunker Gun", "robot_turret", "shooter", "shooter", "#475569", "#f97316", 1.15],
  ["ap_bot_turret_ceiling", "Ceiling Defense Pod", "robot_turret", "shooter", "shooter", "#1e293b", "#f43f5e"],
  ["ap_bot_drone_recon", "Recon Scout Drone", "robot_drone", "enemy", "enemy_chase", "#0ea5e9", "#fde047"],
  ["ap_bot_drone_bomber", "Cluster Bomb Drone", "robot_drone", "shooter", "shooter", "#ea580c", "#facc15"],
  ["ap_bot_drone_shield", "Aegis Shield Drone", "robot_drone", "enemy", "enemy_patrol", "#3b82f6", "#a5f3fc"],
  ["ap_bot_drone_cryo", "Cryo Frost Drone", "robot_drone", "enemy", "enemy_chase", "#38bdf8", "#f8fafc"],
  ["ap_bot_drone_pyro", "Pyro Flame Drone", "robot_drone", "shooter", "shooter", "#dc2626", "#fbbf24"],
  ["ap_bot_walker_scout", "Light Scout Walker", "robot_walker", "enemy", "enemy_patrol", "#475569", "#facc15", 1.15],
  ["ap_bot_walker_assault", "Bipedal Assault Walker", "robot_walker", "shooter", "shooter", "#334155", "#ef4444", 1.25],
  ["ap_bot_walker_rail", "Railgun Mech Walker", "robot_mech", "shooter", "shooter", "#6366f1", "#22d3ee", 1.3],
  ["ap_bot_tank_mini", "Tracked Mini-Tank", "robot_tank", "enemy", "enemy_patrol", "#3f6212", "#facc15", 1.15],
  ["ap_bot_tank_heavy", "Siege Cannon Tank", "robot_tank", "shooter", "shooter", "#475569", "#f97316", 1.35],
  ["ap_bot_tank_missile", "MLRS Rocket Tank", "robot_tank", "shooter", "shooter", "#991b1b", "#fde047", 1.3],
  ["ap_bot_tank_tesla", "Tesla Shock Tank", "robot_tank", "shooter", "shooter", "#1d4ed8", "#38bdf8", 1.25],
  ["ap_bot_shredder", "Tracked Saw Shredder", "robot_tank", "enemy", "enemy_chase", "#b91c1c", "#cbd5e1"],
  ["ap_bot_repair", "Field Repair Bot", "robot_drone", "prop", "none", "#10b981", "#fef08a"],
  ["ap_bot_core", "Bunker Power Generator", "robot_turret", "obstacle", "obstacle", "#0f766e", "#22d3ee", 1.2],
  ["ap_bot_drill", "Subterranean Drill Rig", "robot_mech", "enemy", "enemy_patrol", "#a16207", "#ef4444", 1.3],
];

const ROBOTS_MACHINES: ActionPackCatalogEntry[] = ROBOTS_SPECS.map(
  ([id, label, arch, kind, behavior, color, secondaryColor, sizeScale]) =>
    mk({
      id,
      label,
      category: "characters_enemies",
      kind,
      shape: arch === "robot_drone" ? "sphere" : "box",
      behavior,
      color,
      secondaryColor,
      description: `Segmented mechanical ${label.toLowerCase()}`,
      tags: ["robot", "machine", "mech", kind, "scifi"],
      iconGlyph: kind === "shooter" ? "turret" : "bot",
      actionType: "spawn",
      actionGroup: "robots_machines",
      actionArchetype: arch,
      sizeScale,
      animStyle: arch === "robot_drone" ? "bob" : "none",
    }),
);

// 4. BOSSES (10) — large multi-part bosses with health bar & 3 attack phases
const BOSS_SPECS: Array<[string, string, ActionSpriteArchetype, string, string]> = [
  ["ap_boss_spider", "Arachno-Mech MK-IX", "boss_spider", "#be123c", "#facc15"],
  ["ap_boss_battleship", "Ironclad Dreadnought", "boss_battleship", "#334155", "#38bdf8"],
  ["ap_boss_train", "Sandstorm Battle Train", "boss_train", "#b45309", "#ef4444"],
  ["ap_boss_heli", "Valkyrie Gunship", "boss_heli", "#475569", "#f97316"],
  ["ap_boss_core", "Omega Fortress Core", "boss_core", "#7c3aed", "#22d3ee"],
  ["ap_boss_magma", "Magma Reactor Titan", "boss_core", "#dc2626", "#fde047"],
  ["ap_boss_carrier", "Arctic Sky Carrier", "boss_battleship", "#0284c7", "#f8fafc"],
  ["ap_boss_hive", "Xenon Hive Queen", "boss_spider", "#65a30d", "#ec4899"],
  ["ap_boss_orbit", "Orbital Laser Satellite", "boss_core", "#1d4ed8", "#22d3ee"],
  ["ap_boss_colossus", "Titan Siege Colossus", "boss_spider", "#52525b", "#f43f5e"],
];

const BOSSES: ActionPackCatalogEntry[] = BOSS_SPECS.map(([id, label, arch, color, secondaryColor]) =>
  mk({
    id,
    label,
    category: "characters_enemies",
    kind: "enemy",
    shape: "box",
    behavior: "shooter",
    color,
    secondaryColor,
    description: `3-phase multi-part boss (${label}) with health bar`,
    tags: ["boss", "giant", "3phase", "mech", "healthbar"],
    iconGlyph: "yeti",
    actionType: "spawn",
    actionGroup: "bosses",
    actionArchetype: arch,
    bossPhases: 3,
    sizeScale: 2.1,
    points: 100,
    speed: 75,
  }),
);

// 5. WEAPONS (25)
const WEAPON_SPECS: Array<[string, string, ActionSpriteArchetype, string, string, SoundPresetId]> = [
  ["ap_wpn_pistol_tac", "Tactical 9mm Pistol", "weapon_pistol", "#64748b", "#facc15", "pistol"],
  ["ap_wpn_pistol_heavy", "Magnum Sidearm", "weapon_pistol", "#334155", "#f97316", "pistol"],
  ["ap_wpn_pistol_twin", "Dual Burst Pistols", "weapon_pistol", "#0ea5e9", "#f8fafc", "pistol"],
  ["ap_wpn_rifle_assault", "Vanguard Assault Rifle", "weapon_rifle", "#475569", "#22c55e", "rifle"],
  ["ap_wpn_rifle_carbine", "Spec-Ops Carbine", "weapon_rifle", "#1e293b", "#38bdf8", "rifle"],
  ["ap_wpn_rifle_burst", "Pulse Burst Rifle", "weapon_rifle", "#4f46e5", "#22d3ee", "rifle"],
  ["ap_wpn_rifle_sniper", "Longshot Rail Sniper", "weapon_rifle", "#334155", "#ef4444", "laser"],
  ["ap_wpn_shotgun_pump", "Combat Pump Shotgun", "weapon_shotgun", "#78350f", "#f59e0b", "shotgun"],
  ["ap_wpn_shotgun_auto", "Breacher Auto-Shotgun", "weapon_shotgun", "#991b1b", "#facc15", "shotgun"],
  ["ap_wpn_shotgun_riot", "Shockwave Scattergun", "weapon_shotgun", "#0284c7", "#e0f2fe", "shotgun"],
  ["ap_wpn_mg_heavy", "Vulcan Heavy MG", "weapon_mg", "#52525b", "#facc15", "rifle"],
  ["ap_wpn_mg_minigun", "Rotary Gatling Minigun", "weapon_mg", "#334155", "#ef4444", "rifle"],
  ["ap_wpn_mg_smg", "Rapid Vector SMG", "weapon_mg", "#0f766e", "#a7f3d0", "pistol"],
  ["ap_wpn_rocket_rpg", "Ember Rocket Launcher", "weapon_rocket", "#15803d", "#ef4444", "rocket"],
  ["ap_wpn_rocket_quad", "Quad Homing Pod", "weapon_rocket", "#475569", "#f97316", "rocket"],
  ["ap_wpn_rocket_hydra", "Spread Salvo Launcher", "weapon_rocket", "#b91c1c", "#fde047", "rocket"],
  ["ap_wpn_laser_beam", "Hyperion Laser Cannon", "weapon_laser", "#2563eb", "#22d3ee", "laser"],
  ["ap_wpn_laser_plasma", "Ion Plasma Repeater", "weapon_laser", "#7c3aed", "#e879f9", "laser"],
  ["ap_wpn_laser_nova", "Overdrive Nova Cannon", "weapon_laser", "#ec4899", "#fef08a", "laser"],
  ["ap_wpn_flamer_std", "Pyro Flamethrower", "weapon_flamer", "#ea580c", "#fde047", "flamer"],
  ["ap_wpn_flamer_cryo", "Cryo Freeze Thrower", "weapon_flamer", "#0ea5e9", "#e0f2fe", "flamer"],
  ["ap_wpn_grenade_frag", "M67 Frag Grenade", "weapon_grenade", "#3f6212", "#ef4444", "explosion"],
  ["ap_wpn_grenade_plasma", "Arc Plasma Grenade", "weapon_grenade", "#1d4ed8", "#22d3ee", "explosion"],
  ["ap_wpn_grenade_flash", "Concussion Shock Bomb", "weapon_grenade", "#f59e0b", "#f8fafc", "explosion"],
  ["ap_wpn_knife_tactical", "Carbon Combat Knife", "weapon_pistol", "#94a3b8", "#38bdf8", "melee"],
];

const WEAPONS: ActionPackCatalogEntry[] = WEAPON_SPECS.map(
  ([id, label, arch, color, secondaryColor, sfx]) =>
    mk({
      id,
      label,
      category: "goals_collectibles",
      kind: "coin",
      shape: "sprite_gem",
      behavior: "collectible",
      color,
      secondaryColor,
      description: `Action weapon pickup (${sfx}) with muzzle flash & projectile`,
      tags: ["weapon", "gun", sfx, "armory", "pickup"],
      iconGlyph: "powerup",
      actionType: "spawn",
      actionGroup: "weapons",
      actionArchetype: arch,
      weaponId: id,
      soundPreset: sfx,
      points: 5,
      animStyle: "bob",
    }),
);

// 6. PROJECTILES & FX (40)
const FX_SPECS: Array<[string, string, ActionSpriteArchetype, string, string]> = [
  ["ap_fx_bullet_9mm", "9mm Brass Tracer", "fx_bullet", "#facc15", "#fef08a"],
  ["ap_fx_bullet_heavy", "Heavy 50-Cal Slug", "fx_bullet", "#f97316", "#f8fafc"],
  ["ap_fx_bullet_buckshot", "Triple Buckshot Spread", "fx_bullet", "#ef4444", "#fde047"],
  ["ap_fx_bullet_silver", "Armor-Piercing Bolt", "fx_bullet", "#cbd5e1", "#38bdf8"],
  ["ap_fx_rocket_std", "Smoke-Trail Rocket", "fx_rocket", "#ef4444", "#f8fafc"],
  ["ap_fx_rocket_homing", "Homing Seeker Missile", "fx_rocket", "#f59e0b", "#22d3ee"],
  ["ap_fx_rocket_torpedo", "Naval Deck Torpedo", "fx_rocket", "#0284c7", "#e0f2fe"],
  ["ap_fx_grenade_arc", "Spinning Frag Projectile", "weapon_grenade", "#4d7c0f", "#ef4444"],
  ["ap_fx_grenade_emp", "EMP Pulse Grenade", "weapon_grenade", "#3b82f6", "#22d3ee"],
  ["ap_fx_laser_cyan", "Cyan Hyper Laser Beam", "fx_laser", "#06b6d4", "#e0f2fe"],
  ["ap_fx_laser_crimson", "Crimson Rail Beam", "fx_laser", "#ef4444", "#fef08a"],
  ["ap_fx_laser_violet", "Violet Ion Beam", "fx_laser", "#a855f7", "#f5d0fe"],
  ["ap_fx_orb_plasma", "Plasma Energy Ball", "fx_laser", "#22d3ee", "#f8fafc"],
  ["ap_fx_orb_enemy", "Hostile Crimson Orb", "fx_bullet", "#f43f5e", "#fde047"],
  ["ap_fx_orb_spiral", "Boss Spiral Bullet", "fx_bullet", "#ec4899", "#fef08a"],
  ["ap_fx_flame_jet", "Napalm Flame Jet", "fx_explosion", "#f97316", "#fde047"],
  ["ap_fx_cryo_mist", "Subzero Cryo Blast", "fx_smoke", "#38bdf8", "#f0f9ff"],
  ["ap_fx_exp_small", "Mini Spark Explosion", "fx_explosion", "#f97316", "#fde047"],
  ["ap_fx_exp_med", "Fireball Blast FX", "fx_explosion", "#ef4444", "#fef08a"],
  ["ap_fx_exp_mega", "Mega Dreadnought Boom", "fx_explosion", "#dc2626", "#f8fafc"],
  ["ap_fx_exp_plasma", "Blue Plasma Detonation", "fx_explosion", "#3b82f6", "#a5f3fc"],
  ["ap_fx_exp_acid", "Toxic Hive Pop FX", "fx_explosion", "#84cc16", "#ecfccb"],
  ["ap_fx_muzzle_orange", "Muzzle Flash Burst", "fx_muzzle", "#f59e0b", "#fef9c3"],
  ["ap_fx_muzzle_blue", "Plasma Muzzle Flash", "fx_muzzle", "#22d3ee", "#f8fafc"],
  ["ap_fx_muzzle_red", "Heavy Cannon Flash", "fx_muzzle", "#ef4444", "#fde047"],
  ["ap_fx_spark_metal", "Armor Ricochet Sparks", "fx_spark", "#fde047", "#f8fafc"],
  ["ap_fx_spark_electric", "Tesla Arc Sparks", "fx_spark", "#38bdf8", "#e0f2fe"],
  ["ap_fx_spark_shield", "Shield Deflect Flash", "fx_spark", "#60a5fa", "#f8fafc"],
  ["ap_fx_smoke_trail", "Rocket Exhaust Smoke", "fx_smoke", "#94a3b8", "#e2e8f0"],
  ["ap_fx_smoke_black", "Diesel Tank Smoke", "fx_smoke", "#475569", "#94a3b8"],
  ["ap_fx_smoke_dust", "Landing Dust Puff", "fx_smoke", "#d6d3d1", "#f5f5f4"],
  ["ap_fx_casing_brass", "Ejected Brass Casings", "fx_bullet", "#eab308", "#fef08a"],
  ["ap_fx_casing_shell", "Red Shotgun Shells", "fx_bullet", "#dc2626", "#facc15"],
  ["ap_fx_hit_flash", "Clean Impact Flash", "fx_spark", "#f8fafc", "#fde047"],
  ["ap_fx_shockwave", "Sonic Shockwave Ring", "fx_spark", "#22d3ee", "#a855f7"],
  ["ap_fx_shake_heavy", "Screen Shake Trigger FX", "fx_explosion", "#f97316", "#f8fafc"],
  ["ap_fx_emp_wave", "EMP Disruption Pulse", "fx_laser", "#6366f1", "#22d3ee"],
  ["ap_fx_thruster_jet", "Jet Afterburner Flame", "fx_explosion", "#38bdf8", "#fde047"],
  ["ap_fx_dash_ghost", "Dodge Roll Afterimage", "fx_smoke", "#22d3ee", "#818cf8"],
  ["ap_fx_beam_warning", "Boss Laser Telegraph", "fx_laser", "#f43f5e", "#fda4af"],
];

const PROJECTILES_FX: ActionPackCatalogEntry[] = FX_SPECS.map(
  ([id, label, arch, color, secondaryColor]) =>
    mk({
      id,
      label,
      category: "lights_fx",
      kind: "prop",
      shape: arch === "fx_smoke" ? "fx_smoke" : arch === "fx_explosion" || arch === "fx_muzzle" ? "fx_explosion" : "fx_sparkles",
      subKind: arch === "fx_smoke" ? "fx_smoke" : arch === "fx_explosion" ? "fx_explosion" : "fx_sparkles",
      behavior: "none",
      color,
      secondaryColor,
      description: `Retro pixel ${label.toLowerCase()} effect`,
      tags: ["fx", "projectile", "vfx", "combat", "explosion"],
      iconGlyph: arch === "fx_smoke" ? "fx_smoke" : arch === "fx_explosion" ? "fx_explosion" : "fx_sparkles",
      actionType: "spawn",
      actionGroup: "projectiles_fx",
      actionArchetype: arch,
      animStyle: "pulse",
    }),
);

// 7. PICKUPS (20)
const PICKUP_SPECS: Array<[string, string, ActionSpriteArchetype, AssetSubKind | undefined, string, string, number]> = [
  ["ap_pk_ammo_clip", "Rifle Ammo Box", "pickup_ammo", undefined, "#16a34a", "#facc15", 2],
  ["ap_pk_ammo_shells", "Shotgun Shell Pack", "pickup_ammo", undefined, "#dc2626", "#fde047", 2],
  ["ap_pk_ammo_rockets", "Rocket Ordnance Crate", "pickup_ammo", undefined, "#ea580c", "#f8fafc", 3],
  ["ap_pk_ammo_plasma", "Plasma Energy Cell", "pickup_ammo", undefined, "#0ea5e9", "#a5f3fc", 3],
  ["ap_pk_medkit_small", "Field Bandage Pack", "pickup_medkit", "powerup_heal", "#f8fafc", "#ef4444", 1],
  ["ap_pk_medkit_large", "Trauma Medkit Crate", "pickup_medkit", "powerup_heal", "#ef4444", "#f8fafc", 2],
  ["ap_pk_armor_vest", "Tactical Kevlar Vest", "pickup_armor", "powerup_shield", "#3b82f6", "#e2e8f0", 3],
  ["ap_pk_armor_plate", "Heavy Titanium Plate", "pickup_armor", "powerup_shield", "#64748b", "#38bdf8", 5],
  ["ap_pk_crate_mg", "MG Supply Drop", "pickup_crate", undefined, "#475569", "#facc15", 5],
  ["ap_pk_crate_laser", "Laser Tech Crate", "pickup_crate", undefined, "#1d4ed8", "#22d3ee", 8],
  ["ap_pk_crate_flamer", "Thermal Fuel Crate", "pickup_crate", undefined, "#c2410c", "#fde047", 6],
  ["ap_pk_bomb_pack", "Screen-Clear Bomb", "weapon_grenade", undefined, "#f59e0b", "#ef4444", 5],
  ["ap_pk_shield_orb", "Deflector Shield Orb", "pickup_shield", "powerup_shield", "#22d3ee", "#f8fafc", 5],
  ["ap_pk_overdrive", "Double Damage Core", "pickup_shield", "powerup_speed", "#ec4899", "#fde047", 8],
  ["ap_pk_speed_boots", "Turbo Sprint Boost", "pickup_shield", "powerup_speed", "#10b981", "#fef08a", 4],
  ["ap_pk_extra_life", "1-UP Helmet Token", "pickup_medal", undefined, "#22c55e", "#facc15", 15],
  ["ap_pk_medal_valor", "Valor Star Medal", "pickup_medal", undefined, "#f59e0b", "#ef4444", 10],
  ["ap_pk_key_red", "Red Security Keycard", "pickup_keycard", undefined, "#ef4444", "#f8fafc", 5],
  ["ap_pk_key_blue", "Blue Security Keycard", "pickup_keycard", undefined, "#3b82f6", "#f8fafc", 5],
  ["ap_pk_key_gold", "Gold Master Keycard", "pickup_keycard", undefined, "#eab308", "#f8fafc", 10],
];

const PICKUPS: ActionPackCatalogEntry[] = PICKUP_SPECS.map(
  ([id, label, arch, subKind, color, secondaryColor, points]) =>
    mk({
      id,
      label,
      category: "goals_collectibles",
      kind: "coin",
      shape: arch === "pickup_keycard" ? "key" : arch === "pickup_medkit" ? "heart" : "powerup",
      subKind,
      behavior: "collectible",
      color,
      secondaryColor,
      description: `Action pickup: ${label}`,
      tags: ["pickup", "loot", "supply", "collectible"],
      iconGlyph: arch === "pickup_keycard" ? "key" : arch === "pickup_medkit" ? "heart" : "powerup",
      actionType: "spawn",
      actionGroup: "pickups",
      actionArchetype: arch,
      points,
      animStyle: "bob",
    }),
);

// 8. VEHICLES & AIRCRAFT (15)
const VEHICLE_SPECS: Array<[string, string, ActionSpriteArchetype, ObjectShape, ObjectKind, BehaviorType, string, string, number]> = [
  ["ap_veh_jet_striker", "Vanguard Strike Jet", "veh_jet", "plane_vehicle", "player", "player", "#38bdf8", "#f97316", 315],
  ["ap_veh_jet_stealth", "Phantom Stealth Wing", "veh_jet", "plane_vehicle", "player", "player", "#334155", "#22d3ee", 330],
  ["ap_veh_jet_interceptor", "Crimson Interceptor", "veh_jet", "plane_vehicle", "enemy", "enemy_patrol", "#dc2626", "#facc15", 190],
  ["ap_veh_bomber_heavy", "Stratosphere Bomber", "veh_jet", "plane_vehicle", "enemy", "enemy_patrol", "#475569", "#ef4444", 130],
  ["ap_veh_heli_attack", "Talon Attack Chopper", "veh_heli", "plane_vehicle", "mover", "mover", "#3f6212", "#facc15", 145],
  ["ap_veh_heli_rescue", "Medevac Chopper", "veh_heli", "plane_vehicle", "mover", "mover", "#f8fafc", "#ef4444", 135],
  ["ap_veh_tank_battle", "Ironclad Battle Tank", "veh_tank", "car", "mover", "mover", "#4d7c0f", "#fde047", 110],
  ["ap_veh_tank_desert", "Scorpion Desert Tank", "veh_tank", "car", "mover", "mover", "#d97706", "#334155", 115],
  ["ap_veh_jeep_recon", "Commando Recon Jeep", "veh_jeep", "car", "player", "player", "#16a34a", "#facc15", 285],
  ["ap_veh_apc_armored", "Troop Transport APC", "veh_tank", "car", "mover", "mover", "#475569", "#38bdf8", 120],
  ["ap_veh_truck_missile", "Mobile Rocket Truck", "veh_tank", "car", "shooter", "shooter", "#78350f", "#ef4444", 95],
  ["ap_veh_boat_gun", "Patrol Gunboat", "veh_boat", "boat", "mover", "mover", "#334155", "#f97316", 135],
  ["ap_veh_boat_hover", "Assault Hovercraft", "veh_boat", "boat", "player", "player", "#0284c7", "#22d3ee", 270],
  ["ap_veh_mech_suit", "Rideable Titan Exo-Suit", "robot_mech", "box", "player", "player", "#f59e0b", "#0ea5e9", 245],
  ["ap_veh_droppod", "Orbital Drop Pod", "veh_jet", "rocket", "prop", "none", "#64748b", "#ef4444", 0],
];

const VEHICLES_AIRCRAFT: ActionPackCatalogEntry[] = VEHICLE_SPECS.map(
  ([id, label, arch, shape, kind, behavior, color, secondaryColor, speed]) =>
    mk({
      id,
      label,
      category: "vehicles",
      kind,
      shape,
      behavior,
      color,
      secondaryColor,
      description: `Retro military ${label.toLowerCase()} (2D & 3D)`,
      tags: ["vehicle", "aircraft", "military", "combat"],
      iconGlyph: shape === "boat" ? "boat" : shape === "plane_vehicle" ? "plane" : shape === "rocket" ? "rocket" : "car",
      actionType: "spawn",
      actionGroup: "vehicles_aircraft",
      actionArchetype: arch,
      speed,
      sizeScale: 1.2,
    }),
);

// 9. ENVIRONMENT (60) — split 30 in platforms_terrain, 30 in props_nature
const ENV_PLATFORMS: Array<[string, string, ActionSpriteArchetype, ObjectKind, ObjectShape, BehaviorType, string, string, AssetSubKind?]> = [
  ["ap_env_bunker_wall", "Bunker Concrete Wall", "env_metal", "platform", "box", "platform", "#475569", "#94a3b8"],
  ["ap_env_metal_floor", "Riveted Steel Deck", "env_metal", "platform", "box", "platform", "#334155", "#cbd5e1"],
  ["ap_env_metal_grate", "Catwalk Metal Grate", "env_metal", "platform", "box", "platform", "#64748b", "#f59e0b"],
  ["ap_env_hazard_stripe", "Caution Stripe Girder", "env_metal", "platform", "box", "platform", "#eab308", "#0f172a"],
  ["ap_env_elevator_plat", "Bunker Cargo Lift", "env_metal", "mover", "box", "mover", "#0ea5e9", "#f8fafc"],
  ["ap_env_conveyor_ammo", "Munitions Belt", "env_metal", "platform", "conveyor", "platform", "#334155", "#f97316", "conveyor_right"],
  ["ap_env_blast_door", "Sealed Blast Door", "env_door", "platform", "box", "platform", "#475569", "#ef4444"],
  ["ap_env_key_door_red", "Red Keycard Door", "env_door", "platform", "box", "platform", "#991b1b", "#ef4444"],
  ["ap_env_key_door_blue", "Blue Keycard Door", "env_door", "platform", "box", "platform", "#1e40af", "#38bdf8"],
  ["ap_env_jungle_dirt", "Jungle Mud Ledge", "env_jungle", "platform", "box", "platform", "#15803d", "#78350f"],
  ["ap_env_jungle_temple", "Mossy Ruin Brick", "env_jungle", "platform", "box", "platform", "#4d7c0f", "#94a3b8"],
  ["ap_env_jungle_bridge", "Rope Canopy Bridge", "env_jungle", "platform", "bridge", "platform", "#92400e", "#16a34a"],
  ["ap_env_ship_deck", "Carrier Steel Hull", "env_ship", "platform", "box", "platform", "#1e293b", "#64748b"],
  ["ap_env_ship_hatch", "Armored Deck Hatch", "env_ship", "platform", "box", "platform", "#334155", "#facc15"],
  ["ap_env_cave_basalt", "Volcanic Cave Rock", "env_lava", "platform", "box", "platform", "#44403c", "#ea580c"],
  ["ap_env_cave_lava", "Magma River Floor", "env_lava", "obstacle", "lava", "obstacle", "#dc2626", "#fde047", "lava"],
  ["ap_env_snow_wall", "Arctic Glacier Block", "env_snow", "platform", "ice", "platform", "#7dd3fc", "#f8fafc", "ice"],
  ["ap_env_snow_bunker", "Snowy Steel Roof", "env_snow", "platform", "box", "platform", "#94a3b8", "#f8fafc"],
  ["ap_env_desert_sandbag", "Sandbag Barricade", "env_metal", "platform", "box", "platform", "#d97706", "#fde68a"],
  ["ap_env_desert_train", "Armored Train Flatcar", "env_metal", "mover", "box", "mover", "#78350f", "#f59e0b"],
  ["ap_env_space_hull", "Orbit Station Floor", "env_space", "platform", "box", "platform", "#1e1b4b", "#22d3ee"],
  ["ap_env_space_airlock", "Airlock Corridor Deck", "env_space", "platform", "box", "platform", "#312e81", "#a855f7"],
  ["ap_env_space_forcefield", "Energy Laser Bridge", "env_space", "platform", "box", "platform", "#0284c7", "#67e8f9"],
  ["ap_env_ruins_asphalt", "Cracked City Road", "env_ruins", "platform", "box", "platform", "#3f3f46", "#fde047"],
  ["ap_env_ruins_brick", "Shattered Brick Wall", "env_ruins", "platform", "breakable", "platform", "#9a3412", "#cbd5e1", "breakable"],
  ["ap_env_sewer_grate", "Toxic Sewer Walkway", "env_jungle", "platform", "box", "platform", "#3f6212", "#84cc16"],
  ["ap_env_sewer_sludge", "Radioactive Sludge", "env_lava", "obstacle", "lava", "obstacle", "#65a30d", "#bef264", "lava"],
  ["ap_env_hive_floor", "Alien Hive Chitin", "env_jungle", "platform", "box", "platform", "#4c1d95", "#a3e635"],
  ["ap_env_spring_pad", "Jump Booster Pad", "env_metal", "platform", "spring", "platform", "#22d3ee", "#facc15", "spring"],
  ["ap_env_crusher_piston", "Hydraulic Piston Trap", "env_metal", "obstacle", "falling_block", "obstacle", "#475569", "#ef4444", "falling"],
];

const ENV_PROPS: Array<[string, string, ActionSpriteArchetype, ObjectKind, ObjectShape, BehaviorType, string, string]> = [
  ["ap_prop_crate_ammo", "Destructible Wood Crate", "env_crate", "platform", "sprite_crate", "platform", "#b45309", "#78350f"],
  ["ap_prop_crate_steel", "Reinforced Ammo Box", "env_crate", "platform", "sprite_crate", "platform", "#475569", "#facc15"],
  ["ap_prop_crate_supply", "Parachute Supply Crate", "env_crate", "coin", "sprite_crate", "collectible", "#16a34a", "#f8fafc"],
  ["ap_prop_barrel_red", "Explosive Fuel Barrel", "env_barrel", "obstacle", "barrel", "obstacle", "#dc2626", "#fde047"],
  ["ap_prop_barrel_toxic", "Toxic Chemical Drum", "env_barrel", "obstacle", "barrel", "obstacle", "#65a30d", "#bef264"],
  ["ap_prop_barrel_oil", "Steel Oil Drum", "env_barrel", "platform", "barrel", "platform", "#334155", "#94a3b8"],
  ["ap_prop_ladder_steel", "Bunker Climb Ladder", "env_ladder", "prop", "fence", "none", "#64748b", "#facc15"],
  ["ap_prop_ladder_rope", "Helicopter Rope Ladder", "env_ladder", "prop", "fence", "none", "#a16207", "#fde68a"],
  ["ap_prop_railing", "Industrial Safety Rail", "env_metal", "prop", "fence", "none", "#eab308", "#334155"],
  ["ap_prop_barbed_wire", "Razor Wire Coil", "env_metal", "obstacle", "fence", "obstacle", "#94a3b8", "#ef4444"],
  ["ap_prop_radar_dish", "Base Comm Radar", "env_space", "prop", "cylinder", "none", "#cbd5e1", "#22d3ee"],
  ["ap_prop_console_term", "Tactical Terminal", "env_space", "prop", "box", "none", "#1e293b", "#22c55e"],
  ["ap_prop_switch_lever", "Blast Gate Switch", "env_door", "prop", "box", "none", "#475569", "#ef4444"],
  ["ap_prop_teleporter", "Quantum Teleporter Pad", "env_space", "goal", "crystal", "goal", "#7c3aed", "#22d3ee"],
  ["ap_prop_sandbags", "Forward Bunker Sandbags", "env_metal", "platform", "box", "platform", "#ca8a04", "#fef08a"],
  ["ap_prop_spotlight_post", "Watchtower Floodlight", "env_metal", "light", "light_spot", "none", "#facc15", "#334155"],
  ["ap_prop_jungle_fern", "Dense Jungle Fern", "env_jungle", "prop", "bush", "none", "#15803d", "#4ade80"],
  ["ap_prop_jungle_vine", "Hanging Canopy Vines", "env_jungle", "prop", "bush", "none", "#166534", "#84cc16"],
  ["ap_prop_cave_stalag", "Volcanic Stalagmite", "env_lava", "obstacle", "rock", "obstacle", "#57534e", "#f97316"],
  ["ap_prop_cave_crystal", "Glowing Lava Crystal", "env_lava", "prop", "crystal", "none", "#ea580c", "#fde047"],
  ["ap_prop_snow_antenna", "Arctic Weather Mast", "env_snow", "prop", "fence", "none", "#cbd5e1", "#38bdf8"],
  ["ap_prop_snow_icicle", "Frozen Bunker Icicles", "env_snow", "obstacle", "crystal", "obstacle", "#7dd3fc", "#f8fafc"],
  ["ap_prop_ship_anchor", "Steel Ship Anchor", "env_ship", "prop", "rock", "none", "#334155", "#94a3b8"],
  ["ap_prop_ship_cargo", "Naval Cargo Container", "env_ship", "platform", "box", "platform", "#0284c7", "#f8fafc"],
  ["ap_prop_space_server", "AI Core Server Rack", "env_space", "prop", "box", "none", "#0f172a", "#22d3ee"],
  ["ap_prop_space_solar", "Orbital Solar Array", "env_space", "prop", "box", "none", "#1d4ed8", "#facc15"],
  ["ap_prop_ruins_lamp", "Flickering Streetlamp", "env_ruins", "light", "light_point", "none", "#fde047", "#475569"],
  ["ap_prop_ruins_rubble", "Concrete Debris Pile", "env_ruins", "platform", "rock", "platform", "#52525b", "#94a3b8"],
  ["ap_prop_hostage_pod", "Captured Ally Pod", "env_door", "coin", "box", "collectible", "#22d3ee", "#facc15"],
  ["ap_prop_evac_beacon", "Evacuation Extraction Pad", "env_space", "goal", "sprite_flag", "goal", "#10b981", "#fde047"],
];

const ENVIRONMENT: ActionPackCatalogEntry[] = [
  ...ENV_PLATFORMS.map(([id, label, arch, kind, shape, behavior, color, secondaryColor, subKind]) =>
    mk({
      id,
      label,
      category: "platforms_terrain",
      kind,
      shape,
      subKind,
      behavior,
      color,
      secondaryColor,
      description: `Action environment tile: ${label}`,
      tags: ["environment", "tile", "platform", "level"],
      iconGlyph: shape === "lava" ? "platform_lava" : shape === "ice" ? "platform_ice" : shape === "spring" ? "spring" : "platform_box",
      actionType: "spawn",
      actionGroup: "environment",
      actionArchetype: arch,
    }),
  ),
  ...ENV_PROPS.map(([id, label, arch, kind, shape, behavior, color, secondaryColor]) =>
    mk({
      id,
      label,
      category: "props_nature",
      kind,
      shape,
      behavior,
      color,
      secondaryColor,
      description: `Action prop / cover: ${label}`,
      tags: ["prop", "cover", "environment", "destructible"],
      iconGlyph: arch === "env_barrel" ? "barrel" : arch === "env_crate" ? "crate" : arch === "env_ladder" ? "fence" : "rock",
      actionType: "spawn",
      actionGroup: "environment",
      actionArchetype: arch,
    }),
  ),
];

// 10. BACKDROPS (20)
const BACKDROP_SPECS: Array<[string, string, BackdropThemeId, string, string]> = [
  ["ap_bg_night_sea", "Night Sea & Moon", "night_sea", "#061124", "#bae6fd"],
  ["ap_bg_red_volcano", "Red Volcanic Cave", "volcano", "#450a0a", "#f97316"],
  ["ap_bg_deep_jungle", "Deep Jungle Canopy", "forest", "#14532d", "#4ade80"],
  ["ap_bg_desert_base", "Desert Forward Base", "desert", "#9a3412", "#fde047"],
  ["ap_bg_snow_fort", "Snowy Mountain Base", "snow", "#1e3a5f", "#e0f2fe"],
  ["ap_bg_deep_space", "Deep Space Sector", "space", "#030712", "#a855f7"],
  ["ap_bg_neon_city", "Futuristic Neon City", "night_city", "#1e1b4b", "#22d3ee"],
  ["ap_bg_city_ruins", "War-Torn City Ruins", "city_ruins", "#27272a", "#f97316"],
  ["ap_bg_orbit_ring", "Orbital Ring Station", "orbit_station", "#040814", "#38bdf8"],
  ["ap_bg_bunker_core", "Bunker Reactor Core", "bunker_core", "#0b0f17", "#ef4444"],
  ["ap_bg_storm_clouds", "Thunderstorm Front", "storm_clouds", "#1e293b", "#7dd3fc"],
  ["ap_bg_arctic_carrier", "Arctic Aircraft Carrier", "arctic_carrier", "#0c2d48", "#bae6fd"],
  ["ap_bg_sunset_convoy", "Sunset Desert Canyon", "sunset", "#7c2d12", "#fbbf24"],
  ["ap_bg_toxic_sewer", "Toxic Sewer Vault", "underwater", "#1a2e05", "#84cc16"],
  ["ap_bg_alien_hive", "Xenon Hive Tunnel", "volcano", "#2e1065", "#a3e635"],
  ["ap_bg_dawn_airbase", "Coastal Dawn Airbase", "sunset", "#1e3a8a", "#fb923c"],
  ["ap_bg_asteroid_belt", "Asteroid Gauntlet Void", "space", "#090d16", "#f59e0b"],
  ["ap_bg_moon_harbor", "Moonlit Naval Harbor", "night_sea", "#0f172a", "#fde047"],
  ["ap_bg_cyber_grid", "Synthwave Cyber Grid", "night_city", "#1e1b4b", "#ec4899"],
  ["ap_bg_ice_canyon", "Glacier Canyon Dusk", "snow", "#0f2942", "#67e8f9"],
];

const BACKDROPS: ActionPackCatalogEntry[] = BACKDROP_SPECS.map(
  ([id, label, backdropTheme, color, secondaryColor]) =>
    mk({
      id,
      label,
      category: "backgrounds_skyboxes",
      kind: "prop",
      shape: "box",
      behavior: "none",
      color,
      secondaryColor,
      description: `Parallax retro backdrop: ${label}`,
      tags: ["backdrop", "parallax", "skybox", "stage"],
      iconGlyph: backdropTheme === "volcano" ? "bg_volcano" : backdropTheme === "space" || backdropTheme === "orbit_station" ? "bg_space" : "bg_night_city",
      actionType: "backdrop",
      actionGroup: "backdrops",
      actionArchetype: "backdrop_card",
      backdropTheme,
    }),
);

// 11. HUD & UI (15)
const HUD_SPECS: Array<[string, string, HudActionId, string, string]> = [
  ["ap_hud_health", "Tactical Health Gauge", "toggle_health", "#ef4444", "#f8fafc"],
  ["ap_hud_ammo", "Ammo Clip Counter", "toggle_score", "#facc15", "#0f172a"],
  ["ap_hud_weapon_pistol", "Pistol Weapon Icon", "enable_full_hud", "#94a3b8", "#facc15"],
  ["ap_hud_weapon_mg", "MG Weapon Wheel Slot", "enable_full_hud", "#22c55e", "#f8fafc"],
  ["ap_hud_weapon_rocket", "Rocket Slot Badge", "enable_full_hud", "#f97316", "#fde047"],
  ["ap_hud_weapon_laser", "Laser Slot Badge", "enable_full_hud", "#22d3ee", "#e0f2fe"],
  ["ap_hud_boss_bar", "Boss Phase Health Bar", "boss_timer", "#dc2626", "#facc15"],
  ["ap_hud_score_combo", "Combo Multiplier HUD", "toggle_score", "#a855f7", "#fef08a"],
  ["ap_hud_lives_helmets", "Squad Lives Counter", "toggle_lives", "#38bdf8", "#f8fafc"],
  ["ap_hud_minimap", "Bunker Radar Minimap", "enable_full_hud", "#10b981", "#22d3ee"],
  ["ap_hud_mobile_pad", "Mobile Shoot & Jump Pad", "enable_action_buttons", "#f59e0b", "#22d3ee"],
  ["ap_hud_mobile_dash", "Mobile Dash & Bomb Pad", "toggle_joystick", "#ec4899", "#f8fafc"],
  ["ap_hud_keycards", "Keycard Belt Display", "enable_full_hud", "#eab308", "#38bdf8"],
  ["ap_hud_mission_timer", "Evac Countdown HUD", "toggle_timer", "#f97316", "#f8fafc"],
  ["ap_hud_clean_visor", "Minimal Combat Visor", "minimal_hud", "#64748b", "#22d3ee"],
];

const HUD_UI: ActionPackCatalogEntry[] = HUD_SPECS.map(
  ([id, label, hudAction, color, secondaryColor]) =>
    mk({
      id,
      label,
      category: "ui_hud",
      kind: "prop",
      shape: "box",
      behavior: "none",
      color,
      secondaryColor,
      description: `Action HUD preset: ${label}`,
      tags: ["hud", "ui", "arcade", "overlay"],
      iconGlyph: id.includes("mobile") ? "hud_joystick" : "hud_health",
      actionType: "hud",
      actionGroup: "hud_ui",
      actionArchetype: "hud_bar",
      hudAction,
    }),
);

// 12. AUDIO (30) — 22 SFX + 8 fast-paced Web Audio API music loops
const AUDIO_SFX_SPECS: Array<[string, string, SoundPresetId, string]> = [
  ["ap_sfx_pistol", "Pistol Crack SFX", "pistol", "#94a3b8"],
  ["ap_sfx_rifle", "Assault Rifle Burst SFX", "rifle", "#22c55e"],
  ["ap_sfx_shotgun", "Shotgun Boom SFX", "shotgun", "#f97316"],
  ["ap_sfx_rocket", "Rocket Whoosh SFX", "rocket", "#ef4444"],
  ["ap_sfx_laser", "Plasma Laser Zap SFX", "laser", "#22d3ee"],
  ["ap_sfx_flamer", "Flamer Torch Roar SFX", "flamer", "#ea580c"],
  ["ap_sfx_exp_small", "Spark Explosion SFX", "explosion", "#fbbf24"],
  ["ap_sfx_exp_mega", "Heavy Detonation SFX", "explosion", "#dc2626"],
  ["ap_sfx_reload", "Mag Click Reload SFX", "reload", "#cbd5e1"],
  ["ap_sfx_ammo_pick", "Ammo Crate Pickup SFX", "pickup", "#16a34a"],
  ["ap_sfx_heal_pick", "Medkit Restore SFX", "pickup", "#f43f5e"],
  ["ap_sfx_armor_pick", "Armor Equip SFX", "shield", "#3b82f6"],
  ["ap_sfx_powerup", "Overdrive Surge SFX", "powerup", "#a855f7"],
  ["ap_sfx_hit_spark", "Armor Impact Spark SFX", "hit", "#f59e0b"],
  ["ap_sfx_shield_block", "Shield Deflect SFX", "shield", "#67e8f9"],
  ["ap_sfx_dash_roll", "Dodge Roll Whoosh SFX", "dash", "#38bdf8"],
  ["ap_sfx_knife_slash", "Tactical Knife Slash SFX", "melee", "#e2e8f0"],
  ["ap_sfx_boss_roar", "Mech Boss Siren Roar SFX", "boss_roar", "#be123c"],
  ["ap_sfx_keycard", "Keycard Access Chime SFX", "keycard", "#facc15"],
  ["ap_sfx_door_open", "Blast Door Pneumatic SFX", "door_open", "#64748b"],
  ["ap_sfx_mission_win", "Mission Clear Fanfare SFX", "win", "#10b981"],
  ["ap_sfx_kia_lose", "Mission Failed Tone SFX", "lose", "#e11d48"],
];

const AUDIO_LOOP_SPECS: Array<[string, string, MusicLoopId, string]> = [
  ["ap_mus_assault", "Action Assault Music Loop", "action_assault", "#f97316"],
  ["ap_mus_jungle", "Jungle Ops Music Loop", "jungle_ops", "#16a34a"],
  ["ap_mus_carrier", "Steel Carrier Music Loop", "steel_carrier", "#0ea5e9"],
  ["ap_mus_volcano", "Volcano Siege Music Loop", "volcano_siege", "#dc2626"],
  ["ap_mus_convoy", "Desert Convoy Music Loop", "desert_convoy", "#eab308"],
  ["ap_mus_orbit", "Orbit Overdrive Music Loop", "orbit_overdrive", "#a855f7"],
  ["ap_mus_bunker", "Bunker Pulse Music Loop", "bunker_pulse", "#22d3ee"],
  ["ap_mus_boss", "Boss Overload Music Loop", "boss_overload", "#e11d48"],
];

const AUDIO_ITEMS: ActionPackCatalogEntry[] = [
  ...AUDIO_SFX_SPECS.map(([id, label, soundPreset, color]) =>
    mk({
      id,
      label,
      category: "sounds_music",
      kind: "prop",
      shape: "box",
      behavior: "none",
      color,
      secondaryColor: "#f8fafc",
      description: `Procedural Web Audio SFX: ${label}`,
      tags: ["audio", "sfx", "sound", soundPreset],
      iconGlyph: "sfx",
      actionType: "sound",
      actionGroup: "audio",
      actionArchetype: "audio_sfx",
      soundPreset,
    }),
  ),
  ...AUDIO_LOOP_SPECS.map(([id, label, musicTrack, color]) =>
    mk({
      id,
      label,
      category: "sounds_music",
      kind: "prop",
      shape: "box",
      behavior: "none",
      color,
      secondaryColor: "#facc15",
      description: `Fast-paced Web Audio loop: ${label}`,
      tags: ["audio", "music", "loop", "bgm", "fast"],
      iconGlyph: "music",
      actionType: "music",
      actionGroup: "audio",
      actionArchetype: "audio_music",
      musicTrack,
    }),
  ),
];

export const ACTION_PACK_ITEMS: ActionPackCatalogEntry[] = [
  ...SOLDIER_HEROES,
  ...ENEMY_SOLDIERS,
  ...ROBOTS_MACHINES,
  ...BOSSES,
  ...WEAPONS,
  ...PROJECTILES_FX,
  ...PICKUPS,
  ...VEHICLES_AIRCRAFT,
  ...ENVIRONMENT,
  ...BACKDROPS,
  ...HUD_UI,
  ...AUDIO_ITEMS,
];
