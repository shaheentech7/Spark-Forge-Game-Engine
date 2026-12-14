import { SkyRealmsLevelDef, SkyRealmsObjType, SkyRealmsUpgrades } from "./types";

export interface SREntity {
  id: string;
  type: SkyRealmsObjType;
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  d: number;
  originX: number;
  originY: number;
  originZ: number;
  vx: number;
  vy: number;
  vz: number;
  rotY: number;
  range: number;
  axis: "x" | "y" | "z";
  interval: number;
  timer: number;
  linkId?: string;
  bossKind?: "storm_golem" | "sky_titan";
  hp: number;
  maxHp: number;
  alive: boolean;
  activated: boolean;
  hitFlash: number;
  fallState?: "idle" | "shaking" | "falling" | "respawn";
  bossState?: "patrol" | "telegraph" | "slam" | "recover";
  bossTimer?: number;
}

export interface SRProjectile {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  r: number;
  color: string;
  ttl: number;
}

export interface SRParticle {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  color: string;
  life: number;
  maxLife: number;
}

export interface SRPlayer {
  x: number;
  y: number;
  z: number;
  radius: number;
  height: number;
  vx: number;
  vy: number;
  vz: number;
  facingYaw: number;
  grounded: boolean;
  gliding: boolean;
  coyoteTimer: number;
  jumpBufferTimer: number;
  airJumpsLeft: number;
  invulnTimer: number;
  speedBoostTimer: number;
  glideBoostTimer: number;
  hasShield: boolean;
  spawnX: number;
  spawnY: number;
  spawnZ: number;
}

export interface SRInput {
  moveX: number; // -1..1 (camera-relative right)
  moveZ: number; // -1..1 (camera-relative forward: -1 forward, +1 back)
  cameraYaw: number;
  sprintHeld: boolean;
  jumpHeld: boolean;
  jumpJustPressed: boolean;
}

export type SREventKind =
  | "jump"
  | "gem"
  | "hit"
  | "hurt"
  | "bounce"
  | "powerup"
  | "unlock"
  | "checkpoint"
  | "boss_hit"
  | "win"
  | "lose";

export interface SRWorldState {
  level: SkyRealmsLevelDef;
  player: SRPlayer;
  entities: SREntity[];
  projectiles: SRProjectile[];
  particles: SRParticle[];
  particleCursor: number;
  status: "playing" | "won" | "lost";
  health: number;
  maxHealth: number;
  lives: number;
  gemsCollected: number;
  keysHeld: string[];
  elapsed: number;
  timeOfDay: number;
  shakeTrauma: number;
  hitstop: number;
  bossVictoryDelay: number;
  events: SREventKind[];
}

export const SR_PHYSICS = {
  gravity: 24,
  walkSpeed: 7.5,
  sprintSpeed: 11.2,
  jumpVel: 10.8,
  doubleJumpVel: 10.1,
  bounceVel: 16.5,
  glideMaxFall: -2.7,
};

