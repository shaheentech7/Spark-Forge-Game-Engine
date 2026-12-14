import { getSkyVanguardJet } from "./jets";
import { SKY_VANGUARD_ZONES } from "./waves";
import {
  SkyVanguardDifficulty,
  SkyVanguardEnemyKind,
  SkyVanguardPickupKind,
  SkyVanguardStageDef,
  SkyVanguardWeaponType,
} from "./types";

export const SV_VIEW_W = 540;
export const SV_VIEW_H = 680;

export interface SVInput {
  moveX: number; // -1..1
  moveY: number; // -1..1
  pointerActive: boolean;
  pointerX: number;
  pointerY: number;
  bombJustPressed: boolean;
  dodgeJustPressed: boolean;
  weaponCyclePressed: boolean;
}

export function createEmptySVInput(): SVInput {
  return {
    moveX: 0,
    moveY: 0,
    pointerActive: false,
    pointerX: SV_VIEW_W / 2,
    pointerY: SV_VIEW_H - 90,
    bombJustPressed: false,
    dodgeJustPressed: false,
    weaponCyclePressed: false,
  };
}

export interface SVBullet {
  active: boolean;
  fromPlayer: boolean;
  homing: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  damage: number;
  radius: number;
  life: number;
  color: string;
}

export interface SVParticle {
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

export interface SVEnemy {
  id: string;
  kind: SkyVanguardEnemyKind;
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  alive: boolean;
  age: number;
  shootTimer: number;
  bulletPattern: "aimed" | "spiral" | "wall" | "burst";
  spiralAngle: number;
  // Multi-part boss details
  phase: 1 | 2 | 3;
  turretLeftHp: number;
  turretRightHp: number;
  shieldHp: number;
  armAngle: number;
}

export interface SVPickup {
  id: string;
  kind: SkyVanguardPickupKind;
  x: number;
  y: number;
  vy: number;
  alive: boolean;
}

export interface SVSoundEvent {
  type: "laser" | "explosion" | "pickup" | "powerup" | "hit" | "boss_roar" | "win" | "lose";
}

export interface SVWorldState {
  stage: SkyVanguardStageDef;
  difficulty: SkyVanguardDifficulty;
  player: {
    x: number;
    y: number;
    w: number;
    h: number;
    hp: number;
    maxHp: number;
    lives: number;
    speed: number;
    firepower: number;
    weapon: SkyVanguardWeaponType;
    weaponLevel: number; // 1..5
    bombs: number;
    shieldTimer: number;
    dodgeTimer: number;
    invulnTimer: number;
    shootTimer: number;
    bodyColor: string;
    trimColor: string;
  };
  escort?: {
    x: number;
    y: number;
    w: number;
    h: number;
    hp: number;
    maxHp: number;
  };
  enemies: SVEnemy[];
  pickups: SVPickup[];
  bullets: SVBullet[];
  particles: SVParticle[];
  bulletCursor: number;
  particleCursor: number;
  waveIndex: number;
  elapsed: number;
  scrollOffset: number;
  score: number;
  medalsCollected: number;
  kills: number;
  damageTaken: number;
  bombFlashTimer: number;
  status: "playing" | "won" | "lost";
  events: SVSoundEvent[];
  bannerText: string | null;
  bannerTimer: number;
}

const SV_BULLET_POOL = 320;
const SV_PARTICLE_POOL = 180;
const WEAPON_CYCLE: SkyVanguardWeaponType[] = ["spread", "laser", "homing", "drones"];

function spawnSVBullet(world: SVWorldState, spec: Omit<SVBullet, "active">): void {
  for (let i = 0; i < world.bullets.length; i++) {
    const idx = (world.bulletCursor + i) % world.bullets.length;
    if (!world.bullets[idx].active) {
      Object.assign(world.bullets[idx], spec, { active: true });
      world.bulletCursor = (idx + 1) % world.bullets.length;
      return;
    }
  }
  Object.assign(world.bullets[world.bulletCursor], spec, { active: true });
  world.bulletCursor = (world.bulletCursor + 1) % world.bullets.length;
}

function spawnSVSparks(
  world: SVWorldState,
  x: number,
  y: number,
  color: string,
  count = 8,
  speed = 170,
): void {
  for (let i = 0; i < count; i++) {
    const idx = world.particleCursor;
    world.particleCursor = (world.particleCursor + 1) % world.particles.length;
    const pt = world.particles[idx];
    const ang = (Math.PI * 2 * i) / count;
    pt.active = true;
    pt.x = x;
    pt.y = y;
    pt.vx = Math.cos(ang) * speed * (0.5 + (i % 3) * 0.25);
    pt.vy = Math.sin(ang) * speed * (0.5 + (i % 3) * 0.25);
    pt.size = 3 + (i % 3);
    pt.life = 0.3 + (i % 3) * 0.1;
    pt.maxLife = pt.life;
    pt.color = color;
  }
}

export function createSVWorld(
  stage: SkyVanguardStageDef,
  options?: {
    difficulty?: SkyVanguardDifficulty;
    jetId?: string;
    jetUpgradeLevel?: number;
  },
): SVWorldState {
  const difficulty = options?.difficulty ?? "normal";
  const jet = getSkyVanguardJet(options?.jetId ?? "vanguard_alpha");
  const upg = options?.jetUpgradeLevel ?? 0;

  const maxHp = Math.round(jet.baseArmor * (1 + upg * 0.16) * (difficulty === "easy" ? 1.25 : 1));
  const speed = jet.baseSpeed * (1 + upg * 0.08);
  const firepower = jet.baseFirepower * (1 + upg * 0.14);

  return {
    stage,
    difficulty,
    player: {
      x: SV_VIEW_W / 2,
      y: SV_VIEW_H - 96,
      w: 32,
      h: 36,
      hp: maxHp,
      maxHp,
      lives: difficulty === "easy" ? 4 : 3,
      speed,
      firepower,
      weapon: jet.defaultWeapon,
      weaponLevel: 1,
      bombs: 2,
      shieldTimer: 0,
      dodgeTimer: 0,
      invulnTimer: 0,
      shootTimer: 0,
      bodyColor: jet.bodyColor,
      trimColor: jet.trimColor,
    },
    escort:
      stage.kind === "escort_mission"
        ? { x: SV_VIEW_W / 2, y: SV_VIEW_H - 170, w: 56, h: 64, hp: 180, maxHp: 180 }
        : undefined,
    enemies: [],
    pickups: [],
    bullets: Array.from({ length: SV_BULLET_POOL }, () => ({
      active: false,
      fromPlayer: true,
      homing: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      damage: 10,
      radius: 4,
      life: 0,
      color: "#38bdf8",
    })),
    particles: Array.from({ length: SV_PARTICLE_POOL }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      size: 3,
      life: 0,
      maxLife: 0.35,
      color: "#facc15",
    })),
    bulletCursor: 0,
    particleCursor: 0,
    waveIndex: 0,
    elapsed: 0,
    scrollOffset: 0,
    score: 0,
    medalsCollected: 0,
    kills: 0,
    damageTaken: 0,
    bombFlashTimer: 0,
    status: "playing",
    events: [],
    bannerText:
      stage.kind === "escort_mission"
        ? "Protect the Allied Freighter!"
        : stage.kind === "asteroid_gauntlet"
          ? "Meteorite Gauntlet — Dodge or Blast!"
          : stage.kind === "speed_run"
            ? "Afterburner Speed Run!"
            : stage.kind === "boss"
              ? `Approaching ${stage.bossName ?? "Zone Dreadnought"}!`
              : null,
    bannerTimer: 3.5,
  };
}

