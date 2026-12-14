import { SparkQuestLevelDef, SparkQuestUpgrades } from "./types";

export interface SQTileGrid {
  cols: number;
  rows: number;
  tileSize: number;
  cells: string[][]; // mutable grid for breakable blocks 'B' -> '.'
}

export interface SQEntity {
  id: string;
  type:
    | "coin"
    | "star"
    | "heart"
    | "key"
    | "door"
    | "switch"
    | "powerup_speed"
    | "powerup_shield"
    | "powerup_magnet"
    | "powerup_jump"
    | "slime"
    | "bat"
    | "chaser"
    | "turret"
    | "boss"
    | "spring"
    | "moving_platform"
    | "falling_rock"
    | "checkpoint"
    | "goal";
  x: number;
  y: number;
  w: number;
  h: number;
  originX: number;
  originY: number;
  vx: number;
  vy: number;
  rangePx: number;
  axis: "x" | "y";
  interval: number;
  timer: number;
  linkId?: string;
  bossKind?: "moss_guardian" | "crystal_slime_king";
  hp: number;
  maxHp: number;
  alive: boolean;
  activated: boolean;
  hitFlash: number;
  bossState?: "patrol" | "telegraph" | "slam" | "recover" | "charge";
  bossPhaseTimer?: number;
}

export interface SQProjectile {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  color: string;
  ttl: number;
}

export interface SQParticle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
}

export interface SQPlayer {
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  facing: number; // 1 | -1
  grounded: boolean;
  wallSlideDir: number; // -1 | 0 | 1
  coyoteTimer: number;
  jumpBufferTimer: number;
  airJumpsLeft: number;
  dashTimer: number;
  dashCooldown: number;
  invulnTimer: number;
  speedBoostTimer: number;
  magnetTimer: number;
  extraJumpTimer: number;
  hasShield: boolean;
  squashX: number;
  squashY: number;
  spawnX: number;
  spawnY: number;
}

export interface SQInput {
  left: boolean;
  right: boolean;
  jumpHeld: boolean;
  jumpJustPressed: boolean;
  dashJustPressed: boolean;
}

export type SQEventKind =
  | "jump"
  | "coin"
  | "star"
  | "hit"
  | "hurt"
  | "spring"
  | "powerup"
  | "unlock"
  | "checkpoint"
  | "boss_hit"
  | "boss_telegraph"
  | "win"
  | "lose";

export interface SQWorldState {
  level: SparkQuestLevelDef;
  grid: SQTileGrid;
  player: SQPlayer;
  entities: SQEntity[];
  projectiles: SQProjectile[];
  particles: SQParticle[];
  particleCursor: number;
  status: "playing" | "won" | "lost";
  health: number;
  maxHealth: number;
  lives: number;
  coinsCollected: number;
  starsCollected: number;
  keysHeld: string[];
  elapsed: number;
  hitstop: number;
  shakeTrauma: number;
  camX: number;
  camY: number;
  bossVictoryDelay: number;
  events: SQEventKind[];
}

export const SQ_PHYSICS = {
  gravity: 1450,
  runSpeed: 275,
  jumpVel: -565,
  doubleJumpVel: -520,
  springVel: -820,
  wallSlideMaxVy: 145,
  dashSpeed: 580,
};

