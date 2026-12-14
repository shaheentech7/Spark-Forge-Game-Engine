import { IRON_DAWN_HERO_SKINS, IRON_DAWN_WEAPON_SKINS } from "./progressStore";
import { IRON_DAWN_MISSIONS } from "./levels";
import {
  IronDawnDifficulty,
  IronDawnPickupKind,
  IronDawnStageDef,
  IronDawnUpgrades,
  IronDawnWeaponId,
} from "./types";

export const IRON_DAWN_VIEW_W = 960;
export const IRON_DAWN_VIEW_H = 540;

export const IRON_DAWN_PHYSICS = {
  gravity: 1380,
  moveSpeed: 265,
  crouchSpeed: 130,
  rollSpeed: 460,
  rollDuration: 0.28,
  jumpVel: -545,
  doubleJumpVel: -485,
  ladderSpeed: 195,
};

export interface IDPlayerInput {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  jumpHeld: boolean;
  jumpJustPressed: boolean;
  shootHeld: boolean;
  grenadeJustPressed: boolean;
  meleeJustPressed: boolean;
  rollJustPressed: boolean;
  swapJustPressed: boolean;
}

export function createEmptyIDInput(): IDPlayerInput {
  return {
    left: false,
    right: false,
    up: false,
    down: false,
    jumpHeld: false,
    jumpJustPressed: false,
    shootHeld: false,
    grenadeJustPressed: false,
    meleeJustPressed: false,
    rollJustPressed: false,
    swapJustPressed: false,
  };
}

export interface IDWeaponStats {
  id: IronDawnWeaponId;
  label: string;
  cooldown: number;
  damage: number;
  speed: number;
  pellets: number;
  spreadRad: number;
  gravityFactor: number;
  maxLife: number;
  color: string;
  radius: number;
  isFlame?: boolean;
  isRocket?: boolean;
}

export const IRON_DAWN_WEAPONS: Record<IronDawnWeaponId, IDWeaponStats> = {
  pistol: {
    id: "pistol",
    label: "Pistol",
    cooldown: 0.24,
    damage: 16,
    speed: 620,
    pellets: 1,
    spreadRad: 0.02,
    gravityFactor: 0,
    maxLife: 1.1,
    color: "#fde047",
    radius: 4,
  },
  machine_gun: {
    id: "machine_gun",
    label: "Heavy MG",
    cooldown: 0.1,
    damage: 13,
    speed: 680,
    pellets: 1,
    spreadRad: 0.07,
    gravityFactor: 0,
    maxLife: 1.0,
    color: "#f97316",
    radius: 4.5,
  },
  shotgun: {
    id: "shotgun",
    label: "Shotgun",
    cooldown: 0.52,
    damage: 14,
    speed: 580,
    pellets: 5,
    spreadRad: 0.26,
    gravityFactor: 0,
    maxLife: 0.55,
    color: "#fb923c",
    radius: 4,
  },
  rocket_launcher: {
    id: "rocket_launcher",
    label: "Rocket",
    cooldown: 0.72,
    damage: 62,
    speed: 450,
    pellets: 1,
    spreadRad: 0.01,
    gravityFactor: 0.04,
    maxLife: 1.6,
    color: "#ef4444",
    radius: 7,
    isRocket: true,
  },
  laser: {
    id: "laser",
    label: "Pulse Laser",
    cooldown: 0.19,
    damage: 25,
    speed: 860,
    pellets: 1,
    spreadRad: 0,
    gravityFactor: 0,
    maxLife: 0.9,
    color: "#22d3ee",
    radius: 4.5,
  },
  flamethrower: {
    id: "flamethrower",
    label: "Flamer",
    cooldown: 0.065,
    damage: 8,
    speed: 370,
    pellets: 2,
    spreadRad: 0.22,
    gravityFactor: -0.08,
    maxLife: 0.42,
    color: "#fb923c",
    radius: 7,
    isFlame: true,
  },
};

const WEAPON_ORDER: IronDawnWeaponId[] = [
  "pistol",
  "machine_gun",
  "shotgun",
  "rocket_launcher",
  "laser",
  "flamethrower",
];

export interface IDPlayerState {
  slot: 1 | 2;
  active: boolean;
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  facingX: 1 | -1;
  aimX: number;
  aimY: number;
  grounded: boolean;
  onLadder: boolean;
  crouching: boolean;
  airJumpsLeft: number;
  rollTimer: number;
  invulnTimer: number;
  meleeTimer: number;
  shootCooldown: number;
  muzzleFlashTimer: number;
  hp: number;
  maxHp: number;
  armor: number;
  lives: number;
  weapon: IronDawnWeaponId;
  ammo: Record<IronDawnWeaponId, number>;
  grenades: number;
  shieldTimer: number;
  speedTimer: number;
  doubleDmgTimer: number;
  inVehicle: "none" | "jeep" | "mech";
  vehicleHp: number;
  spawnX: number;
  spawnY: number;
  animTime: number;
  color: string;
  accent: string;
}

export interface IDBullet {
  active: boolean;
  fromPlayer: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  gravity: number;
  damage: number;
  radius: number;
  life: number;
  color: string;
  isGrenade: boolean;
  isRocket: boolean;
  isFlame: boolean;
}

export interface IDParticle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
}

export interface IDPlatformRuntime {
  id: string;
  baseX: number;
  baseY: number;
  x: number;
  y: number;
  dx: number;
  dy: number;
  w: number;
  h: number;
  kind: "solid" | "oneway" | "mover" | "elevator";
  rangeX: number;
  rangeY: number;
  speed: number;
  phase: number;
}

export interface IDEnemyRuntime {
  id: string;
  kind: string;
  x: number;
  y: number;
  baseX: number;
  baseY: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  facingX: 1 | -1;
  shootTimer: number;
  aiTimer: number;
  phase: 1 | 2 | 3;
  alive: boolean;
  squad: "red" | "green" | "blue";
  bossName?: string;
}

export interface IDPropRuntime {
  id: string;
  kind: "crate" | "tnt_barrel" | "hazard" | "checkpoint" | "secret" | "hostage" | "vehicle_ride";
  x: number;
  y: number;
  w: number;
  h: number;
  hp: number;
  alive: boolean;
  activated: boolean;
  vehicleKind?: "jeep" | "mech";
}

export interface IDPickupRuntime {
  id: string;
  kind: IronDawnPickupKind;
  x: number;
  y: number;
  w: number;
  h: number;
  alive: boolean;
}

export interface IDSoundEvent {
  type:
    | "pistol"
    | "rifle"
    | "shotgun"
    | "rocket"
    | "laser"
    | "flamer"
    | "explosion"
    | "pickup"
    | "powerup"
    | "jump"
    | "melee"
    | "hit"
    | "boss_roar"
    | "win"
    | "lose";
}