function spawnWaveEnemies(world: SVWorldState, waveIdx: number): void {
  const wave = world.stage.waves[waveIdx];
  const diffMult = world.difficulty === "easy" ? 0.78 : world.difficulty === "hard" ? 1.35 : 1;
  const hpTable: Record<SkyVanguardEnemyKind, number> = {
    scout: 24,
    kamikaze: 20,
    bomber: 68,
    gunboat: 95,
    ground_tank: 55,
    turret_nest: 48,
    asteroid: 42,
    boss: 950 + world.stage.zoneIndex * 260,
  };

  for (let i = 0; i < wave.count; i++) {
    const kind = wave.enemyKind;
    const isBoss = kind === "boss";
    const x =
      wave.pattern === "center_boss"
        ? SV_VIEW_W / 2
        : wave.pattern === "flank"
          ? i % 2 === 0
            ? 56 + i * 28
            : SV_VIEW_W - 56 - i * 28
          : 70 + ((i + 0.5) * (SV_VIEW_W - 140)) / Math.max(1, wave.count);
    const y =
      isBoss
        ? -90
        : wave.pattern === "vee"
          ? -30 - Math.abs(i - (wave.count - 1) / 2) * 34
          : -30 - i * 28;
    const hp = Math.round(hpTable[kind] * diffMult);
    world.enemies.push({
      id: `sv_e_${waveIdx}_${i}_${Math.round(world.elapsed * 100)}`,
      kind,
      x,
      y,
      w: isBoss ? 186 : kind === "gunboat" || kind === "bomber" ? 56 : 34,
      h: isBoss ? 104 : kind === "gunboat" ? 52 : 34,
      vx: wave.pattern === "sine" ? 95 : 0,
      vy: isBoss ? 55 : kind === "kamikaze" ? 165 : kind === "asteroid" ? 140 : 88,
      hp,
      maxHp: hp,
      alive: true,
      age: 0,
      shootTimer: 0.75 + i * 0.15,
      bulletPattern: wave.bulletPattern,
      spiralAngle: 0,
      phase: 1,
      turretLeftHp: isBoss ? Math.round(hp * 0.28) : 0,
      turretRightHp: isBoss ? Math.round(hp * 0.28) : 0,
      shieldHp: isBoss && world.stage.zoneIndex >= 3 ? Math.round(hp * 0.2) : 0,
      armAngle: 0,
    });
  }
}