export function createSQWorld(level: SparkQuestLevelDef, upgrades: SparkQuestUpgrades): SQWorldState {
  const ts = level.tileSize;
  const cells = level.tileRows.map((row) => row.split(""));
  const rows = cells.length;
  const cols = cells[0]?.length ?? 40;

  let spawnX = ts * 2 + 6;
  let spawnY = ts * 10;
  const entities: SQEntity[] = [];

  level.objects.forEach((o, idx) => {
    const cx = o.col * ts + ts / 2;
    const cy = o.row * ts + ts / 2;
    if (o.type === "player") {
      spawnX = o.col * ts + 6;
      spawnY = o.row * ts + (ts - 36);
      return;
    }

    const isBoss = o.type === "boss";
    const isMoving = o.type === "moving_platform";
    const isDoor = o.type === "door";
    const w = isBoss ? 68 : isMoving ? 96 : isDoor ? ts : o.type === "spring" ? 32 : o.type === "goal" ? 34 : 28;
    const h = isBoss ? 64 : isMoving ? 18 : isDoor ? ts * 2 : o.type === "spring" ? 16 : o.type === "goal" ? 56 : 28;

    const ex = isMoving ? o.col * ts : cx - w / 2;
    const ey = isDoor
      ? o.row * ts - ts
      : isBoss
        ? (o.row + 1) * ts - h
        : o.type === "spring"
          ? (o.row + 1) * ts - h
          : o.type === "goal"
            ? (o.row + 1) * ts - h
            : cy - h / 2;

    entities.push({
      id: `${level.id}_ent_${idx}`,
      type: o.type,
      x: ex,
      y: ey,
      w,
      h,
      originX: ex,
      originY: ey,
      vx: o.type === "slime" || o.type === "bat" ? 95 : isMoving ? 78 : 0,
      vy: 0,
      rangePx: (o.rangeCols ?? 3) * ts,
      axis: o.axis ?? "x",
      interval: o.interval ?? 2.2,
      timer: 0.4 + (idx % 3) * 0.4,
      linkId: o.linkId,
      bossKind: o.bossKind,
      hp: o.hp ?? (isBoss ? 10 : o.type === "chaser" ? 2 : 1),
      maxHp: o.hp ?? (isBoss ? 10 : o.type === "chaser" ? 2 : 1),
      alive: true,
      activated: false,
      hitFlash: 0,
      bossState: isBoss ? "patrol" : undefined,
      bossPhaseTimer: isBoss ? 2.2 : undefined,
    });
  });

  const maxHealth = upgrades.extraHeart ? 4 : 3;
  const particles: SQParticle[] = Array.from({ length: 140 }, () => ({
    active: false,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    size: 4,
    color: "#facc15",
    life: 0,
    maxLife: 0.4,
  }));

  return {
    level,
    grid: { cols, rows, tileSize: ts, cells },
    player: {
      x: spawnX,
      y: spawnY,
      w: 26,
      h: 34,
      vx: 0,
      vy: 0,
      facing: 1,
      grounded: false,
      wallSlideDir: 0,
      coyoteTimer: 0,
      jumpBufferTimer: 0,
      airJumpsLeft: 1,
      dashTimer: 0,
      dashCooldown: 0,
      invulnTimer: 0,
      speedBoostTimer: 0,
      magnetTimer: 0,
      extraJumpTimer: 0,
      hasShield: false,
      squashX: 1,
      squashY: 1,
      spawnX,
      spawnY,
    },
    entities,
    projectiles: [],
    particles,
    particleCursor: 0,
    status: "playing",
    health: maxHealth,
    maxHealth,
    lives: 3,
    coinsCollected: 0,
    starsCollected: 0,
    keysHeld: [],
    elapsed: 0,
    hitstop: 0,
    shakeTrauma: 0,
    camX: Math.max(0, Math.min(Math.max(0, cols * ts - 960), spawnX - 480)),
    camY: 0,
    bossVictoryDelay: 0,
    events: [],
  };
}

function spawnParticles(world: SQWorldState, x: number, y: number, color: string, count: number, speed = 170) {
  for (let i = 0; i < count; i++) {
    const p = world.particles[world.particleCursor];
    world.particleCursor = (world.particleCursor + 1) % world.particles.length;
    const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
    const spd = speed * (0.45 + Math.random() * 0.75);
    p.active = true;
    p.x = x;
    p.y = y;
    p.vx = Math.cos(angle) * spd;
    p.vy = Math.sin(angle) * spd - 40;
    p.size = 3 + Math.random() * 3.5;
    p.color = color;
    p.life = 0.42;
    p.maxLife = 0.42;
  }
}

function aabb(ax: number, ay: number, aw: number, ah: number, bx: number, by: number, bw: number, bh: number): boolean {
  return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
}

function isSolidTile(ch: string): boolean {
  return ch === "#" || ch === "=" || ch === "B";
}

function getTileAt(grid: SQTileGrid, c: number, r: number): string {
  if (c < 0 || c >= grid.cols || r < 0 || r >= grid.rows) return ".";
  return grid.cells[r][c];
}