export interface IDWorldState {
  stage: IronDawnStageDef;
  difficulty: IronDawnDifficulty;
  players: IDPlayerState[];
  platforms: IDPlatformRuntime[];
  props: IDPropRuntime[];
  enemies: IDEnemyRuntime[];
  pickups: IDPickupRuntime[];
  bullets: IDBullet[];
  particles: IDParticle[];
  bulletCursor: number;
  particleCursor: number;
  cameraX: number;
  autoScrollX: number;
  elapsed: number;
  score: number;
  combo: number;
  comboTimer: number;
  medalsCollected: number;
  kills: number;
  hostagesRescued: number;
  secretsFound: number;
  damageTaken: number;
  status: "playing" | "won" | "lost";
  events: IDSoundEvent[];
  damageMultiplier: number;
  fireRateMultiplier: number;
  weaponTint: string;
  screenShake: number;
  bannerText: string | null;
  bannerTimer: number;
}

const BULLET_POOL_SIZE = 240;
const PARTICLE_POOL_SIZE = 180;

function makeBulletPool(): IDBullet[] {
  return Array.from({ length: BULLET_POOL_SIZE }, () => ({
    active: false,
    fromPlayer: true,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    gravity: 0,
    damage: 10,
    radius: 4,
    life: 0,
    color: "#fde047",
    isGrenade: false,
    isRocket: false,
    isFlame: false,
  }));
}

function makeParticlePool(): IDParticle[] {
  return Array.from({ length: PARTICLE_POOL_SIZE }, () => ({
    active: false,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    size: 4,
    life: 0,
    maxLife: 0.4,
    color: "#facc15",
  }));
}

function spawnBullet(world: IDWorldState, spec: Omit<IDBullet, "active">): void {
  for (let i = 0; i < world.bullets.length; i++) {
    const idx = (world.bulletCursor + i) % world.bullets.length;
    const b = world.bullets[idx];
    if (!b.active) {
      Object.assign(b, spec, { active: true });
      world.bulletCursor = (idx + 1) % world.bullets.length;
      return;
    }
  }
  const overwrite = world.bullets[world.bulletCursor];
  Object.assign(overwrite, spec, { active: true });
  world.bulletCursor = (world.bulletCursor + 1) % world.bullets.length;
}

function spawnSparkBurst(
  world: IDWorldState,
  x: number,
  y: number,
  color: string,
  count = 8,
  speed = 180,
): void {
  for (let n = 0; n < count; n++) {
    const idx = world.particleCursor;
    world.particleCursor = (world.particleCursor + 1) % world.particles.length;
    const p = world.particles[idx];
    const ang = (Math.PI * 2 * n) / count + ((n * 19) % 7) * 0.1;
    const spd = speed * (0.45 + ((n * 37) % 10) * 0.06);
    p.active = true;
    p.x = x;
    p.y = y;
    p.vx = Math.cos(ang) * spd;
    p.vy = Math.sin(ang) * spd - 40;
    p.size = 3 + (n % 3);
    p.life = 0.28 + (n % 3) * 0.12;
    p.maxLife = p.life;
    p.color = color;
  }
}

function aabbOverlap(
  ax: number,
  ay: number,
  aw: number,
  ah: number,
  bx: number,
  by: number,
  bw: number,
  bh: number,
): boolean {
  return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
}

export function createIDWorld(
  stage: IronDawnStageDef,
  options?: {
    difficulty?: IronDawnDifficulty;
    coopEnabled?: boolean;
    upgrades?: IronDawnUpgrades;
    heroSkinId?: string;
    weaponSkinId?: string;
  },
): IDWorldState {
  const difficulty = options?.difficulty ?? "normal";
  const upgrades = options?.upgrades ?? {
    maxHealthBonus: 0,
    damageLevel: 0,
    reloadLevel: 0,
    armorStart: 0,
  };
  const skin =
    IRON_DAWN_HERO_SKINS.find((s) => s.id === options?.heroSkinId) ?? IRON_DAWN_HERO_SKINS[0];
  const weaponSkin =
    IRON_DAWN_WEAPON_SKINS.find((s) => s.id === options?.weaponSkinId) ??
    IRON_DAWN_WEAPON_SKINS[0];

  const diffHpMult = difficulty === "easy" ? 0.75 : difficulty === "hard" ? 1.35 : 1;
  const maxHp =
    (difficulty === "easy" ? 130 : difficulty === "hard" ? 90 : 100) +
    upgrades.maxHealthBonus * 25;
  const startArmor = upgrades.armorStart * 25;

  const makePlayer = (slot: 1 | 2): IDPlayerState => ({
    slot,
    active: slot === 1 || Boolean(options?.coopEnabled),
    x: stage.playerStartX + (slot === 2 ? -36 : 0),
    y: stage.playerStartY,
    w: 28,
    h: 44,
    vx: 0,
    vy: 0,
    facingX: 1,
    aimX: 1,
    aimY: 0,
    grounded: false,
    onLadder: false,
    crouching: false,
    airJumpsLeft: 1,
    rollTimer: 0,
    invulnTimer: 0,
    meleeTimer: 0,
    shootCooldown: 0,
    muzzleFlashTimer: 0,
    hp: maxHp,
    maxHp,
    armor: startArmor,
    lives: difficulty === "easy" ? 4 : 3,
    weapon: "pistol",
    ammo: {
      pistol: 999,
      machine_gun: 60,
      shotgun: 12,
      rocket_launcher: 4,
      laser: 25,
      flamethrower: 50,
    },
    grenades: 3,
    shieldTimer: 0,
    speedTimer: 0,
    doubleDmgTimer: 0,
    inVehicle: "none",
    vehicleHp: 0,
    spawnX: stage.playerStartX,
    spawnY: stage.playerStartY,
    animTime: 0,
    color: slot === 1 ? skin.color : "#10b981",
    accent: slot === 1 ? skin.accent : "#facc15",
  });

  const enemyBaseHp: Record<string, number> = {
    rifleman: 32,
    shield: 62,
    sniper: 28,
    jetpack: 40,
    turret: 55,
    drone: 30,
    miniboss: 240,
    boss: 560 + stage.missionIndex * 110,
  };

  const enemySizes: Record<string, [number, number]> = {
    rifleman: [28, 44],
    shield: [34, 46],
    sniper: [28, 44],
    jetpack: [30, 44],
    turret: [38, 34],
    drone: [32, 26],
    miniboss: [56, 78],
    boss: [108, 126],
  };

  return {
    stage,
    difficulty,
    players: [makePlayer(1), makePlayer(2)].filter((p) => p.active),
    platforms: stage.platforms.map((p, idx) => ({
      id: p.id,
      baseX: p.x,
      baseY: p.y,
      x: p.x,
      y: p.y,
      dx: 0,
      dy: 0,
      w: p.w,
      h: p.h,
      kind: p.kind,
      rangeX: p.rangeX ?? 0,
      rangeY: p.rangeY ?? 0,
      speed: p.speed ?? 60,
      phase: idx * 0.7,
    })),
    props: stage.props.map((pr) => ({
      id: pr.id,
      kind: pr.kind,
      x: pr.x,
      y: pr.y,
      w:
        pr.w ??
        (pr.kind === "vehicle_ride"
          ? 74
          : pr.kind === "secret"
            ? 32
            : pr.kind === "checkpoint"
              ? 28
              : 34),
      h:
        pr.h ??
        (pr.kind === "vehicle_ride"
          ? 44
          : pr.kind === "checkpoint"
            ? 56
            : 36),
      hp: pr.kind === "tnt_barrel" ? 20 : 35,
      alive: true,
      activated: false,
      vehicleKind: pr.vehicleKind,
    })),
    enemies: stage.enemies.map((en) => {
      const hp = Math.round((enemyBaseHp[en.kind] ?? 36) * diffHpMult);
      const [w, h] = enemySizes[en.kind] ?? [30, 44];
      return {
        id: en.id,
        kind: en.kind,
        x: en.x,
        y: en.y,
        baseX: en.x,
        baseY: en.y,
        w,
        h,
        vx: 0,
        vy: 0,
        hp,
        maxHp: hp,
        facingX: -1,
        shootTimer: 0.7,
        aiTimer: 0,
        phase: 1,
        alive: true,
        squad: en.squad ?? "red",
        bossName: en.bossName,
      };
    }),
    pickups: stage.pickups.map((pk) => ({
      id: pk.id,
      kind: pk.kind,
      x: pk.x,
      y: pk.y,
      w: 26,
      h: 26,
      alive: true,
    })),
    bullets: makeBulletPool(),
    particles: makeParticlePool(),
    bulletCursor: 0,
    particleCursor: 0,
    cameraX: 0,
    autoScrollX: 0,
    elapsed: 0,
    score: 0,
    combo: 0,
    comboTimer: 0,
    medalsCollected: 0,
    kills: 0,
    hostagesRescued: 0,
    secretsFound: 0,
    damageTaken: 0,
    status: "playing",
    events: [],
    damageMultiplier: 1 + upgrades.damageLevel * 0.15,
    fireRateMultiplier: 1 + upgrades.reloadLevel * 0.15,
    weaponTint: weaponSkin.accent,
    screenShake: 0,
    bannerText: stage.tutorialHint ?? null,
    bannerTimer: stage.tutorialHint ? 5.5 : 0,
  };
}