function hurtSVPlayer(world: SVWorldState, dmg: number): void {
  const p = world.player;
  if (p.invulnTimer > 0 || p.dodgeTimer > 0 || p.shieldTimer > 0) return;
  const scaled = world.difficulty === "easy" ? Math.ceil(dmg * 0.65) : dmg;
  p.hp -= scaled;
  p.invulnTimer = 0.85;
  world.damageTaken += scaled;
  world.events.push({ type: "hit" });
  spawnSVSparks(world, p.x, p.y, "#ef4444", 8, 160);
  if (p.hp <= 0) {
    p.lives -= 1;
    p.weaponLevel = Math.max(1, p.weaponLevel - 1);
    if (p.lives > 0) {
      p.hp = p.maxHp;
      p.invulnTimer = 1.8;
    } else {
      p.hp = 0;
      world.status = "lost";
      world.events.push({ type: "lose" });
    }
  }
}

export function stepSVWorld(world: SVWorldState, input: SVInput, rawDt: number): void {
  if (world.status !== "playing") return;
  const dt = Math.min(rawDt, 0.05);
  world.elapsed += dt;
  world.scrollOffset += world.stage.scrollSpeed * dt;
  world.bombFlashTimer = Math.max(0, world.bombFlashTimer - dt);
  if (world.bannerTimer > 0) {
    world.bannerTimer = Math.max(0, world.bannerTimer - dt);
    if (world.bannerTimer === 0) world.bannerText = null;
  }

  const p = world.player;
  p.invulnTimer = Math.max(0, p.invulnTimer - dt);
  p.dodgeTimer = Math.max(0, p.dodgeTimer - dt);
  p.shieldTimer = Math.max(0, p.shieldTimer - dt);
  p.shootTimer = Math.max(0, p.shootTimer - dt);

  if (input.weaponCyclePressed) {
    const idx = WEAPON_CYCLE.indexOf(p.weapon);
    p.weapon = WEAPON_CYCLE[(idx + 1) % WEAPON_CYCLE.length];
  }
  if (input.dodgeJustPressed && p.dodgeTimer <= 0) {
    p.dodgeTimer = 0.34;
    spawnSVSparks(world, p.x, p.y, "#22d3ee", 6, 120);
  }
  if (input.bombJustPressed && p.bombs > 0) {
    p.bombs -= 1;
    world.bombFlashTimer = 0.45;
    world.events.push({ type: "explosion" });
    for (const b of world.bullets) {
      if (b.active && !b.fromPlayer) b.active = false;
    }
    for (const en of world.enemies) {
      if (!en.alive) continue;
      en.hp -= 120;
      spawnSVSparks(world, en.x, en.y, "#fde047", 10, 200);
      if (en.hp <= 0) {
        en.alive = false;
        world.kills += 1;
        world.score += en.kind === "boss" ? 3000 : 150;
      }
    }
  }

  // Player movement (pointer/touch follow OR WASD/Arrows)
  if (input.pointerActive) {
    const dx = input.pointerX - p.x;
    const dy = input.pointerY - p.y;
    const maxStep = p.speed * 1.45 * dt;
    const dist = Math.hypot(dx, dy);
    if (dist > maxStep && dist > 1) {
      p.x += (dx / dist) * maxStep;
      p.y += (dy / dist) * maxStep;
    } else {
      p.x = input.pointerX;
      p.y = input.pointerY;
    }
  } else {
    const len = Math.hypot(input.moveX, input.moveY);
    const nx = len > 1 ? input.moveX / len : input.moveX;
    const ny = len > 1 ? input.moveY / len : input.moveY;
    p.x += nx * p.speed * dt;
    p.y += ny * p.speed * dt;
  }
  p.x = Math.max(22, Math.min(SV_VIEW_W - 22, p.x));
  p.y = Math.max(36, Math.min(SV_VIEW_H - 28, p.y));

  // Auto-fire Lv 1..5
  if (p.shootTimer <= 0) {
    const lv = p.weaponLevel;
    const dmgBase = (13 + lv * 3.5) * p.firepower;
    if (p.weapon === "spread") {
      p.shootTimer = 0.14;
      const count = Math.min(5, 1 + lv);
      for (let k = 0; k < count; k++) {
        const ang = -Math.PI / 2 + (k - (count - 1) / 2) * 0.14;
        spawnSVBullet(world, {
          fromPlayer: true,
          homing: false,
          x: p.x,
          y: p.y - 16,
          vx: Math.cos(ang) * 640,
          vy: Math.sin(ang) * 640,
          damage: dmgBase,
          radius: 4.5,
          life: 1.4,
          color: "#38bdf8",
        });
      }
    } else if (p.weapon === "laser") {
      p.shootTimer = 0.11;
      const lanes = lv >= 3 ? [-10, 0, 10] : lv >= 2 ? [-7, 7] : [0];
      for (const ox of lanes) {
        spawnSVBullet(world, {
          fromPlayer: true,
          homing: false,
          x: p.x + ox,
          y: p.y - 18,
          vx: 0,
          vy: -860,
          damage: dmgBase * 0.95,
          radius: 4,
          life: 1.0,
          color: "#22d3ee",
        });
      }
    } else if (p.weapon === "homing") {
      p.shootTimer = 0.18;
      const count = Math.min(4, 1 + Math.floor(lv / 2));
      for (let k = 0; k < count; k++) {
        spawnSVBullet(world, {
          fromPlayer: true,
          homing: true,
          x: p.x + (k - (count - 1) / 2) * 14,
          y: p.y - 14,
          vx: (k - (count - 1) / 2) * 90,
          vy: -480,
          damage: dmgBase * 1.15,
          radius: 5,
          life: 1.9,
          color: "#facc15",
        });
      }
    } else {
      // Side-pod drones fire alongside center cannon
      p.shootTimer = 0.15;
      spawnSVBullet(world, {
        fromPlayer: true,
        homing: false,
        x: p.x,
        y: p.y - 18,
        vx: 0,
        vy: -680,
        damage: dmgBase,
        radius: 4.5,
        life: 1.3,
        color: "#4ade80",
      });
      const pods = lv >= 3 ? [-28, 28, -46, 46] : [-28, 28];
      for (const px of pods) {
        spawnSVBullet(world, {
          fromPlayer: true,
          homing: false,
          x: p.x + px,
          y: p.y + 4,
          vx: 0,
          vy: -640,
          damage: dmgBase * 0.6,
          radius: 3.5,
          life: 1.3,
          color: "#a7f3d0",
        });
      }
    }
  }

  // Spawn scheduled waves
  while (
    world.waveIndex < world.stage.waves.length &&
    world.elapsed >= world.stage.waves[world.waveIndex].triggerTime
  ) {
    spawnWaveEnemies(world, world.waveIndex);
    world.waveIndex += 1;
  }

  // Enemies update
  for (const en of world.enemies) {
    if (!en.alive) continue;
    en.age += dt;
    en.shootTimer -= dt;

    if (en.kind === "boss") {
      if (en.y < 112) {
        en.y += en.vy * dt;
      } else {
        en.x = SV_VIEW_W / 2 + Math.sin(en.age * (0.9 + en.phase * 0.35)) * 135;
        en.armAngle += dt * (1.4 + en.phase * 0.6);
      }
      const ratio = en.hp / en.maxHp;
      const nextPhase: 1 | 2 | 3 = ratio <= 0.34 ? 3 : ratio <= 0.68 ? 2 : 1;
      if (nextPhase !== en.phase) {
        en.phase = nextPhase;
        world.events.push({ type: "boss_roar" });
        world.bannerText = `${world.stage.bossName ?? "Boss"} — Phase ${nextPhase}!`;
        world.bannerTimer = 2.4;
      }
      if (en.shootTimer <= 0) {
        en.shootTimer = en.phase === 1 ? 0.95 : en.phase === 2 ? 0.65 : 0.45;
        en.spiralAngle += 0.45;
        const arms = en.phase === 1 ? 5 : en.phase === 2 ? 8 : 11;
        for (let a = 0; a < arms; a++) {
          const ang = en.spiralAngle + (Math.PI * 2 * a) / arms;
          spawnSVBullet(world, {
            fromPlayer: false,
            homing: false,
            x: en.x,
            y: en.y + 24,
            vx: Math.cos(ang) * 185,
            vy: Math.sin(ang) * 185,
            damage: 14,
            radius: 5,
            life: 4.5,
            color: en.phase === 3 ? "#f43f5e" : "#fb923c",
          });
        }
        // Wing turrets fire aimed shots while intact
        if (en.turretLeftHp > 0) {
          const dx = p.x - (en.x - 62);
          const dy = p.y - en.y;
          const d = Math.hypot(dx, dy) || 1;
          spawnSVBullet(world, {
            fromPlayer: false,
            homing: false,
            x: en.x - 62,
            y: en.y + 18,
            vx: (dx / d) * 240,
            vy: (dy / d) * 240,
            damage: 12,
            radius: 4.5,
            life: 3.5,
            color: "#fde047",
          });
        }
        if (en.turretRightHp > 0) {
          const dx = p.x - (en.x + 62);
          const dy = p.y - en.y;
          const d = Math.hypot(dx, dy) || 1;
          spawnSVBullet(world, {
            fromPlayer: false,
            homing: false,
            x: en.x + 62,
            y: en.y + 18,
            vx: (dx / d) * 240,
            vy: (dy / d) * 240,
            damage: 12,
            radius: 4.5,
            life: 3.5,
            color: "#fde047",
          });
        }
      }
    } else {
      en.y += en.vy * dt;
      if (en.kind === "kamikaze") {
        en.x += Math.sign(p.x - en.x) * 85 * dt;
      } else {
        en.x += Math.sin(en.age * 3) * en.vx * dt;
      }
      en.x = Math.max(24, Math.min(SV_VIEW_W - 24, en.x));

      if (en.kind !== "asteroid" && en.shootTimer <= 0 && en.y > 20 && en.y < SV_VIEW_H - 120) {
        en.shootTimer = en.kind === "gunboat" ? 1.15 : 1.7;
        const dx = p.x - en.x;
        const dy = p.y - en.y;
        const dist = Math.hypot(dx, dy) || 1;
        if (en.bulletPattern === "wall") {
          for (let w = -1; w <= 1; w++) {
            spawnSVBullet(world, {
              fromPlayer: false,
              homing: false,
              x: en.x + w * 18,
              y: en.y + 14,
              vx: w * 35,
              vy: 230,
              damage: 12,
              radius: 4.5,
              life: 3.5,
              color: "#fb7185",
            });
          }
        } else {
          spawnSVBullet(world, {
            fromPlayer: false,
            homing: false,
            x: en.x,
            y: en.y + 14,
            vx: (dx / dist) * 225,
            vy: (dy / dist) * 225,
            damage: 12,
            radius: 4.5,
            life: 3.5,
            color: "#fb923c",
          });
        }
      }

      if (en.y > SV_VIEW_H + 60) {
        en.alive = false;
      }
    }

    // Contact collision with player or escort
    if (
      Math.abs(p.x - en.x) < (p.w + en.w) * 0.42 &&
      Math.abs(p.y - en.y) < (p.h + en.h) * 0.42
    ) {
      hurtSVPlayer(world, 22);
    }
    if (
      world.escort &&
      Math.abs(world.escort.x - en.x) < (world.escort.w + en.w) * 0.45 &&
      Math.abs(world.escort.y - en.y) < (world.escort.h + en.h) * 0.45
    ) {
      world.escort.hp -= 18;
      en.alive = false;
      spawnSVSparks(world, en.x, en.y, "#fb923c", 10, 160);
      if (world.escort.hp <= 0) {
        world.status = "lost";
        world.events.push({ type: "lose" });
      }
    }
  }

  // Bullets step (pooled)
  for (const b of world.bullets) {
    if (!b.active) continue;
    b.life -= dt;
    if (b.life <= 0) {
      b.active = false;
      continue;
    }
    if (b.homing && b.fromPlayer) {
      const target = world.enemies.find((e) => e.alive && e.y > 0);
      if (target) {
        const dx = target.x - b.x;
        const dy = target.y - b.y;
        const d = Math.hypot(dx, dy) || 1;
        b.vx += (dx / d) * 1400 * dt;
        b.vy += (dy / d) * 1400 * dt;
        const spd = Math.hypot(b.vx, b.vy) || 1;
        b.vx = (b.vx / spd) * 520;
        b.vy = (b.vy / spd) * 520;
      }
    }
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    if (b.x < -30 || b.x > SV_VIEW_W + 30 || b.y < -40 || b.y > SV_VIEW_H + 40) {
      b.active = false;
      continue;
    }

    if (b.fromPlayer) {
      for (const en of world.enemies) {
        if (!en.alive) continue;
        if (
          Math.abs(b.x - en.x) < en.w * 0.5 + b.radius &&
          Math.abs(b.y - en.y) < en.h * 0.5 + b.radius
        ) {
          b.active = false;
          if (en.kind === "boss" && en.shieldHp > 0) {
            en.shieldHp -= b.damage;
            spawnSVSparks(world, b.x, b.y, "#22d3ee", 4, 110);
          } else {
            if (en.kind === "boss") {
              if (b.x < en.x - 42 && en.turretLeftHp > 0) en.turretLeftHp -= b.damage;
              else if (b.x > en.x + 42 && en.turretRightHp > 0) en.turretRightHp -= b.damage;
            }
            en.hp -= b.damage;
            spawnSVSparks(world, b.x, b.y, "#fbbf24", 4, 110);
          }
          if (en.hp <= 0) {
            en.alive = false;
            world.kills += 1;
            world.score += en.kind === "boss" ? 3500 : en.kind === "gunboat" ? 280 : 120;
            world.events.push({ type: "explosion" });
            spawnSVSparks(world, en.x, en.y, "#fb923c", en.kind === "boss" ? 28 : 10, 210);

            // Drop pickup
            if (en.kind !== "boss" && (world.kills % 4 === 0 || en.kind === "gunboat" || en.kind === "bomber")) {
              const dropRoll = world.kills % 5;
              const pkKind: SkyVanguardPickupKind =
                dropRoll === 0
                  ? "weapon_upgrade"
                  : dropRoll === 1
                    ? "medal"
                    : dropRoll === 2
                      ? "shield"
                      : dropRoll === 3
                        ? "bomb"
                        : "repair";
              world.pickups.push({
                id: `pk_${world.kills}_${Math.round(world.elapsed * 100)}`,
                kind: pkKind,
                x: en.x,
                y: en.y,
                vy: 95,
                alive: true,
              });
            }
          }
          break;
        }
      }
    } else {
      if (
        Math.abs(b.x - p.x) < 12 + b.radius &&
        Math.abs(b.y - p.y) < 14 + b.radius
      ) {
        b.active = false;
        hurtSVPlayer(world, b.damage);
      } else if (
        world.escort &&
        Math.abs(b.x - world.escort.x) < world.escort.w * 0.45 &&
        Math.abs(b.y - world.escort.y) < world.escort.h * 0.45
      ) {
        b.active = false;
        world.escort.hp -= b.damage;
        if (world.escort.hp <= 0) {
          world.status = "lost";
          world.events.push({ type: "lose" });
        }
      }
    }
  }

  // Pickups
  for (const pk of world.pickups) {
    if (!pk.alive) continue;
    pk.y += pk.vy * dt;
    if (pk.y > SV_VIEW_H + 30) {
      pk.alive = false;
      continue;
    }
    if (Math.abs(pk.x - p.x) < 28 && Math.abs(pk.y - p.y) < 28) {
      pk.alive = false;
      world.score += 100;
      if (pk.kind === "weapon_upgrade") {
        p.weaponLevel = Math.min(5, p.weaponLevel + 1);
        world.events.push({ type: "powerup" });
        world.bannerText = `Weapon Level ${p.weaponLevel}!`;
        world.bannerTimer = 1.6;
      } else if (pk.kind === "medal") {
        world.medalsCollected += 2;
        world.events.push({ type: "pickup" });
      } else if (pk.kind === "shield") {
        p.shieldTimer = 8;
        world.events.push({ type: "powerup" });
      } else if (pk.kind === "bomb") {
        p.bombs = Math.min(5, p.bombs + 1);
        world.events.push({ type: "pickup" });
      } else if (pk.kind === "repair") {
        p.hp = Math.min(p.maxHp, p.hp + 40);
        world.events.push({ type: "pickup" });
      } else if (pk.kind === "extra_life") {
        p.lives += 1;
        world.events.push({ type: "powerup" });
      }
    }
  }

  // Particles
  for (const pt of world.particles) {
    if (!pt.active) continue;
    pt.life -= dt;
    if (pt.life <= 0) {
      pt.active = false;
      continue;
    }
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
  }

  // Win condition
  if (world.stage.kind === "boss") {
    const bossWaveSpawned = world.waveIndex >= world.stage.waves.length;
    const bossAlive = world.enemies.some((e) => e.kind === "boss" && e.alive);
    if (bossWaveSpawned && !bossAlive) {
      world.status = "won";
      world.events.push({ type: "win" });
    }
  } else {
    const allSpawned = world.waveIndex >= world.stage.waves.length;
    const anyAlive = world.enemies.some((e) => e.alive);
    if (world.elapsed >= world.stage.durationSec || (allSpawned && !anyAlive && world.elapsed > 8)) {
      world.status = "won";
      world.events.push({ type: "win" });
    }
  }
}