export function createSRWorld(level: SkyRealmsLevelDef, upgrades: SkyRealmsUpgrades): SRWorldState {
  let spawnX = 0;
  let spawnY = 0;
  let spawnZ = 10;
  const entities: SREntity[] = [];

  level.objects.forEach((o, idx) => {
    if (o.type === "player") {
      spawnX = o.x;
      spawnY = o.y;
      spawnZ = o.z;
      return;
    }

    const isBoss = o.type === "boss";
    const w = o.w ?? (isBoss ? 3.2 : o.type === "island" ? 10 : o.type === "bounce_pad" ? 2.4 : 1.3);
    const h = o.h ?? (isBoss ? 3.4 : o.type === "island" ? 2.2 : o.type === "bounce_pad" ? 0.45 : 1.3);
    const d = o.d ?? (isBoss ? 3.2 : o.type === "island" ? 10 : o.type === "bounce_pad" ? 2.4 : 1.3);

    entities.push({
      id: `${level.id}_e_${idx}`,
      type: o.type,
      x: o.x,
      y: o.y,
      z: o.z,
      w,
      h,
      d,
      originX: o.x,
      originY: o.y,
      originZ: o.z,
      vx: o.type === "enemy_patrol" ? 2.8 : 0,
      vy: 0,
      vz: 0,
      rotY: o.rotY ?? 0,
      range: o.range ?? 3.5,
      axis: o.axis ?? "x",
      interval: o.interval ?? 2.2,
      timer: (idx % 4) * 0.4,
      linkId: o.linkId,
      bossKind: o.bossKind,
      hp: o.hp ?? (isBoss ? 10 : o.type === "enemy_chaser" ? 2 : 1),
      maxHp: o.hp ?? (isBoss ? 10 : o.type === "enemy_chaser" ? 2 : 1),
      alive: true,
      activated: false,
      hitFlash: 0,
      fallState: o.type === "falling_tile" ? "idle" : undefined,
      bossState: isBoss ? "patrol" : undefined,
      bossTimer: isBoss ? 2.0 : undefined,
    });
  });

  const maxHealth = upgrades.extraHeart ? 4 : 3;
  const particles: SRParticle[] = Array.from({ length: 120 }, () => ({
    active: false,
    x: 0,
    y: 0,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    color: "#facc15",
    life: 0,
    maxLife: 0.45,
  }));

  return {
    level,
    player: {
      x: spawnX,
      y: spawnY,
      z: spawnZ,
      radius: 0.55,
      height: 1.7,
      vx: 0,
      vy: 0,
      vz: 0,
      facingYaw: 0,
      grounded: true,
      gliding: false,
      coyoteTimer: 0.12,
      jumpBufferTimer: 0,
      airJumpsLeft: 1,
      invulnTimer: 0,
      speedBoostTimer: 0,
      glideBoostTimer: 0,
      hasShield: false,
      spawnX,
      spawnY,
      spawnZ,
    },
    entities,
    projectiles: [],
    particles,
    particleCursor: 0,
    status: "playing",
    health: maxHealth,
    maxHealth,
    lives: 3,
    gemsCollected: 0,
    keysHeld: [],
    elapsed: 0,
    timeOfDay: level.initialTimeOfDay,
    shakeTrauma: 0,
    hitstop: 0,
    bossVictoryDelay: 0,
    events: [],
  };
}

function spawnParticles3D(world: SRWorldState, x: number, y: number, z: number, color: string, count: number, spd = 5.5) {
  for (let i = 0; i < count; i++) {
    const pt = world.particles[world.particleCursor];
    world.particleCursor = (world.particleCursor + 1) % world.particles.length;
    const a = (Math.PI * 2 * i) / count + Math.random() * 0.4;
    const r = spd * (0.5 + Math.random() * 0.7);
    pt.active = true;
    pt.x = x;
    pt.y = y;
    pt.z = z;
    pt.vx = Math.cos(a) * r;
    pt.vy = 2.5 + Math.random() * 3.5;
    pt.vz = Math.sin(a) * r;
    pt.color = color;
    pt.life = 0.45;
    pt.maxLife = 0.45;
  }
}

function hurtSRPlayer(world: SRWorldState, pushX: number, pushZ: number) {
  const p = world.player;
  if (p.invulnTimer > 0 || world.status !== "playing") return;

  if (p.hasShield) {
    p.hasShield = false;
    p.invulnTimer = 1.1;
    p.vy = 6.5;
    world.shakeTrauma = 0.45;
    world.events.push("hit");
    spawnParticles3D(world, p.x, p.y + 0.9, p.z, "#38bdf8", 12);
    return;
  }

  world.health -= 1;
  p.invulnTimer = 1.25;
  p.vy = 6.5;
  p.vx = pushX * 5.5;
  p.vz = pushZ * 5.5;
  world.hitstop = 0.045;
  world.shakeTrauma = 0.65;
  world.events.push("hurt");
  spawnParticles3D(world, p.x, p.y + 0.9, p.z, "#ef4444", 14);

  if (world.health <= 0) {
    world.lives -= 1;
    if (world.lives <= 0) {
      world.status = "lost";
      world.events.push("lose");
    } else {
      world.health = world.maxHealth;
      p.x = p.spawnX;
      p.y = p.spawnY + 0.4;
      p.z = p.spawnZ;
      p.vx = 0;
      p.vy = 0;
      p.vz = 0;
      p.invulnTimer = 1.5;
    }
  }
}