function triggerBarrelExplosion(world: IDWorldState, cx: number, cy: number): void {
  world.events.push({ type: "explosion" });
  world.screenShake = Math.max(world.screenShake, 0.35);
  spawnSparkBurst(world, cx, cy, "#f97316", 18, 260);
  spawnSparkBurst(world, cx, cy, "#fde047", 12, 190);
  for (const en of world.enemies) {
    if (!en.alive) continue;
    const dx = en.x + en.w / 2 - cx;
    const dy = en.y + en.h / 2 - cy;
    if (dx * dx + dy * dy <= 140 * 140) {
      damageEnemy(world, en, 95);
    }
  }
}

function damageEnemy(world: IDWorldState, en: IDEnemyRuntime, dmg: number): void {
  if (!en.alive) return;
  en.hp -= dmg;
  spawnSparkBurst(world, en.x + en.w / 2, en.y + en.h / 2, "#fbbf24", 5, 130);
  if (en.kind === "boss" && en.hp > 0) {
    const ratio = en.hp / en.maxHp;
    const nextPhase: 1 | 2 | 3 = ratio <= 0.34 ? 3 : ratio <= 0.68 ? 2 : 1;
    if (nextPhase !== en.phase) {
      en.phase = nextPhase;
      world.events.push({ type: "boss_roar" });
      world.bannerText = `${en.bossName ?? "Boss"} — Phase ${nextPhase}!`;
      world.bannerTimer = 2.4;
      spawnSparkBurst(world, en.x + en.w / 2, en.y + en.h / 2, "#ef4444", 16, 220);
    }
  }
  if (en.hp <= 0) {
    en.alive = false;
    world.kills += 1;
    world.combo += 1;
    world.comboTimer = 3.2;
    const basePts = en.kind === "boss" ? 2500 : en.kind === "miniboss" ? 650 : 120;
    world.score += basePts * Math.min(5, Math.max(1, world.combo));
    world.events.push({ type: "explosion" });
    spawnSparkBurst(
      world,
      en.x + en.w / 2,
      en.y + en.h / 2,
      en.kind === "boss" ? "#f43f5e" : "#fb923c",
      en.kind === "boss" ? 28 : 12,
      en.kind === "boss" ? 280 : 180,
    );
  }
}

function hurtPlayer(world: IDWorldState, p: IDPlayerState, dmg: number): void {
  if (p.invulnTimer > 0 || p.rollTimer > 0 || p.shieldTimer > 0) return;
  const scaled =
    world.difficulty === "easy" ? Math.ceil(dmg * 0.65) : world.difficulty === "hard" ? Math.ceil(dmg * 1.3) : dmg;
  world.damageTaken += scaled;
  world.events.push({ type: "hit" });
  p.invulnTimer = 0.85;
  spawnSparkBurst(world, p.x + p.w / 2, p.y + p.h / 2, "#ef4444", 7, 160);

  if (p.inVehicle !== "none") {
    p.vehicleHp -= scaled;
    if (p.vehicleHp <= 0) {
      p.inVehicle = "none";
      p.w = 28;
      p.h = 44;
      spawnSparkBurst(world, p.x + 20, p.y + 20, "#fb923c", 16, 220);
    }
    return;
  }

  if (p.armor > 0) {
    const absorbed = Math.min(p.armor, scaled);
    p.armor -= absorbed;
    const rem = scaled - absorbed;
    p.hp -= rem;
  } else {
    p.hp -= scaled;
  }

  if (p.hp <= 0) {
    p.lives -= 1;
    if (p.lives > 0) {
      p.hp = p.maxHp;
      p.x = p.spawnX;
      p.y = p.spawnY;
      p.vx = 0;
      p.vy = 0;
      p.invulnTimer = 1.8;
    } else {
      p.hp = 0;
    }
  }
}