export function computeSVStars(world: SVWorldState): number {
  let stars = 1;
  if (world.damageTaken <= 45) stars += 1;
  if (world.kills >= 12 || world.medalsCollected >= 4) stars += 1;
  return Math.min(3, stars);
}

export function renderSVWorld(ctx: CanvasRenderingContext2D, world: SVWorldState): void {
  const zone =
    SKY_VANGUARD_ZONES[world.stage.zoneIndex - 1] ?? SKY_VANGUARD_ZONES[0];

  const grad = ctx.createLinearGradient(0, 0, 0, SV_VIEW_H);
  grad.addColorStop(0, zone.skyTop);
  grad.addColorStop(1, zone.skyBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, SV_VIEW_W, SV_VIEW_H);

  // Parallax ground grid & clouds
  ctx.fillStyle = "rgba(255,255,255,0.08)";
  const bandStep = 90;
  const bandOff = world.scrollOffset % bandStep;
  for (let y = -bandStep + bandOff; y < SV_VIEW_H; y += bandStep) {
    ctx.fillRect(0, y, SV_VIEW_W, 2);
  }
  ctx.fillStyle = "rgba(255,255,255,0.16)";
  for (let i = 0; i < 14; i++) {
    const cx = (i * 83) % SV_VIEW_W;
    const cy = ((i * 117 + world.scrollOffset * 1.45) % (SV_VIEW_H + 60)) - 30;
    ctx.beginPath();
    ctx.arc(cx, cy, 18 + (i % 3) * 8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Escort Freighter
  if (world.escort) {
    const es = world.escort;
    ctx.fillStyle = "#0ea5e9";
    ctx.fillRect(es.x - es.w / 2, es.y - es.h / 2, es.w, es.h);
    ctx.strokeStyle = "#e0f2fe";
    ctx.lineWidth = 2;
    ctx.strokeRect(es.x - es.w / 2, es.y - es.h / 2, es.w, es.h);
    ctx.fillStyle = "#10b981";
    ctx.fillRect(es.x - 24, es.y - es.h / 2 - 8, (48 * Math.max(0, es.hp)) / es.maxHp, 4);
  }

  // Pickups
  for (const pk of world.pickups) {
    if (!pk.alive) continue;
    ctx.fillStyle =
      pk.kind === "weapon_upgrade"
        ? "#f97316"
        : pk.kind === "shield"
          ? "#22d3ee"
          : pk.kind === "bomb"
            ? "#ef4444"
            : pk.kind === "repair"
              ? "#22c55e"
              : "#facc15";
    ctx.beginPath();
    ctx.arc(pk.x, pk.y, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  // Enemies
  for (const en of world.enemies) {
    if (!en.alive) continue;
    if (en.kind === "boss") {
      // Multi-part Zone Boss (main hull + rotating arms + left/right turrets + core + shield)
      ctx.save();
      ctx.translate(en.x, en.y);
      // Rotating arms
      ctx.strokeStyle = "#94a3b8";
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(Math.cos(en.armAngle) * -86, Math.sin(en.armAngle) * 26);
      ctx.lineTo(Math.cos(en.armAngle) * 86, Math.sin(en.armAngle) * -26);
      ctx.stroke();

      // Main armored hull
      ctx.fillStyle = "#7f1d1d";
      ctx.fillRect(-en.w / 2, -en.h / 2, en.w, en.h);
      ctx.strokeStyle = "#fde047";
      ctx.lineWidth = 2.5;
      ctx.strokeRect(-en.w / 2, -en.h / 2, en.w, en.h);

      // Wing turrets
      if (en.turretLeftHp > 0) {
        ctx.fillStyle = "#475569";
        ctx.fillRect(-78, -14, 28, 36);
      }
      if (en.turretRightHp > 0) {
        ctx.fillStyle = "#475569";
        ctx.fillRect(50, -14, 28, 36);
      }
      // Weak point core
      ctx.fillStyle = en.phase === 3 ? "#f43f5e" : "#22d3ee";
      ctx.beginPath();
      ctx.arc(0, 8, 18, 0, Math.PI * 2);
      ctx.fill();

      // Energy shield ring
      if (en.shieldHp > 0) {
        ctx.strokeStyle = "#38bdf8";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(0, 0, en.w * 0.6, en.h * 0.65, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    } else if (en.kind === "asteroid") {
      ctx.fillStyle = "#78716c";
      ctx.beginPath();
      ctx.arc(en.x, en.y, en.w * 0.48, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#292524";
      ctx.lineWidth = 2;
      ctx.stroke();
    } else {
      ctx.fillStyle =
        en.kind === "gunboat"
          ? "#b91c1c"
          : en.kind === "bomber"
            ? "#9333ea"
            : en.kind === "kamikaze"
              ? "#f59e0b"
              : "#ef4444";
      ctx.beginPath();
      ctx.moveTo(en.x, en.y + en.h * 0.5);
      ctx.lineTo(en.x - en.w * 0.5, en.y - en.h * 0.45);
      ctx.lineTo(en.x + en.w * 0.5, en.y - en.h * 0.45);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }

  // Player Jet
  const p = world.player;
  if (!(p.invulnTimer > 0 && Math.floor(p.invulnTimer * 18) % 2 === 0)) {
    if (p.shieldTimer > 0) {
      ctx.strokeStyle = "#22d3ee";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 26, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = p.dodgeTimer > 0 ? "#a855f7" : p.bodyColor;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - 20);
    ctx.lineTo(p.x - 18, p.y + 15);
    ctx.lineTo(p.x, p.y + 9);
    ctx.lineTo(p.x + 18, p.y + 15);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = p.trimColor;
    ctx.lineWidth = 2;
    ctx.stroke();

    if (p.weapon === "drones") {
      ctx.fillStyle = "#4ade80";
      ctx.beginPath();
      ctx.arc(p.x - 28, p.y + 4, 5, 0, Math.PI * 2);
      ctx.arc(p.x + 28, p.y + 4, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Bullets
  for (const b of world.bullets) {
    if (!b.active) continue;
    ctx.fillStyle = b.color;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
    ctx.fill();
  }

  // Particles
  for (const pt of world.particles) {
    if (!pt.active) continue;
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
  }
  ctx.globalAlpha = 1;

  if (world.bombFlashTimer > 0) {
    ctx.fillStyle = `rgba(255,255,255,${Math.min(0.65, world.bombFlashTimer * 1.4)})`;
    ctx.fillRect(0, 0, SV_VIEW_W, SV_VIEW_H);
  }
}