export function stepSRWorld(
  world: SRWorldState,
  input: SRInput,
  rawDt: number,
  upgrades: SkyRealmsUpgrades,
) {
  world.events.length = 0;
  if (world.status !== "playing") return;

  const dt = Math.min(0.05, Math.max(0.001, rawDt));
  world.shakeTrauma = Math.max(0, world.shakeTrauma - dt * 1.9);

  for (const pt of world.particles) {
    if (!pt.active) continue;
    pt.life -= dt;
    if (pt.life <= 0) {
      pt.active = false;
      continue;
    }
    pt.vy -= 14 * dt;
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.z += pt.vz * dt;
  }

  if (world.hitstop > 0) {
    world.hitstop = Math.max(0, world.hitstop - dt);
    return;
  }

  if (world.bossVictoryDelay > 0) {
    world.bossVictoryDelay -= dt;
    if (world.bossVictoryDelay <= 0) {
      world.status = "won";
      world.events.push("win");
    }
    return;
  }

  world.elapsed += dt;
  if (world.level.dayNightCycle) {
    world.timeOfDay = (world.timeOfDay + dt * 0.14) % 24;
  }

  // Timed Race check
  if (world.level.timeLimitSec && world.elapsed >= world.level.timeLimitSec) {
    world.status = "lost";
    world.events.push("lose");
    return;
  }

  const p = world.player;
  p.invulnTimer = Math.max(0, p.invulnTimer - dt);
  p.speedBoostTimer = Math.max(0, p.speedBoostTimer - dt);
  p.glideBoostTimer = Math.max(0, p.glideBoostTimer - dt);
  p.coyoteTimer = p.grounded ? 0.13 : Math.max(0, p.coyoteTimer - dt);
  p.jumpBufferTimer = input.jumpJustPressed ? 0.14 : Math.max(0, p.jumpBufferTimer - dt);

  // Move platforms & falling tiles first
  for (const ent of world.entities) {
    if (!ent.alive) continue;
    ent.hitFlash = Math.max(0, ent.hitFlash - dt);

    if (ent.type === "moving_platform") {
      const prevX = ent.x;
      const prevY = ent.y;
      const prevZ = ent.z;
      ent.timer += dt * 1.3;
      const offset = Math.sin(ent.timer) * ent.range;
      if (ent.axis === "y") ent.y = ent.originY + offset;
      else if (ent.axis === "z") ent.z = ent.originZ + offset;
      else ent.x = ent.originX + offset;

      // Carry player if standing on it
      if (
        p.grounded &&
        Math.abs(p.x - prevX) <= ent.w * 0.55 + p.radius &&
        Math.abs(p.z - prevZ) <= ent.d * 0.55 + p.radius &&
        Math.abs(p.y - prevY) < 0.45
      ) {
        p.x += ent.x - prevX;
        p.y += ent.y - prevY;
        p.z += ent.z - prevZ;
      }
    } else if (ent.type === "falling_tile") {
      if (ent.fallState === "shaking") {
        ent.timer -= dt;
        if (ent.timer <= 0) {
          ent.fallState = "falling";
          ent.timer = 2.6;
        }
      } else if (ent.fallState === "falling") {
        ent.vy -= 18 * dt;
        ent.y += ent.vy * dt;
        ent.timer -= dt;
        if (ent.timer <= 0) {
          ent.fallState = "idle";
          ent.y = ent.originY;
          ent.vy = 0;
        }
      }
    } else if (ent.type === "rotating_blade") {
      ent.rotY += dt * 3.8;
    }
  }

  // Camera-relative horizontal movement vector
  const sinYaw = Math.sin(input.cameraYaw);
  const cosYaw = Math.cos(input.cameraYaw);
  const rx = cosYaw;
  const rz = -sinYaw;
  const fx = sinYaw;
  const fz = cosYaw;

  let worldDirX = input.moveX * rx + input.moveZ * fx;
  let worldDirZ = input.moveX * rz + input.moveZ * fz;
  const dirLen = Math.hypot(worldDirX, worldDirZ);
  if (dirLen > 0.001) {
    worldDirX /= dirLen;
    worldDirZ /= dirLen;
    p.facingYaw = Math.atan2(worldDirX, worldDirZ);
  }

  const baseSpeed = input.sprintHeld ? SR_PHYSICS.sprintSpeed : SR_PHYSICS.walkSpeed;
  const upgradeMult = (upgrades.swiftBoots ? 1.18 : 1) * (p.speedBoostTimer > 0 ? 1.38 : 1);
  const targetVx = worldDirX * baseSpeed * upgradeMult;
  const targetVz = worldDirZ * baseSpeed * upgradeMult;
  const accel = p.grounded ? 15 : 8.5;
  p.vx += (targetVx - p.vx) * Math.min(1, dt * accel);
  p.vz += (targetVz - p.vz) * Math.min(1, dt * accel);

  // Jump & Double Jump
  if (p.jumpBufferTimer > 0) {
    if (p.coyoteTimer > 0) {
      p.vy = SR_PHYSICS.jumpVel;
      p.grounded = false;
      p.coyoteTimer = 0;
      p.jumpBufferTimer = 0;
      world.events.push("jump");
      spawnParticles3D(world, p.x, p.y + 0.1, p.z, "#e2e8f0", 5, 3);
    } else if (p.airJumpsLeft > 0) {
      p.vy = SR_PHYSICS.doubleJumpVel;
      p.airJumpsLeft -= 1;
      p.jumpBufferTimer = 0;
      world.events.push("jump");
      spawnParticles3D(world, p.x, p.y + 0.2, p.z, "#7dd3fc", 8, 4);
    }
  }

  // Glide when holding jump while descending
  p.gliding = !p.grounded && input.jumpHeld && p.vy < 0;
  p.vy -= SR_PHYSICS.gravity * dt;
  if (p.gliding) {
    const glideCap = upgrades.skyWings || p.glideBoostTimer > 0 ? SR_PHYSICS.glideMaxFall * 0.55 : SR_PHYSICS.glideMaxFall;
    if (p.vy < glideCap) p.vy = glideCap;
  }

  // Integrate X / Z with solid pillars & locked doors
  p.x += p.vx * dt;
  p.z += p.vz * dt;

  for (const ent of world.entities) {
    if (!ent.alive) continue;
    if (ent.type !== "ruin_pillar" && ent.type !== "door" && ent.type !== "rock") continue;
    // Skip if player is above pillar top
    if (p.y >= ent.y + ent.h - 0.15) continue;
    if (p.y + p.height <= ent.y) continue;

    const halfW = ent.w * 0.5 + p.radius;
    const halfD = ent.d * 0.5 + p.radius;
    const dx = p.x - ent.x;
    const dz = p.z - ent.z;
    if (Math.abs(dx) < halfW && Math.abs(dz) < halfD) {
      if (ent.type === "door" && ent.linkId && world.keysHeld.includes(ent.linkId)) {
        ent.alive = false;
        world.events.push("unlock");
        spawnParticles3D(world, ent.x, ent.y + 1.5, ent.z, "#facc15", 14);
        continue;
      }
      const ox = halfW - Math.abs(dx);
      const oz = halfD - Math.abs(dz);
      if (ox < oz) {
        p.x += dx >= 0 ? ox : -ox;
        p.vx = 0;
      } else {
        p.z += dz >= 0 ? oz : -oz;
        p.vz = 0;
      }
    }
  }

  // Integrate Y & check walkable platforms (islands, moving_platform, falling_tile, ruin_pillar tops)
  const prevY = p.y;
  p.y += p.vy * dt;
  p.grounded = false;

  for (const ent of world.entities) {
    if (!ent.alive) continue;
    const isFloor =
      ent.type === "island" ||
      ent.type === "moving_platform" ||
      ent.type === "falling_tile" ||
      ent.type === "ruin_pillar";
    if (!isFloor) continue;

    const topY = ent.type === "ruin_pillar" ? ent.y + ent.h : ent.y;
    const halfW = ent.w * 0.5 + p.radius * 0.65;
    const halfD = ent.d * 0.5 + p.radius * 0.65;
    if (Math.abs(p.x - ent.x) <= halfW && Math.abs(p.z - ent.z) <= halfD) {
      if (p.vy <= 0 && prevY >= topY - 0.55 && p.y <= topY + 0.05) {
        p.y = topY;
        p.vy = 0;
        p.grounded = true;
        p.gliding = false;
        p.airJumpsLeft = 1;
        if (ent.type === "falling_tile" && ent.fallState === "idle") {
          ent.fallState = "shaking";
          ent.timer = 0.75;
        }
      }
    }
  }

  // Void fall respawn
  if (p.y < -14) {
    p.invulnTimer = 0;
    p.hasShield = false;
    hurtSRPlayer(world, 0, 0);
    if (world.status === "playing") {
      p.x = p.spawnX;
      p.y = p.spawnY + 0.5;
      p.z = p.spawnZ;
      p.vx = 0;
      p.vy = 0;
      p.vz = 0;
    }
  }

  // Update interactive entities, enemies, bosses
  for (const ent of world.entities) {
    if (!ent.alive) continue;

    if (ent.type === "enemy_patrol") {
      ent.x += ent.vx * dt;
      if (ent.x > ent.originX + ent.range) {
        ent.x = ent.originX + ent.range;
        ent.vx = -Math.abs(ent.vx);
      } else if (ent.x < ent.originX - ent.range) {
        ent.x = ent.originX - ent.range;
        ent.vx = Math.abs(ent.vx);
      }
    } else if (ent.type === "enemy_chaser") {
      const dx = p.x - ent.x;
      const dz = p.z - ent.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 0.3 && dist < 11) {
        const nx = ent.x + (dx / dist) * 3.6 * dt;
        const nz = ent.z + (dz / dist) * 3.6 * dt;
        if (Math.hypot(nx - ent.originX, nz - ent.originZ) <= ent.range + 1.5) {
          ent.x = nx;
          ent.z = nz;
        }
      }
    } else if (ent.type === "enemy_shooter") {
      ent.timer -= dt;
      if (ent.timer <= 0) {
        ent.timer = ent.interval;
        const dx = p.x - ent.x;
        const dz = p.z - ent.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.5 && dist < 20) {
          world.projectiles.push({
            x: ent.x,
            y: ent.y + 1.1,
            z: ent.z,
            vx: (dx / dist) * 9.5,
            vy: 0,
            vz: (dz / dist) * 9.5,
            r: 0.38,
            color: "#c084fc",
            ttl: 2.6,
          });
        }
      }
    } else if (ent.type === "boss") {
      ent.bossTimer = (ent.bossTimer ?? 2.0) - dt;
      const enraged = ent.hp <= Math.ceil(ent.maxHp * 0.5);
      const speed = (ent.bossKind === "sky_titan" ? 3.8 : 3.1) * (enraged ? 1.4 : 1);
      if (ent.bossState === "patrol") {
        const dx = p.x - ent.x;
        const dz = p.z - ent.z;
        const dist = Math.max(0.01, Math.hypot(dx, dz));
        ent.x += (dx / dist) * speed * dt;
        ent.z += (dz / dist) * speed * dt;
        ent.rotY = Math.atan2(dx, dz);
        if (ent.bossTimer <= 0) {
          ent.bossState = "telegraph";
          ent.bossTimer = 0.6;
        }
      } else if (ent.bossState === "telegraph") {
        if (ent.bossTimer <= 0) {
          ent.bossState = "slam";
          ent.vy = 11.5;
          ent.bossTimer = 1.6;
        }
      } else if (ent.bossState === "slam") {
        ent.vy -= 26 * dt;
        ent.y += ent.vy * dt;
        if (ent.y <= ent.originY) {
          ent.y = ent.originY;
          ent.vy = 0;
          ent.bossState = "recover";
          ent.bossTimer = enraged ? 1.0 : 1.35;
          world.shakeTrauma = 0.5;
          spawnParticles3D(world, ent.x, ent.y + 0.5, ent.z, "#a855f7", 14);
          const count = ent.bossKind === "sky_titan" ? (enraged ? 8 : 6) : 4;
          for (let s = 0; s < count; s++) {
            const ang = (Math.PI * 2 * s) / count;
            world.projectiles.push({
              x: ent.x,
              y: ent.y + 1.0,
              z: ent.z,
              vx: Math.cos(ang) * 8.5,
              vy: 0,
              vz: Math.sin(ang) * 8.5,
              r: 0.42,
              color: ent.bossKind === "sky_titan" ? "#e879f9" : "#38bdf8",
              ttl: 2.8,
            });
          }
        }
      } else if (ent.bossState === "recover") {
        if (ent.bossTimer <= 0) {
          ent.bossState = "patrol";
          ent.bossTimer = enraged ? 1.5 : 2.1;
        }
      }
    }

    // Distance / Box check vs Player
    const dx = p.x - ent.x;
    const dz = p.z - ent.z;
    const horizDist = Math.hypot(dx, dz);

    switch (ent.type) {
      case "gem":
        if (horizDist < 1.3 && Math.abs(p.y + 0.8 - ent.y) < 1.5) {
          ent.alive = false;
          world.gemsCollected += 1;
          world.events.push("gem");
          spawnParticles3D(world, ent.x, ent.y, ent.z, "#facc15", 8);
        }
        break;
      case "heart":
        if (horizDist < 1.3 && Math.abs(p.y + 0.8 - ent.y) < 1.5) {
          ent.alive = false;
          world.health = Math.min(world.maxHealth, world.health + 1);
          world.events.push("powerup");
          spawnParticles3D(world, ent.x, ent.y, ent.z, "#f43f5e", 10);
        }
        break;
      case "key":
        if (horizDist < 1.4 && Math.abs(p.y + 0.8 - ent.y) < 1.6) {
          ent.alive = false;
          if (ent.linkId && !world.keysHeld.includes(ent.linkId)) {
            world.keysHeld.push(ent.linkId);
          }
          world.events.push("unlock");
          spawnParticles3D(world, ent.x, ent.y, ent.z, "#fbbf24", 12);
        }
        break;
      case "switch":
        if (!ent.activated && horizDist < 1.5 && Math.abs(p.y - ent.y) < 1.0) {
          ent.activated = true;
          if (ent.linkId) {
            for (const d of world.entities) {
              if (d.type === "door" && d.linkId === ent.linkId) {
                d.alive = false;
                spawnParticles3D(world, d.x, d.y + 1.4, d.z, "#22d3ee", 14);
              }
            }
          }
          world.events.push("unlock");
        }
        break;
      case "powerup_speed":
      case "powerup_shield":
      case "powerup_glide":
        if (horizDist < 1.35 && Math.abs(p.y + 0.8 - ent.y) < 1.5) {
          ent.alive = false;
          if (ent.type === "powerup_speed") p.speedBoostTimer = 9;
          else if (ent.type === "powerup_shield") p.hasShield = true;
          else p.glideBoostTimer = 12;
          world.events.push("powerup");
          spawnParticles3D(world, ent.x, ent.y, ent.z, "#38bdf8", 12);
        }
        break;
      case "bounce_pad":
        if (horizDist < 1.55 && Math.abs(p.y - ent.y) < 1.0 && p.vy <= 2) {
          p.vy = SR_PHYSICS.bounceVel;
          p.grounded = false;
          p.airJumpsLeft = 1;
          ent.activated = true;
          world.events.push("bounce");
          spawnParticles3D(world, ent.x, ent.y + 0.5, ent.z, "#f59e0b", 10);
        }
        break;
      case "checkpoint":
        if (!ent.activated && horizDist < 1.6 && Math.abs(p.y - ent.y) < 1.4) {
          ent.activated = true;
          p.spawnX = ent.x;
          p.spawnY = ent.y;
          p.spawnZ = ent.z;
          world.events.push("checkpoint");
          spawnParticles3D(world, ent.x, ent.y + 1.2, ent.z, "#38bdf8", 12);
        }
        break;
      case "lava":
        if (Math.abs(p.x - ent.x) < ent.w * 0.5 + 0.3 && Math.abs(p.z - ent.z) < ent.d * 0.5 + 0.3 && Math.abs(p.y - ent.y) < 0.7) {
          hurtSRPlayer(world, 0, 1);
        }
        break;
      case "rotating_blade":
        if (horizDist < (ent.w * 0.5 + 0.35) && Math.abs(p.y - ent.y) < 0.9) {
          const n = Math.max(0.01, horizDist);
          hurtSRPlayer(world, dx / n, dz / n);
        }
        break;
      case "enemy_patrol":
      case "enemy_chaser":
      case "enemy_shooter":
        if (horizDist < 1.3 && Math.abs(p.y - ent.y) < 1.6) {
          if (p.vy < -1 && p.y > ent.y + 0.45) {
            ent.hp -= 1;
            ent.hitFlash = 0.22;
            p.vy = 9.2;
            p.airJumpsLeft = 1;
            world.events.push("hit");
            spawnParticles3D(world, ent.x, ent.y + 0.8, ent.z, "#f472b6", 10);
            if (ent.hp <= 0) {
              ent.alive = false;
              world.gemsCollected += 2;
            }
          } else {
            const n = Math.max(0.01, horizDist);
            hurtSRPlayer(world, dx / n, dz / n);
          }
        }
        break;
      case "boss":
        if (horizDist < 2.25 && Math.abs(p.y - ent.y) < 3.4) {
          if (p.vy < -0.5 && p.y > ent.y + 1.4 && ent.hitFlash <= 0) {
            ent.hp -= 1;
            ent.hitFlash = 0.3;
            p.vy = 11.5;
            p.airJumpsLeft = 1;
            world.hitstop = 0.05;
            world.shakeTrauma = 0.55;
            world.events.push("boss_hit");
            spawnParticles3D(world, ent.x, ent.y + 2.8, ent.z, "#fde047", 16);
            if (ent.hp <= 0) {
              ent.alive = false;
              world.gemsCollected += 12;
              world.bossVictoryDelay = 0.85;
              spawnParticles3D(world, ent.x, ent.y + 1.5, ent.z, "#e879f9", 28);
            }
          } else if (ent.hitFlash <= 0) {
            const n = Math.max(0.01, horizDist);
            hurtSRPlayer(world, dx / n, dz / n);
          }
        }
        break;
      case "portal": {
        const bossAlive = world.entities.some((b) => b.alive && b.type === "boss");
        const needGems = world.level.targetGems ?? 0;
        if (!bossAlive && world.gemsCollected >= needGems && horizDist < 1.8 && Math.abs(p.y - ent.y) < 2.5) {
          world.status = "won";
          world.events.push("win");
        }
        break;
      }
    }
  }

  // Projectiles
  for (let i = world.projectiles.length - 1; i >= 0; i--) {
    const pr = world.projectiles[i];
    pr.ttl -= dt;
    if (pr.ttl <= 0) {
      world.projectiles.splice(i, 1);
      continue;
    }
    pr.x += pr.vx * dt;
    pr.y += pr.vy * dt;
    pr.z += pr.vz * dt;
    if (Math.hypot(p.x - pr.x, p.z - pr.z) < pr.r + p.radius && Math.abs(p.y + 0.85 - pr.y) < 1.1) {
      world.projectiles.splice(i, 1);
      const len = Math.max(0.01, Math.hypot(pr.vx, pr.vz));
      hurtSRPlayer(world, pr.vx / len, pr.vz / len);
    }
  }
}