export function stepIDWorld(
  world: IDWorldState,
  inputs: IDPlayerInput[],
  rawDt: number,
): void {
  if (world.status !== "playing") return;
  const dt = Math.min(rawDt, 0.05);
  world.elapsed += dt;
  world.screenShake = Math.max(0, world.screenShake - dt);
  if (world.bannerTimer > 0) {
    world.bannerTimer = Math.max(0, world.bannerTimer - dt);
    if (world.bannerTimer === 0) world.bannerText = null;
  }
  if (world.comboTimer > 0) {
    world.comboTimer = Math.max(0, world.comboTimer - dt);
    if (world.comboTimer === 0) world.combo = 0;
  }

  // Update moving platforms & elevators
  for (const pl of world.platforms) {
    const prevX = pl.x;
    const prevY = pl.y;
    if (pl.kind === "mover" && pl.rangeX > 0) {
      pl.phase += dt * (pl.speed / Math.max(40, pl.rangeX)) * 1.4;
      pl.x = pl.baseX + ((Math.sin(pl.phase) + 1) * 0.5) * pl.rangeX;
    } else if (pl.kind === "elevator" && pl.rangeY > 0) {
      pl.phase += dt * (pl.speed / Math.max(40, pl.rangeY)) * 1.3;
      pl.y = pl.baseY - ((Math.sin(pl.phase) + 1) * 0.5) * pl.rangeY;
    }
    pl.dx = pl.x - prevX;
    pl.dy = pl.y - prevY;
  }

  // Autoscroll chase front
  if (world.stage.mode === "autoscroll_chase") {
    world.autoScrollX = Math.min(
      world.stage.width - IRON_DAWN_VIEW_W,
      world.autoScrollX + 78 * dt,
    );
  }

  // Players step
  for (let pi = 0; pi < world.players.length; pi++) {
    const p = world.players[pi];
    if (p.lives <= 0) continue;
    const inp = inputs[pi] ?? createEmptyIDInput();

    p.animTime += dt;
    p.invulnTimer = Math.max(0, p.invulnTimer - dt);
    p.rollTimer = Math.max(0, p.rollTimer - dt);
    p.meleeTimer = Math.max(0, p.meleeTimer - dt);
    p.shootCooldown = Math.max(0, p.shootCooldown - dt);
    p.muzzleFlashTimer = Math.max(0, p.muzzleFlashTimer - dt);
    p.shieldTimer = Math.max(0, p.shieldTimer - dt);
    p.speedTimer = Math.max(0, p.speedTimer - dt);
    p.doubleDmgTimer = Math.max(0, p.doubleDmgTimer - dt);

    // Swap weapons
    if (inp.swapJustPressed) {
      const startIdx = WEAPON_ORDER.indexOf(p.weapon);
      for (let step = 1; step <= WEAPON_ORDER.length; step++) {
        const cand = WEAPON_ORDER[(startIdx + step) % WEAPON_ORDER.length];
        if (cand === "pistol" || p.ammo[cand] > 0) {
          p.weapon = cand;
          break;
        }
      }
    }

    // Ladders check
    const touchingLadder = world.stage.ladders.some((lad) =>
      aabbOverlap(p.x, p.y, p.w, p.h, lad.x - 10, lad.y, 26, lad.h),
    );
    if (touchingLadder && (inp.up || inp.down)) {
      p.onLadder = true;
    } else if (!touchingLadder) {
      p.onLadder = false;
    }

    // Crouch / dodge roll
    p.crouching = Boolean(inp.down && p.grounded && !p.onLadder && p.inVehicle === "none");
    if (inp.rollJustPressed && p.rollTimer <= 0 && p.inVehicle === "none") {
      p.rollTimer = IRON_DAWN_PHYSICS.rollDuration;
      p.vx = p.facingX * IRON_DAWN_PHYSICS.rollSpeed;
    }

    const speedMult =
      (p.speedTimer > 0 ? 1.38 : 1) * (p.inVehicle === "jeep" ? 1.35 : p.inVehicle === "mech" ? 0.95 : 1);
    const moveSpd = (p.crouching ? IRON_DAWN_PHYSICS.crouchSpeed : IRON_DAWN_PHYSICS.moveSpeed) * speedMult;

    if (p.rollTimer <= 0) {
      if (inp.left && !inp.right) {
        p.vx = -moveSpd;
        p.facingX = -1;
      } else if (inp.right && !inp.left) {
        p.vx = moveSpd;
        p.facingX = 1;
      } else {
        p.vx = 0;
      }
    }

    // 8-dir aim vector
    let ax = inp.right ? 1 : inp.left ? -1 : 0;
    let ay = inp.up ? -1 : inp.down ? 1 : 0;
    if (ax === 0 && ay === 0) ax = p.facingX;
    const len = Math.hypot(ax, ay) || 1;
    p.aimX = ax / len;
    p.aimY = ay / len;

    // Jump & double jump
    if (p.onLadder) {
      p.vy = inp.up ? -IRON_DAWN_PHYSICS.ladderSpeed : inp.down ? IRON_DAWN_PHYSICS.ladderSpeed : 0;
      p.airJumpsLeft = 1;
      if (inp.jumpJustPressed) {
        p.onLadder = false;
        p.vy = IRON_DAWN_PHYSICS.jumpVel;
        world.events.push({ type: "jump" });
      }
    } else {
      if (inp.jumpJustPressed) {
        if (p.grounded) {
          p.vy = IRON_DAWN_PHYSICS.jumpVel;
          p.grounded = false;
          world.events.push({ type: "jump" });
        } else if (p.airJumpsLeft > 0) {
          p.vy = IRON_DAWN_PHYSICS.doubleJumpVel;
          p.airJumpsLeft -= 1;
          world.events.push({ type: "jump" });
          spawnSparkBurst(world, p.x + p.w / 2, p.y + p.h, "#38bdf8", 6, 110);
        }
      }
      p.vy = Math.min(920, p.vy + IRON_DAWN_PHYSICS.gravity * dt);
    }

    // Integrate X & resolve solid blocks
    p.x += p.vx * dt;
    const minWorldX = world.stage.mode === "autoscroll_chase" ? world.autoScrollX : 0;
    p.x = Math.max(minWorldX, Math.min(world.stage.width - p.w, p.x));
    for (const pl of world.platforms) {
      if (pl.kind !== "solid") continue;
      if (aabbOverlap(p.x, p.y, p.w, p.h, pl.x, pl.y, pl.w, pl.h)) {
        if (p.vx > 0) p.x = pl.x - p.w;
        else if (p.vx < 0) p.x = pl.x + pl.w;
      }
    }

    // Integrate Y & resolve platforms
    const prevBottom = p.y + p.h;
    p.y += p.vy * dt;
    p.grounded = false;
    for (const pl of world.platforms) {
      if (pl.kind === "solid") {
        if (aabbOverlap(p.x, p.y, p.w, p.h, pl.x, pl.y, pl.w, pl.h)) {
          if (p.vy >= 0) {
            p.y = pl.y - p.h;
            p.vy = 0;
            p.grounded = true;
            p.airJumpsLeft = 1;
          } else {
            p.y = pl.y + pl.h;
            p.vy = 0;
          }
        }
      } else {
        // One-way / mover / elevator
        if (
          p.vy >= 0 &&
          prevBottom <= pl.y + 10 &&
          p.x + p.w > pl.x + 2 &&
          p.x < pl.x + pl.w - 2 &&
          p.y + p.h >= pl.y &&
          p.y + p.h <= pl.y + pl.h + 14
        ) {
          p.y = pl.y - p.h;
          p.vy = 0;
          p.grounded = true;
          p.airJumpsLeft = 1;
          p.x += pl.dx;
        }
      }
    }

    // Pit fall recovery
    if (p.y > world.stage.height + 60) {
      hurtPlayer(world, p, 35);
      if (p.lives > 0) {
        p.x = p.spawnX;
        p.y = p.spawnY;
        p.vx = 0;
        p.vy = 0;
      }
    }

    // Shoot weapon (or vehicle twin-cannon!)
    if (inp.shootHeld && p.shootCooldown <= 0) {
      const wep = IRON_DAWN_WEAPONS[p.weapon];
      const dmgMult = world.damageMultiplier * (p.doubleDmgTimer > 0 ? 2 : 1);
      const fireMult = world.fireRateMultiplier;

      if (p.inVehicle !== "none") {
        p.shootCooldown = 0.14 / fireMult;
        p.muzzleFlashTimer = 0.08;
        world.events.push({ type: "rifle" });
        const muzzleX = p.x + p.w / 2 + p.aimX * 26;
        const muzzleY = p.y + p.h * 0.42 + p.aimY * 18;
        spawnBullet(world, {
          fromPlayer: true,
          x: muzzleX,
          y: muzzleY - 4,
          vx: p.aimX * 720,
          vy: p.aimY * 720,
          gravity: 0,
          damage: 24 * dmgMult,
          radius: 5.5,
          life: 1.0,
          color: "#facc15",
          isGrenade: false,
          isRocket: false,
          isFlame: false,
        });
      } else {
        if (p.weapon !== "pistol") {
          p.ammo[p.weapon] = Math.max(0, p.ammo[p.weapon] - 1);
        }
        p.shootCooldown = wep.cooldown / fireMult;
        p.muzzleFlashTimer = 0.08;
        const sndMap: Record<IronDawnWeaponId, IDSoundEvent["type"]> = {
          pistol: "pistol",
          machine_gun: "rifle",
          shotgun: "shotgun",
          rocket_launcher: "rocket",
          laser: "laser",
          flamethrower: "flamer",
        };
        world.events.push({ type: sndMap[p.weapon] });

        const baseAng = Math.atan2(p.aimY, p.aimX);
        const muzzleX = p.x + p.w / 2 + p.aimX * 18;
        const muzzleY = p.y + (p.crouching ? 24 : 18) + p.aimY * 14;
        for (let k = 0; k < wep.pellets; k++) {
          const offset =
            wep.pellets === 1
              ? (((k + Math.floor(p.animTime * 60)) % 3) - 1) * wep.spreadRad * 0.4
              : ((k / Math.max(1, wep.pellets - 1)) - 0.5) * wep.spreadRad;
          const ang = baseAng + offset;
          spawnBullet(world, {
            fromPlayer: true,
            x: muzzleX,
            y: muzzleY,
            vx: Math.cos(ang) * wep.speed,
            vy: Math.sin(ang) * wep.speed,
            gravity: wep.gravityFactor * IRON_DAWN_PHYSICS.gravity,
            damage: wep.damage * dmgMult,
            radius: wep.radius,
            life: wep.maxLife,
            color: wep.color,
            isGrenade: false,
            isRocket: Boolean(wep.isRocket),
            isFlame: Boolean(wep.isFlame),
          });
        }
        if (p.weapon !== "pistol" && p.ammo[p.weapon] <= 0) {
          p.weapon = "pistol";
        }
      }
    }

    // Grenade throw
    if (inp.grenadeJustPressed && p.grenades > 0) {
      p.grenades -= 1;
      world.events.push({ type: "rocket" });
      spawnBullet(world, {
        fromPlayer: true,
        x: p.x + p.w / 2,
        y: p.y + 12,
        vx: p.facingX * 340,
        vy: -360,
        gravity: 780,
        damage: 85 * world.damageMultiplier,
        radius: 7,
        life: 1.35,
        color: "#4ade80",
        isGrenade: true,
        isRocket: false,
        isFlame: false,
      });
    }

    // Melee strike
    if (inp.meleeJustPressed && p.meleeTimer <= 0) {
      p.meleeTimer = 0.28;
      world.events.push({ type: "melee" });
      const mx = p.facingX > 0 ? p.x + p.w : p.x - 42;
      const my = p.y + 4;
      for (const en of world.enemies) {
        if (!en.alive) continue;
        if (aabbOverlap(mx, my, 42, p.h, en.x, en.y, en.w, en.h)) {
          damageEnemy(world, en, 40 * world.damageMultiplier);
        }
      }
      for (const pr of world.props) {
        if (!pr.alive || (pr.kind !== "crate" && pr.kind !== "tnt_barrel")) continue;
        if (aabbOverlap(mx, my, 42, p.h, pr.x, pr.y, pr.w, pr.h)) {
          pr.hp = 0;
          pr.alive = false;
          if (pr.kind === "tnt_barrel") triggerBarrelExplosion(world, pr.x + 16, pr.y + 16);
          else {
            world.score += 50;
            spawnSparkBurst(world, pr.x + 16, pr.y + 16, "#b45309", 8, 140);
          }
        }
      }
    }

    // Props interaction (checkpoint, hostage, secret, vehicle_ride, hazard)
    for (const pr of world.props) {
      if (!pr.alive) continue;
      if (!aabbOverlap(p.x, p.y, p.w, p.h, pr.x, pr.y, pr.w, pr.h)) continue;
      if (pr.kind === "checkpoint" && !pr.activated) {
        pr.activated = true;
        p.spawnX = pr.x;
        p.spawnY = pr.y - 20;
        world.events.push({ type: "pickup" });
        world.bannerText = "Checkpoint Reached!";
        world.bannerTimer = 2.0;
        spawnSparkBurst(world, pr.x + 14, pr.y + 12, "#22d3ee", 10, 140);
      } else if (pr.kind === "hostage") {
        pr.alive = false;
        world.hostagesRescued += 1;
        world.medalsCollected += 2;
        world.score += 350;
        world.events.push({ type: "powerup" });
        world.bannerText = "Hostage Rescued! +2 Medals";
        world.bannerTimer = 2.0;
      } else if (pr.kind === "secret") {
        pr.alive = false;
        world.secretsFound += 1;
        world.medalsCollected += 3;
        world.score += 500;
        world.events.push({ type: "powerup" });
        world.bannerText = "Secret Intel Discovered! +3 Medals";
        world.bannerTimer = 2.2;
      } else if (pr.kind === "vehicle_ride") {
        pr.alive = false;
        p.inVehicle = pr.vehicleKind ?? "jeep";
        p.vehicleHp = 120;
        p.w = 54;
        p.h = 44;
        p.y -= 4;
        world.events.push({ type: "powerup" });
        world.bannerText = p.inVehicle === "mech" ? "Armored Mech Online!" : "Assault Jeep Mounted!";
        world.bannerTimer = 2.5;
      } else if (pr.kind === "hazard") {
        hurtPlayer(world, p, 22);
      }
    }

    // Pickups collection
    for (const pk of world.pickups) {
      if (!pk.alive) continue;
      if (!aabbOverlap(p.x, p.y, p.w, p.h, pk.x, pk.y, pk.w, pk.h)) continue;
      pk.alive = false;
      world.score += 100;
      switch (pk.kind) {
        case "health":
          p.hp = Math.min(p.maxHp, p.hp + 40);
          world.events.push({ type: "pickup" });
          break;
        case "armor":
          p.armor = Math.min(100, p.armor + 40);
          world.events.push({ type: "pickup" });
          break;
        case "shield":
          p.shieldTimer = 8;
          world.events.push({ type: "powerup" });
          break;
        case "speed":
          p.speedTimer = 8;
          world.events.push({ type: "powerup" });
          break;
        case "double_damage":
          p.doubleDmgTimer = 9;
          world.events.push({ type: "powerup" });
          break;
        case "extra_life":
          p.lives += 1;
          world.events.push({ type: "powerup" });
          break;
        case "medal":
          world.medalsCollected += 1;
          world.events.push({ type: "pickup" });
          break;
        case "ammo_machine_gun":
          p.ammo.machine_gun += 80;
          p.weapon = "machine_gun";
          world.events.push({ type: "pickup" });
          break;
        case "ammo_shotgun":
          p.ammo.shotgun += 14;
          p.weapon = "shotgun";
          world.events.push({ type: "pickup" });
          break;
        case "ammo_rocket_launcher":
          p.ammo.rocket_launcher += 5;
          p.weapon = "rocket_launcher";
          world.events.push({ type: "pickup" });
          break;
        case "ammo_laser":
          p.ammo.laser += 30;
          p.weapon = "laser";
          world.events.push({ type: "pickup" });
          break;
        case "ammo_flamethrower":
          p.ammo.flamethrower += 60;
          p.weapon = "flamethrower";
          world.events.push({ type: "pickup" });
          break;
      }
      spawnSparkBurst(world, pk.x + 13, pk.y + 13, "#38bdf8", 8, 120);
    }
  }

  // Check if all players lost all lives
  if (world.players.every((p) => p.lives <= 0)) {
    world.status = "lost";
    world.events.push({ type: "lose" });
    return;
  }

  // Camera follow lead living player
  const lead = world.players.find((p) => p.lives > 0) ?? world.players[0];
  const targetCam = Math.max(
    world.autoScrollX,
    Math.min(
      world.stage.width - IRON_DAWN_VIEW_W,
      lead.x + lead.w / 2 - IRON_DAWN_VIEW_W * 0.42,
    ),
  );
  world.cameraX += (targetCam - world.cameraX) * Math.min(1, dt * 8);

  // Enemies AI & Boss 3-Phase attacks
  for (const en of world.enemies) {
    if (!en.alive) continue;
    en.aiTimer += dt;
    en.shootTimer -= dt;

    // Target nearest living player
    let target = lead;
    let bestDist = Infinity;
    for (const p of world.players) {
      if (p.lives <= 0) continue;
      const d = Math.abs(p.x - en.x);
      if (d < bestDist) {
        bestDist = d;
        target = p;
      }
    }
    en.facingX = target.x >= en.x ? 1 : -1;

    // Only activate within reasonable screen vicinity (or always for boss)
    const activeDist = en.kind === "boss" ? 2000 : 760;
    if (Math.abs(target.x - en.x) <= activeDist) {
      if (en.kind === "rifleman" || en.kind === "shield") {
        en.x = en.baseX + Math.sin(en.aiTimer * 1.4) * 55;
      } else if (en.kind === "jetpack" || en.kind === "drone") {
        en.x = en.baseX + Math.sin(en.aiTimer * 1.6) * 85;
        en.y = en.baseY + Math.cos(en.aiTimer * 2.2) * 32;
      } else if (en.kind === "miniboss") {
        en.x = en.baseX + Math.sin(en.aiTimer * 1.1) * 90;
      } else if (en.kind === "boss") {
        const moveAmp = en.phase === 1 ? 80 : en.phase === 2 ? 150 : 210;
        en.x = Math.max(540, Math.min(world.stage.width - en.w - 40, en.baseX + Math.sin(en.aiTimer * (0.9 + en.phase * 0.35)) * moveAmp));
        en.y =
          world.stage.missionIndex === 4 || world.stage.missionIndex === 6
            ? 230 + Math.sin(en.aiTimer * 2.1) * 55
            : en.baseY - (en.phase >= 2 ? Math.abs(Math.sin(en.aiTimer * 1.8)) * 45 : 0);
      }

      if (en.shootTimer <= 0) {
        const dx = target.x + target.w / 2 - (en.x + en.w / 2);
        const dy = target.y + target.h / 2 - (en.y + en.h * 0.4);
        const dist = Math.hypot(dx, dy) || 1;
        const speedMult = world.difficulty === "easy" ? 0.78 : world.difficulty === "hard" ? 1.25 : 1;

        if (en.kind === "boss") {
          en.shootTimer = en.phase === 1 ? 1.25 : en.phase === 2 ? 0.92 : 0.68;
          const count = en.phase === 1 ? 2 : en.phase === 2 ? 3 : 5;
          const baseA = Math.atan2(dy, dx);
          for (let k = 0; k < count; k++) {
            const ang = baseA + ((k - (count - 1) / 2) * 0.24);
            spawnBullet(world, {
              fromPlayer: false,
              x: en.x + en.w * 0.3,
              y: en.y + en.h * 0.45,
              vx: Math.cos(ang) * 320 * speedMult,
              vy: Math.sin(ang) * 320 * speedMult,
              gravity: 0,
              damage: 16,
              radius: 6,
              life: 2.8,
              color: en.phase === 3 ? "#f43f5e" : "#fb923c",
              isGrenade: false,
              isRocket: false,
              isFlame: false,
            });
          }
        } else {
          en.shootTimer =
            en.kind === "sniper"
              ? 2.0
              : en.kind === "miniboss"
                ? 1.05
                : en.kind === "turret"
                  ? 1.35
                  : 1.75;
          const spd = (en.kind === "sniper" ? 410 : 275) * speedMult;
          spawnBullet(world, {
            fromPlayer: false,
            x: en.x + en.w / 2,
            y: en.y + en.h * 0.42,
            vx: (dx / dist) * spd,
            vy: (dy / dist) * spd,
            gravity: 0,
            damage: en.kind === "miniboss" ? 18 : 12,
            radius: 4.5,
            life: 2.2,
            color: "#fb7185",
            isGrenade: false,
            isRocket: false,
            isFlame: false,
          });
        }
      }
    }

    // Contact damage
    for (const p of world.players) {
      if (p.lives <= 0) continue;
      if (aabbOverlap(p.x, p.y, p.w, p.h, en.x, en.y, en.w, en.h)) {
        hurtPlayer(world, p, en.kind === "boss" ? 24 : 15);
      }
    }
  }

  // Bullets step (pooled)
  for (const b of world.bullets) {
    if (!b.active) continue;
    b.life -= dt;
    b.vy += b.gravity * dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;

    if (b.life <= 0) {
      if (b.isGrenade || b.isRocket) {
        triggerBarrelExplosion(world, b.x, b.y);
      }
      b.active = false;
      continue;
    }

    // Hit solid terrain
    let hitSolid = false;
    for (const pl of world.platforms) {
      if (pl.kind !== "solid") continue;
      if (aabbOverlap(b.x - b.radius, b.y - b.radius, b.radius * 2, b.radius * 2, pl.x, pl.y, pl.w, pl.h)) {
        hitSolid = true;
        break;
      }
    }
    if (hitSolid) {
      if (b.isGrenade || b.isRocket) triggerBarrelExplosion(world, b.x, b.y);
      else spawnSparkBurst(world, b.x, b.y, b.color, 4, 90);
      b.active = false;
      continue;
    }

    if (b.fromPlayer) {
      // Hit crates & TNT barrels
      for (const pr of world.props) {
        if (!pr.alive || (pr.kind !== "crate" && pr.kind !== "tnt_barrel")) continue;
        if (aabbOverlap(b.x - b.radius, b.y - b.radius, b.radius * 2, b.radius * 2, pr.x, pr.y, pr.w, pr.h)) {
          pr.hp -= b.damage;
          b.active = false;
          if (pr.hp <= 0) {
            pr.alive = false;
            if (pr.kind === "tnt_barrel") triggerBarrelExplosion(world, pr.x + 16, pr.y + 16);
            else {
              world.score += 50;
              spawnSparkBurst(world, pr.x + 16, pr.y + 16, "#d97706", 8, 130);
            }
          }
          break;
        }
      }
      if (!b.active) continue;

      // Hit enemies
      for (const en of world.enemies) {
        if (!en.alive) continue;
        if (aabbOverlap(b.x - b.radius, b.y - b.radius, b.radius * 2, b.radius * 2, en.x, en.y, en.w, en.h)) {
          if (b.isRocket || b.isGrenade) {
            triggerBarrelExplosion(world, b.x, b.y);
          } else {
            damageEnemy(world, en, b.damage);
          }
          b.active = false;
          break;
        }
      }
    } else {
      for (const p of world.players) {
        if (p.lives <= 0) continue;
        if (aabbOverlap(b.x - b.radius, b.y - b.radius, b.radius * 2, b.radius * 2, p.x, p.y, p.w, p.h)) {
          hurtPlayer(world, p, b.damage);
          b.active = false;
          break;
        }
      }
    }
  }

  // Particles step (pooled)
  for (const pt of world.particles) {
    if (!pt.active) continue;
    pt.life -= dt;
    if (pt.life <= 0) {
      pt.active = false;
      continue;
    }
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vy += 260 * dt;
  }

  // Win conditions
  if (world.stage.mode === "boss") {
    const bossAlive = world.enemies.some((e) => e.kind === "boss" && e.alive);
    if (!bossAlive) {
      world.status = "won";
      world.events.push({ type: "win" });
    }
  } else {
    const anyAtGoal = world.players.some(
      (p) =>
        p.lives > 0 &&
        aabbOverlap(p.x, p.y, p.w, p.h, world.stage.goalX - 18, world.stage.goalY, 54, 76),
    );
    if (anyAtGoal) {
      if (
        world.stage.mode === "turret_defense" &&
        world.enemies.some((e) => e.alive)
      ) {
        world.bannerText = "Clear remaining defenders to unlock Extraction Gate!";
        world.bannerTimer = 1.2;
      } else {
        world.status = "won";
        world.events.push({ type: "win" });
      }
    }
  }
}