function hurtPlayer(world: SQWorldState, knockDir: number) {
  const p = world.player;
  if (p.invulnTimer > 0 || p.dashTimer > 0 || world.status !== "playing") return;

  if (p.hasShield) {
    p.hasShield = false;
    p.invulnTimer = 1.1;
    p.vy = -300;
    p.vx = knockDir * 220;
    world.shakeTrauma = 0.45;
    world.events.push("hit");
    spawnParticles(world, p.x + p.w / 2, p.y + p.h / 2, "#38bdf8", 12, 210);
    return;
  }

  world.health -= 1;
  p.invulnTimer = 1.25;
  p.vy = -320;
  p.vx = knockDir * 220;
  world.hitstop = 0.05;
  world.shakeTrauma = 0.7;
  world.events.push("hurt");
  spawnParticles(world, p.x + p.w / 2, p.y + p.h / 2, "#ef4444", 14, 220);

  if (world.health <= 0) {
    world.lives -= 1;
    if (world.lives <= 0) {
      world.status = "lost";
      world.events.push("lose");
    } else {
      world.health = world.maxHealth;
      p.x = p.spawnX;
      p.y = p.spawnY;
      p.vx = 0;
      p.vy = 0;
      p.invulnTimer = 1.5;
    }
  }
}

export function stepSQWorld(
  world: SQWorldState,
  input: SQInput,
  rawDt: number,
  upgrades: SparkQuestUpgrades,
) {
  world.events.length = 0;
  if (world.status !== "playing") return;

  const dt = Math.min(0.05, Math.max(0.001, rawDt));
  world.shakeTrauma = Math.max(0, world.shakeTrauma - dt * 1.9);

  // Update particles in real time even during hitstop
  for (const pt of world.particles) {
    if (!pt.active) continue;
    pt.life -= dt;
    if (pt.life <= 0) {
      pt.active = false;
      continue;
    }
    pt.vy += 380 * dt;
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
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
  const p = world.player;
  const { grid } = world;
  const ts = grid.tileSize;

  // Timers
  p.invulnTimer = Math.max(0, p.invulnTimer - dt);
  p.speedBoostTimer = Math.max(0, p.speedBoostTimer - dt);
  p.magnetTimer = Math.max(0, p.magnetTimer - dt);
  p.extraJumpTimer = Math.max(0, p.extraJumpTimer - dt);
  p.dashCooldown = Math.max(0, p.dashCooldown - dt);
  p.coyoteTimer = p.grounded ? 0.11 : Math.max(0, p.coyoteTimer - dt);
  p.jumpBufferTimer = input.jumpJustPressed ? 0.12 : Math.max(0, p.jumpBufferTimer - dt);
  p.squashX += (1 - p.squashX) * Math.min(1, dt * 14);
  p.squashY += (1 - p.squashY) * Math.min(1, dt * 14);

  // Moving platforms & entities update first so player can ride platforms
  for (const ent of world.entities) {
    if (!ent.alive) continue;
    ent.hitFlash = Math.max(0, ent.hitFlash - dt);

    if (ent.type === "moving_platform") {
      const prevX = ent.x;
      const prevY = ent.y;
      ent.timer += dt * 1.45;
      const offset = ((Math.sin(ent.timer) + 1) * 0.5) * ent.rangePx;
      if (ent.axis === "y") {
        ent.y = ent.originY - offset;
      } else {
        ent.x = ent.originX + offset;
      }
      const dx = ent.x - prevX;
      const dy = ent.y - prevY;
      // Carry player if standing on top of moving platform
      if (
        p.grounded &&
        p.x + p.w > prevX - 2 &&
        p.x < prevX + ent.w + 2 &&
        Math.abs(p.y + p.h - prevY) < 8
      ) {
        p.x += dx;
        p.y += dy;
      }
    }
  }

  // Dash trigger
  if (upgrades.dashUnlocked && input.dashJustPressed && p.dashCooldown <= 0 && p.dashTimer <= 0) {
    p.dashTimer = upgrades.longDash ? 0.24 : 0.14;
    p.dashCooldown = 0.65;
    p.vy = 0;
    p.vx = p.facing * SQ_PHYSICS.dashSpeed;
    p.squashX = 1.28;
    p.squashY = 0.78;
    world.events.push("jump");
    spawnParticles(world, p.x + p.w / 2, p.y + p.h / 2, "#38bdf8", 8, 160);
  }

  // Horizontal movement
  const moveDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  if (moveDir !== 0) p.facing = moveDir;

  if (p.dashTimer > 0) {
    p.dashTimer -= dt;
    p.vx = p.facing * SQ_PHYSICS.dashSpeed;
    p.vy = 0;
  } else {
    const speedMult = p.speedBoostTimer > 0 ? 1.4 : 1;
    const targetVx = moveDir * SQ_PHYSICS.runSpeed * speedMult;
    const accel = p.grounded ? 18 : 12;
    p.vx += (targetVx - p.vx) * Math.min(1, dt * accel);
    if (Math.abs(p.vx) < 4 && moveDir === 0) p.vx = 0;
    p.vy = Math.min(820, p.vy + SQ_PHYSICS.gravity * dt);
  }

  // Jump (ground/coyote, wall-jump, or double jump)
  if (p.jumpBufferTimer > 0) {
    if (p.coyoteTimer > 0) {
      p.vy = SQ_PHYSICS.jumpVel;
      p.grounded = false;
      p.coyoteTimer = 0;
      p.jumpBufferTimer = 0;
      p.squashX = 0.82;
      p.squashY = 1.22;
      world.events.push("jump");
      spawnParticles(world, p.x + p.w / 2, p.y + p.h, "#cbd5e1", 5, 95);
    } else if (p.wallSlideDir !== 0) {
      p.vy = SQ_PHYSICS.jumpVel * 0.94;
      p.vx = -p.wallSlideDir * SQ_PHYSICS.runSpeed * 1.15;
      p.facing = -p.wallSlideDir;
      p.jumpBufferTimer = 0;
      p.squashX = 0.84;
      p.squashY = 1.18;
      world.events.push("jump");
      spawnParticles(world, p.x + p.w / 2, p.y + p.h / 2, "#e2e8f0", 5, 110);
    } else if (p.airJumpsLeft > 0) {
      p.vy = SQ_PHYSICS.doubleJumpVel;
      p.airJumpsLeft -= 1;
      p.jumpBufferTimer = 0;
      p.squashX = 0.82;
      p.squashY = 1.2;
      world.events.push("jump");
      spawnParticles(world, p.x + p.w / 2, p.y + p.h, "#7dd3fc", 7, 130);
    }
  }

  // Variable jump height release
  if (!input.jumpHeld && p.vy < -180 && p.dashTimer <= 0) {
    p.vy *= 0.65;
  }

  // Resolve Horizontal movement against solid tiles & locked doors
  p.x += p.vx * dt;
  const worldWidth = grid.cols * ts;
  p.x = Math.max(0, Math.min(worldWidth - p.w, p.x));
  p.wallSlideDir = 0;

  const minR = Math.max(0, Math.floor(p.y / ts));
  const maxR = Math.min(grid.rows - 1, Math.floor((p.y + p.h - 1) / ts));
  const minC = Math.max(0, Math.floor(p.x / ts));
  const maxC = Math.min(grid.cols - 1, Math.floor((p.x + p.w - 1) / ts));

  for (let r = minR; r <= maxR; r++) {
    for (let c = minC; c <= maxC; c++) {
      if (isSolidTile(grid.cells[r][c])) {
        const tx = c * ts;
        if (p.vx > 0) {
          p.x = tx - p.w;
          p.vx = 0;
          if (!p.grounded && input.right) p.wallSlideDir = 1;
        } else if (p.vx < 0) {
          p.x = tx + ts;
          p.vx = 0;
          if (!p.grounded && input.left) p.wallSlideDir = -1;
        }
      }
    }
  }

  // Locked doors block horizontally too
  for (const ent of world.entities) {
    if (!ent.alive || ent.type !== "door") continue;
    if (aabb(p.x, p.y, p.w, p.h, ent.x, ent.y, ent.w, ent.h)) {
      if (ent.linkId && world.keysHeld.includes(ent.linkId)) {
        ent.alive = false;
        world.events.push("unlock");
        spawnParticles(world, ent.x + ent.w / 2, ent.y + ent.h / 2, "#facc15", 14, 190);
      } else if (p.vx > 0) {
        p.x = ent.x - p.w;
        p.vx = 0;
      } else if (p.vx < 0) {
        p.x = ent.x + ent.w;
        p.vx = 0;
      }
    }
  }

  // Wall slide friction
  if (p.wallSlideDir !== 0 && p.vy > SQ_PHYSICS.wallSlideMaxVy) {
    p.vy = SQ_PHYSICS.wallSlideMaxVy;
  }

  // Vertical movement & tile collision
  const wasGrounded = p.grounded;
  p.y += p.vy * dt;
  p.grounded = false;

  const vMinR = Math.max(0, Math.floor(p.y / ts));
  const vMaxR = Math.min(grid.rows - 1, Math.floor((p.y + p.h - 1) / ts));
  const vMinC = Math.max(0, Math.floor(p.x / ts));
  const vMaxC = Math.min(grid.cols - 1, Math.floor((p.x + p.w - 1) / ts));

  for (let r = vMinR; r <= vMaxR; r++) {
    for (let c = vMinC; c <= vMaxC; c++) {
      const ch = grid.cells[r][c];
      if (isSolidTile(ch)) {
        const ty = r * ts;
        if (p.vy > 0) {
          p.y = ty - p.h;
          p.vy = 0;
          p.grounded = true;
          p.airJumpsLeft = p.extraJumpTimer > 0 ? 2 : 1;
          if (!wasGrounded) {
            p.squashX = 1.22;
            p.squashY = 0.78;
          }
          // Falling into a breakable crate from above breaks it if falling fast? Wait: hitting from below breaks B!
        } else if (p.vy < 0) {
          p.y = ty + ts;
          p.vy = 0;
          if (ch === "B") {
            grid.cells[r][c] = ".";
            world.events.push("hit");
            spawnParticles(world, c * ts + ts / 2, r * ts + ts / 2, "#d97706", 10, 180);
          }
        }
      } else if (ch === "^") {
        // Spike collision slightly inset for fairness
        if (aabb(p.x + 3, p.y + 4, p.w - 6, p.h - 4, c * ts + 6, r * ts + 14, ts - 12, ts - 14)) {
          hurtPlayer(world, p.x < c * ts ? -1 : 1);
        }
      }
    }
  }

  // Moving platform top landings
  for (const ent of world.entities) {
    if (!ent.alive || ent.type !== "moving_platform") continue;
    if (p.vy >= 0 && aabb(p.x, p.y, p.w, p.h, ent.x, ent.y, ent.w, ent.h)) {
      if (p.y + p.h - p.vy * dt <= ent.y + 12) {
        p.y = ent.y - p.h;
        p.vy = 0;
        p.grounded = true;
        p.airJumpsLeft = p.extraJumpTimer > 0 ? 2 : 1;
      }
    }
  }

  // Bottom pit respawn / lose life
  if (p.y > grid.rows * ts + 50) {
    p.invulnTimer = 0;
    p.hasShield = false;
    world.health = 1;
    hurtPlayer(world, -p.facing);
  }

  // Update & collide with interactive entities, enemies, hazards, collectibles
  for (const ent of world.entities) {
    if (!ent.alive) continue;

    // Coin/star magnet pull
    if (p.magnetTimer > 0 && (ent.type === "coin" || ent.type === "star")) {
      const dx = p.x + p.w / 2 - (ent.x + ent.w / 2);
      const dy = p.y + p.h / 2 - (ent.y + ent.h / 2);
      const dist = Math.hypot(dx, dy);
      if (dist > 4 && dist < 210) {
        ent.x += (dx / dist) * 260 * dt;
        ent.y += (dy / dist) * 260 * dt;
      }
    }

    // Enemy / hazard behaviors
    if (ent.type === "slime") {
      ent.x += ent.vx * dt;
      if (ent.x > ent.originX + ent.rangePx) {
        ent.x = ent.originX + ent.rangePx;
        ent.vx = -Math.abs(ent.vx);
      } else if (ent.x < ent.originX - ent.rangePx) {
        ent.x = ent.originX - ent.rangePx;
        ent.vx = Math.abs(ent.vx);
      }
    } else if (ent.type === "bat") {
      ent.timer += dt * 3;
      ent.x += ent.vx * dt;
      ent.y = ent.originY + Math.sin(ent.timer) * 22;
      if (ent.x > ent.originX + ent.rangePx) ent.vx = -Math.abs(ent.vx);
      else if (ent.x < ent.originX - ent.rangePx) ent.vx = Math.abs(ent.vx);
    } else if (ent.type === "chaser") {
      const dx = p.x - ent.x;
      if (Math.abs(dx) < 280) {
        ent.vx = (dx >= 0 ? 1 : -1) * 125;
        ent.x += ent.vx * dt;
        ent.x = Math.max(ent.originX - ent.rangePx, Math.min(ent.originX + ent.rangePx, ent.x));
      }
    } else if (ent.type === "turret") {
      ent.timer -= dt;
      if (ent.timer <= 0) {
        ent.timer = ent.interval;
        const dir = p.x + p.w / 2 < ent.x + ent.w / 2 ? -1 : 1;
        if (Math.abs(p.x - ent.x) < 460) {
          world.projectiles.push({
            x: ent.x + ent.w / 2,
            y: ent.y + ent.h * 0.45,
            vx: dir * 235,
            vy: 0,
            r: 7,
            color: "#c084fc",
            ttl: 2.6,
          });
        }
      }
    } else if (ent.type === "falling_rock") {
      if (!ent.activated) {
        if (Math.abs(p.x + p.w / 2 - (ent.x + ent.w / 2)) < 95 && p.y > ent.y) {
          ent.activated = true;
          ent.vy = 40;
          ent.timer = ent.interval;
        }
      } else {
        ent.vy = Math.min(580, ent.vy + 980 * dt);
        ent.y += ent.vy * dt;
        if (ent.y > grid.rows * ts) {
          ent.timer -= dt;
          if (ent.timer <= 0) {
            ent.activated = false;
            ent.y = ent.originY;
            ent.vy = 0;
          }
        }
      }
    } else if (ent.type === "boss") {
      const arenaHalf = Math.max(360, ent.rangePx);
      const minArenaX = Math.max(80, ent.originX - arenaHalf);
      const maxArenaX = Math.min(worldWidth - ent.w - 80, ent.originX + arenaHalf);
      const playerNear = p.x >= minArenaX - 240 && Math.abs(p.x - ent.x) < 760;
      if (!playerNear && ent.bossState === "patrol") {
        continue;
      }
      ent.bossPhaseTimer = (ent.bossPhaseTimer ?? 2.0) - dt;
      const enraged = ent.hp <= Math.ceil(ent.maxHp * 0.5);
      const speedMult = enraged ? 1.45 : 1;
      if (ent.bossState === "patrol") {
        const dir = p.x < ent.x ? -1 : 1;
        ent.vx = dir * (ent.bossKind === "crystal_slime_king" ? 120 : 95) * speedMult;
        ent.x += ent.vx * dt;
        ent.x = Math.max(minArenaX, Math.min(maxArenaX, ent.x));
        if (ent.bossPhaseTimer <= 0) {
          ent.bossState = "telegraph";
          ent.bossPhaseTimer = 0.55;
          world.events.push("boss_telegraph");
        }
      } else if (ent.bossState === "telegraph") {
        // Shakes in place before leaping or firing crystal orbs
        if (ent.bossPhaseTimer <= 0) {
          ent.bossState = "slam";
          ent.vy = -560;
          ent.vx = (p.x < ent.x ? -1 : 1) * 195 * speedMult;
          ent.bossPhaseTimer = 1.6;
        }
      } else if (ent.bossState === "slam") {
        ent.vy = Math.min(720, ent.vy + 1350 * dt);
        ent.x += ent.vx * dt;
        ent.y += ent.vy * dt;
        ent.x = Math.max(minArenaX, Math.min(maxArenaX, ent.x));
        if (ent.y >= ent.originY) {
          ent.y = ent.originY;
          ent.vy = 0;
          ent.vx = 0;
          ent.bossState = "recover";
          ent.bossPhaseTimer = enraged ? 0.9 : 1.25;
          world.shakeTrauma = 0.45;
          spawnParticles(world, ent.x + ent.w / 2, ent.y + ent.h, "#a855f7", 12, 200);
          // Fire radial crystal bolts on slam landing
          const shotCount = ent.bossKind === "crystal_slime_king" ? (enraged ? 4 : 2) : 2;
          for (let s = 0; s < shotCount; s++) {
            const sign = s % 2 === 0 ? -1 : 1;
            const speedX = sign * (185 + Math.floor(s / 2) * 85);
            world.projectiles.push({
              x: ent.x + ent.w / 2,
              y: ent.y + ent.h * 0.65,
              vx: speedX,
              vy: s >= 2 ? -180 : -60,
              r: 8,
              color: ent.bossKind === "crystal_slime_king" ? "#e879f9" : "#4ade80",
              ttl: 2.5,
            });
          }
        }
      } else if (ent.bossState === "recover") {
        if (ent.bossPhaseTimer <= 0) {
          ent.bossState = "patrol";
          ent.bossPhaseTimer = enraged ? 1.5 : 2.1;
        }
      }
    }

    // Player-Entity intersection
    if (!aabb(p.x, p.y, p.w, p.h, ent.x, ent.y, ent.w, ent.h)) continue;

    switch (ent.type) {
      case "coin":
        ent.alive = false;
        world.coinsCollected += 1;
        world.events.push("coin");
        spawnParticles(world, ent.x + ent.w / 2, ent.y + ent.h / 2, "#facc15", 7, 150);
        break;
      case "star":
        ent.alive = false;
        world.starsCollected += 1;
        world.coinsCollected += 3;
        world.events.push("star");
        spawnParticles(world, ent.x + ent.w / 2, ent.y + ent.h / 2, "#fde047", 14, 210);
        break;
      case "heart":
        ent.alive = false;
        world.health = Math.min(world.maxHealth, world.health + 1);
        world.events.push("powerup");
        spawnParticles(world, ent.x + ent.w / 2, ent.y + ent.h / 2, "#f43f5e", 10, 170);
        break;
      case "key":
        ent.alive = false;
        if (ent.linkId && !world.keysHeld.includes(ent.linkId)) {
          world.keysHeld.push(ent.linkId);
        }
        world.events.push("unlock");
        spawnParticles(world, ent.x + ent.w / 2, ent.y + ent.h / 2, "#fbbf24", 12, 180);
        break;
      case "switch":
        if (!ent.activated) {
          ent.activated = true;
          if (ent.linkId) {
            for (const door of world.entities) {
              if (door.type === "door" && door.linkId === ent.linkId) {
                door.alive = false;
                spawnParticles(world, door.x + door.w / 2, door.y + door.h / 2, "#22d3ee", 14, 190);
              }
            }
          }
          world.events.push("unlock");
        }
        break;
      case "powerup_speed":
        ent.alive = false;
        p.speedBoostTimer = 8;
        world.events.push("powerup");
        spawnParticles(world, ent.x + ent.w / 2, ent.y + ent.h / 2, "#fb923c", 12, 190);
        break;
      case "powerup_shield":
        ent.alive = false;
        p.hasShield = true;
        world.events.push("powerup");
        spawnParticles(world, ent.x + ent.w / 2, ent.y + ent.h / 2, "#38bdf8", 12, 190);
        break;
      case "powerup_magnet":
        ent.alive = false;
        p.magnetTimer = 10;
        world.events.push("powerup");
        spawnParticles(world, ent.x + ent.w / 2, ent.y + ent.h / 2, "#facc15", 12, 190);
        break;
      case "powerup_jump":
        ent.alive = false;
        p.extraJumpTimer = 10;
        p.airJumpsLeft = 2;
        world.events.push("powerup");
        spawnParticles(world, ent.x + ent.w / 2, ent.y + ent.h / 2, "#a855f7", 12, 190);
        break;
      case "spring":
        p.vy = SQ_PHYSICS.springVel;
        p.grounded = false;
        p.airJumpsLeft = p.extraJumpTimer > 0 ? 2 : 1;
        p.squashX = 0.78;
        p.squashY = 1.28;
        ent.activated = true;
        world.events.push("spring");
        spawnParticles(world, ent.x + ent.w / 2, ent.y, "#f59e0b", 8, 160);
        break;
      case "checkpoint":
        if (!ent.activated) {
          ent.activated = true;
          p.spawnX = ent.x;
          p.spawnY = ent.y - p.h + ent.h;
          world.events.push("checkpoint");
          spawnParticles(world, ent.x + ent.w / 2, ent.y, "#38bdf8", 12, 180);
        }
        break;
      case "slime":
      case "bat":
      case "chaser": {
        const isStomp = p.vy > 0 && p.y + p.h - p.vy * dt <= ent.y + ent.h * 0.55;
        if (isStomp) {
          ent.hp -= 1;
          ent.hitFlash = 0.2;
          p.vy = -440;
          p.airJumpsLeft = p.extraJumpTimer > 0 ? 2 : 1;
          world.hitstop = 0.04;
          world.events.push("hit");
          spawnParticles(world, ent.x + ent.w / 2, ent.y + ent.h / 2, "#f472b6", 12, 180);
          if (ent.hp <= 0) {
            ent.alive = false;
            world.coinsCollected += 2;
          }
        } else {
          hurtPlayer(world, p.x < ent.x ? -1 : 1);
        }
        break;
      }
      case "boss": {
        const isStomp = p.vy > 0 && p.y + p.h - p.vy * dt <= ent.y + ent.h * 0.55;
        if (isStomp && ent.hitFlash <= 0) {
          ent.hp -= 1;
          ent.hitFlash = 0.25;
          p.vy = -520;
          p.airJumpsLeft = p.extraJumpTimer > 0 ? 2 : 1;
          world.hitstop = 0.055;
          world.shakeTrauma = 0.55;
          world.events.push("boss_hit");
          spawnParticles(world, ent.x + ent.w / 2, ent.y + 10, "#fde047", 18, 240);
          if (ent.hp <= 0) {
            ent.alive = false;
            world.coinsCollected += 15;
            world.bossVictoryDelay = 0.75;
            spawnParticles(world, ent.x + ent.w / 2, ent.y + ent.h / 2, "#e879f9", 30, 290);
          }
        } else if (ent.hitFlash <= 0) {
          hurtPlayer(world, p.x < ent.x ? -1 : 1);
        }
        break;
      }
      case "turret": {
        const isStomp = p.vy > 0 && p.y + p.h - p.vy * dt <= ent.y + ent.h * 0.5;
        if (isStomp) {
          ent.alive = false;
          p.vy = -420;
          world.coinsCollected += 2;
          world.events.push("hit");
          spawnParticles(world, ent.x + ent.w / 2, ent.y + ent.h / 2, "#a855f7", 12, 180);
        }
        break;
      }
      case "falling_rock":
        hurtPlayer(world, p.x < ent.x ? -1 : 1);
        break;
      case "goal": {
        const activeBoss = world.entities.some((b) => b.alive && b.type === "boss");
        if (!activeBoss) {
          world.status = "won";
          world.events.push("win");
        }
        break;
      }
    }
  }

  // Update & collide projectiles
  for (let i = world.projectiles.length - 1; i >= 0; i--) {
    const pr = world.projectiles[i];
    pr.ttl -= dt;
    if (pr.ttl <= 0) {
      world.projectiles.splice(i, 1);
      continue;
    }
    pr.x += pr.vx * dt;
    pr.y += pr.vy * dt;
    const c = Math.floor(pr.x / ts);
    const r = Math.floor(pr.y / ts);
    if (isSolidTile(getTileAt(grid, c, r))) {
      world.projectiles.splice(i, 1);
      continue;
    }
    if (aabb(p.x, p.y, p.w, p.h, pr.x - pr.r, pr.y - pr.r, pr.r * 2, pr.r * 2)) {
      world.projectiles.splice(i, 1);
      hurtPlayer(world, pr.vx >= 0 ? 1 : -1);
    }
  }

  // Smooth camera follow centered on player, clamped to [0, worldWidth - 960]
  const targetCamX = Math.max(0, Math.min(Math.max(0, worldWidth - 960), p.x + p.w / 2 - 480));
  world.camX += (targetCamX - world.camX) * Math.min(1, dt * 8);
}

export function computeSQStars(world: SQWorldState): number {
  let stars = 1; // Completing stage guarantees >= 1 star
  if (world.starsCollected >= 2) stars += 1;
  if (world.starsCollected >= 3 || world.elapsed <= world.level.parTimeSec) stars += 1;
  return Math.min(3, stars);
}
