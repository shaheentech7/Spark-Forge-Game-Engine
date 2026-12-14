export type IronDawnDifficulty = "easy" | "normal" | "hard";

export type IronDawnWeaponId =
  | "pistol"
  | "machine_gun"
  | "shotgun"
  | "rocket_launcher"
  | "laser"
  | "flamethrower";

export type IronDawnEnemyKind =
  | "rifleman"
  | "shield"
  | "sniper"
  | "jetpack"
  | "turret"
  | "drone"
  | "miniboss"
  | "boss";

export type IronDawnStageMode =
  | "standard"
  | "vehicle_assault"
  | "autoscroll_chase"
  | "turret_defense"
  | "boss";

export type IronDawnPickupKind =
  | "health"
  | "armor"
  | "shield"
  | "speed"
  | "double_damage"
  | "extra_life"
  | "ammo_machine_gun"
  | "ammo_shotgun"
  | "ammo_rocket_launcher"
  | "ammo_laser"
  | "ammo_flamethrower"
  | "medal";

export interface IronDawnPlatformDef {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  kind: "solid" | "oneway" | "mover" | "elevator";
  rangeX?: number;
  rangeY?: number;
  speed?: number;
}

export interface IronDawnLadderDef {
  id: string;
  x: number;
  y: number;
  h: number;
}

export interface IronDawnPropDef {
  id: string;
  kind: "crate" | "tnt_barrel" | "hazard" | "checkpoint" | "secret" | "hostage" | "vehicle_ride";
  x: number;
  y: number;
  w?: number;
  h?: number;
  vehicleKind?: "jeep" | "mech";
}

export interface IronDawnEnemySpawn {
  id: string;
  kind: IronDawnEnemyKind;
  x: number;
  y: number;
  squad?: "red" | "green" | "blue";
  bossName?: string;
}

export interface IronDawnPickupSpawn {
  id: string;
  kind: IronDawnPickupKind;
  x: number;
  y: number;
}

export interface IronDawnMissionMeta {
  missionIndex: number; // 1..6
  id: string;
  name: string;
  codename: string;
  theme: "jungle" | "night_sea" | "volcano" | "snow" | "desert" | "orbit_station";
  skyTop: string;
  skyBottom: string;
  groundColor: string;
  accentColor: string;
  bossName: string;
  bossKind: "mech_spider" | "battleship_deck" | "magma_drill" | "cryo_gunship" | "war_train" | "orbital_core";
  musicTrack: string;
}

export interface IronDawnStageDef {
  id: string;
  missionIndex: number;
  stageInMission: number; // 1..4
  globalIndex: number; // 1..24
  name: string;
  mode: IronDawnStageMode;
  width: number;
  height: number;
  groundY: number;
  playerStartX: number;
  playerStartY: number;
  goalX: number;
  goalY: number;
  parTimeSec: number;
  tutorialHint?: string;
  platforms: IronDawnPlatformDef[];
  ladders: IronDawnLadderDef[];
  props: IronDawnPropDef[];
  enemies: IronDawnEnemySpawn[];
  pickups: IronDawnPickupSpawn[];
}

export interface IronDawnUpgrades {
  maxHealthBonus: number; // 0..3 (+25 HP per level)
  damageLevel: number; // 0..3 (+15% dmg per level)
  reloadLevel: number; // 0..3 (+15% fire rate per level)
  armorStart: number; // 0..2 (+25 starting armor per level)
}

export interface IronDawnProgress {
  unlockedStage: number; // 1..24
  starsByStage: Record<string, number>;
  highScoresByStage: Record<string, number>;
  medals: number;
  totalKills: number;
  totalHostages: number;
  totalSecrets: number;
  totalWins: number;
  difficulty: IronDawnDifficulty;
  coopEnabled: boolean;
  equippedHeroSkin: string;
  unlockedHeroSkins: string[];
  equippedWeaponSkin: string;
  unlockedWeaponSkins: string[];
  upgrades: IronDawnUpgrades;
  achievements: string[];
  soundMuted: boolean;
}