export function computeIDStars(world: IDWorldState): number {
  let stars = 1;
  if (world.elapsed <= world.stage.parTimeSec) stars += 1;
  if (world.damageTaken <= 60 || world.hostagesRescued > 0 || world.secretsFound > 0) {
    stars += 1;
  }
  return Math.min(3, stars);
}

export function renderIDWorld(ctx: CanvasRenderingContext2D, world: IDWorldState): void {
  const mission =
    IRON_DAWN_MISSIONS[world.stage.missionIndex - 1] ?? IRON_DAWN_MISSIONS[0];
  const W = IRON_DAWN_VIEW_W;
  const H = IRON_DAWN_VIEW_H;

  // Sky gradient
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, mission.skyTop);
  grad.addColorStop(1, mission.skyBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Parallax stars / distant ridge / city silhouettes
  const cam = world.cameraX;
  ctx.fillStyle = "rgba(255,255,255,0.2)";
  for (let i = 0; i < 24; i++) {
    const sx = ((i * 173 - cam * 0.12) % (W + 80) + (W + 80)) % (W + 80) - 40;
    const sy = 34 + ((i * 61) % 160);
    ctx.fillRect(sx, sy, 2, 2);
  }
  ctx.fillStyle = "rgba(15, 23, 42, 0.42)";
  for (let i = -1; i < 8; i++) {
    const bx = i * 190 - ((cam * 0.28) % 190);
    const bh = 95 + ((i * 47) % 85);
    ctx.fillRect(bx, H - 150 - bh, 155, bh + 90);
  }

  ctx.save();
  const shakeX = world.screenShake > 0 ? Math.sin(world.elapsed * 75) * 4 : 0;
  const shakeY = world.screenShake > 0 ? Math.cos(world.elapsed * 68) * 4 : 0;
  ctx.translate(-cam + shakeX, shakeY);

  // Ladders
  for (const lad of world.stage.ladders) {
    ctx.fillStyle = "#f59e0b";
    ctx.fillRect(lad.x, lad.y, 4, lad.h);
    ctx.fillRect(lad.x + 16, lad.y, 4, lad.h);
    for (let ry = lad.y + 10; ry < lad.y + lad.h; ry += 16) {
      ctx.fillRect(lad.x, ry, 20, 3);
    }
  }

  // Platforms & ground
  for (const pl of world.platforms) {
    if (pl.x + pl.w < cam - 40 || pl.x > cam + W + 40) continue;
    if (pl.kind === "solid") {
      ctx.fillStyle = mission.groundColor;
      ctx.fillRect(pl.x, pl.y, pl.w, pl.h);
      ctx.fillStyle = mission.accentColor;
      ctx.fillRect(pl.x, pl.y, pl.w, 6);
    } else {
      ctx.fillStyle = pl.kind === "elevator" ? "#38bdf8" : pl.kind === "mover" ? "#fb923c" : "#64748b";
      ctx.fillRect(pl.x, pl.y, pl.w, pl.h);
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 2;
      ctx.strokeRect(pl.x, pl.y, pl.w, pl.h);
    }
  }

  // Extraction Goal Gate
  if (world.stage.mode !== "boss") {
    const gx = world.stage.goalX;
    const gy = world.stage.goalY;
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(gx, gy, 44, 76);
    ctx.strokeStyle = "#22d3ee";
    ctx.lineWidth = 3;
    ctx.strokeRect(gx, gy, 44, 76);
    ctx.fillStyle = "#22d3ee";
    ctx.fillRect(gx + 8, gy + 10, 28, 56);
  }

  // Props
  for (const pr of world.props) {
    if (!pr.alive) continue;
    if (pr.kind === "crate") {
      ctx.fillStyle = "#b45309";
      ctx.fillRect(pr.x, pr.y, pr.w, pr.h);
      ctx.strokeStyle = "#451a03";
      ctx.lineWidth = 2;
      ctx.strokeRect(pr.x, pr.y, pr.w, pr.h);
      ctx.beginPath();
      ctx.moveTo(pr.x, pr.y);
      ctx.lineTo(pr.x + pr.w, pr.y + pr.h);
      ctx.stroke();
    } else if (pr.kind === "tnt_barrel") {
      ctx.fillStyle = "#dc2626";
      ctx.fillRect(pr.x, pr.y, pr.w, pr.h);
      ctx.fillStyle = "#facc15";
      ctx.fillRect(pr.x + 2, pr.y + 12, pr.w - 4, 10);
    } else if (pr.kind === "hazard") {
      ctx.fillStyle = "#ef4444";
      for (let sx = pr.x; sx < pr.x + pr.w; sx += 12) {
        ctx.beginPath();
        ctx.moveTo(sx, pr.y + pr.h);
        ctx.lineTo(sx + 6, pr.y);
        ctx.lineTo(sx + 12, pr.y + pr.h);
        ctx.closePath();
        ctx.fill();
      }
    } else if (pr.kind === "checkpoint") {
      ctx.fillStyle = "#e2e8f0";
      ctx.fillRect(pr.x + 4, pr.y, 4, pr.h);
      ctx.fillStyle = pr.activated ? "#22c55e" : "#f59e0b";
      ctx.fillRect(pr.x + 8, pr.y + 4, 20, 14);
    } else if (pr.kind === "hostage") {
      ctx.fillStyle = "#38bdf8";
      ctx.fillRect(pr.x + 4, pr.y + 8, 18, 26);
      ctx.fillStyle = "#fde68a";
      ctx.fillRect(pr.x + 7, pr.y, 12, 10);
    } else if (pr.kind === "secret") {
      ctx.fillStyle = "#a855f7";
      ctx.fillRect(pr.x, pr.y, pr.w, pr.h);
      ctx.fillStyle = "#fde047";
      ctx.fillRect(pr.x + 10, pr.y + 10, 12, 12);
    } else if (pr.kind === "vehicle_ride") {
      ctx.fillStyle = pr.vehicleKind === "mech" ? "#0ea5e9" : "#65a30d";
      ctx.fillRect(pr.x, pr.y + 8, pr.w, pr.h - 14);
      ctx.fillStyle = "#0f172a";
      ctx.beginPath();
      ctx.arc(pr.x + 16, pr.y + pr.h - 4, 9, 0, Math.PI * 2);
      ctx.arc(pr.x + pr.w - 16, pr.y + pr.h - 4, 9, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Pickups
  for (const pk of world.pickups) {
    if (!pk.alive) continue;
    const bob = Math.sin(world.elapsed * 5 + pk.x * 0.05) * 3;
    const py = pk.y + bob;
    ctx.fillStyle =
      pk.kind === "health"
        ? "#ef4444"
        : pk.kind === "armor"
          ? "#38bdf8"
          : pk.kind === "shield"
            ? "#22d3ee"
            : pk.kind === "medal"
              ? "#facc15"
              : pk.kind === "double_damage"
                ? "#f43f5e"
                : "#fb923c";
    ctx.fillRect(pk.x, py, pk.w, pk.h);
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 2;
    ctx.strokeRect(pk.x, py, pk.w, pk.h);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(pk.x + 8, py + 8, 10, 10);
  }

  // Enemies
  for (const en of world.enemies) {
    if (!en.alive) continue;
    const squadCol =
      en.squad === "green" ? "#22c55e" : en.squad === "blue" ? "#3b82f6" : "#ef4444";
    ctx.fillStyle = en.kind === "boss" ? "#7f1d1d" : en.kind === "miniboss" ? "#7c2d12" : squadCol;
    ctx.fillRect(en.x, en.y, en.w, en.h);
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 2;
    ctx.strokeRect(en.x, en.y, en.w, en.h);
    // Visor / turret detail
    ctx.fillStyle = en.kind === "boss" && en.phase === 3 ? "#f43f5e" : "#fde047";
    const eyeX = en.facingX > 0 ? en.x + en.w * 0.56 : en.x + en.w * 0.14;
    ctx.fillRect(eyeX, en.y + en.h * 0.22, en.w * 0.3, Math.max(5, en.h * 0.14));

    if (en.kind === "shield") {
      ctx.fillStyle = "#94a3b8";
      ctx.fillRect(en.facingX > 0 ? en.x + en.w - 4 : en.x - 4, en.y + 4, 8, en.h - 8);
    }

    // Mini HP bar above hurt enemies
    if (en.hp < en.maxHp && en.kind !== "boss") {
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(en.x, en.y - 8, en.w, 4);
      ctx.fillStyle = "#ef4444";
      ctx.fillRect(en.x, en.y - 8, (en.w * Math.max(0, en.hp)) / en.maxHp, 4);
    }
  }

  // Players
  for (const p of world.players) {
    if (p.lives <= 0) continue;
    if (p.invulnTimer > 0 && Math.floor(p.invulnTimer * 18) % 2 === 0) continue;
    const drawH = p.crouching ? p.h * 0.65 : p.h;
    const drawY = p.y + (p.h - drawH);

    // Shield bubble
    if (p.shieldTimer > 0) {
      ctx.strokeStyle = "#22d3ee";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(p.x + p.w / 2, p.y + p.h / 2, Math.max(p.w, p.h) * 0.72, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Body / vehicle
    ctx.fillStyle = p.inVehicle === "jeep" ? "#65a30d" : p.inVehicle === "mech" ? "#0ea5e9" : p.color;
    ctx.fillRect(p.x, drawY, p.w, drawH);
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 2;
    ctx.strokeRect(p.x, drawY, p.w, drawH);

    // Headband / visor
    ctx.fillStyle = p.accent;
    ctx.fillRect(p.x + 2, drawY + 6, p.w - 4, 6);

    // Gun barrel pointing in aim direction
    const gx = p.x + p.w / 2;
    const gy = drawY + drawH * 0.44;
    ctx.strokeStyle = world.weaponTint;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(gx, gy);
    ctx.lineTo(gx + p.aimX * 20, gy + p.aimY * 20);
    ctx.stroke();

    if (p.muzzleFlashTimer > 0) {
      ctx.fillStyle = "#fde047";
      ctx.beginPath();
      ctx.arc(gx + p.aimX * 22, gy + p.aimY * 22, 6, 0, Math.PI * 2);
      ctx.fill();
    }

    if (p.meleeTimer > 0) {
      ctx.strokeStyle = "#22d3ee";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(gx + p.facingX * 20, gy, 18, -0.9, 0.9);
      ctx.stroke();
    }
  }

  // Pooled Bullets
  for (const b of world.bullets) {
    if (!b.active) continue;
    ctx.fillStyle = b.color;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
    ctx.fill();
  }

  // Pooled Particles
  for (const pt of world.particles) {
    if (!pt.active) continue;
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
  }
  ctx.globalAlpha = 1;

  // Autoscroll wall danger glow
  if (world.stage.mode === "autoscroll_chase" && world.autoScrollX > 8) {
    ctx.fillStyle = "rgba(239, 68, 68, 0.42)";
    ctx.fillRect(world.autoScrollX - 18, 0, 28, H);
  }

  ctx.restore();
}