export function computeCompassBearing(world: SRWorldState): {
  angleDeg: number;
  distanceMeters: number;
  label: string;
} {
  const p = world.player;
  // Prioritize uncollected key or unactivated switch if a door is blocking, otherwise portal (or boss if boss alive)
  const boss = world.entities.find((e) => e.alive && e.type === "boss");
  const key = world.entities.find((e) => e.alive && e.type === "key");
  const sw = world.entities.find((e) => e.alive && e.type === "switch" && !e.activated);
  const portal = world.entities.find((e) => e.alive && e.type === "portal");

  const target = boss ?? key ?? sw ?? portal;
  if (!target) {
    return { angleDeg: 0, distanceMeters: 0, label: "Goal" };
  }
  const dx = target.x - p.x;
  const dz = target.z - p.z;
  const distanceMeters = Math.round(Math.hypot(dx, dz));
  // North = -Z (top of compass = 0 deg)
  const angleDeg = (Math.atan2(dx, -dz) * 180) / Math.PI;
  const label = boss ? "Boss" : key ? "Key" : sw ? "Switch" : "Portal";
  return { angleDeg, distanceMeters, label };
}

export function computeSRStars(world: SRWorldState): number {
  const totalGems = world.entities.filter((e) => e.type === "gem").length;
  let stars = 1;
  if (world.gemsCollected >= Math.max(1, Math.ceil(totalGems * 0.5))) stars += 1;
  if (world.elapsed <= world.level.parTimeSec) stars += 1;
  return Math.min(3, stars);
}
