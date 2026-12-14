import {
  NeonDepthsDifficulty,
  NeonDepthsEnemyKind,
  NeonDepthsKeyColor,
  NeonDepthsMapDef,
  NeonDepthsWeaponId,
} from "./types";

export interface NDWeaponSpec {
  id: NeonDepthsWeaponId;
  slot: number;
  label: string;
  cooldown: number;
  damage: number;
  pellets: number;
  spreadRad: number;
  ammoCost: number;
  range: number;
  color: string;
}

export const NEON_DEPTHS_WEAPONS: Record<NeonDepthsWeaponId, NDWeaponSpec> = {
  pistol: {
    id: "pistol",
    slot: 1,
    label: "Pulse Pistol",
    cooldown: 0.28,
    damage: 20,
    pellets: 1,
    spreadRad: 0.01,
    ammoCost: 0,
    range: 48,
    color: "#fde047",
  },
  shotgun: {
    id: "shotgun",
    slot: 2,
    label: "Breach Shotgun",
    cooldown: 0.62,
    damage: 14,
    pellets: 6,
    spreadRad: 0.14,
    ammoCost: 1,
    range: 24,
    color: "#fb923c",
  },
  machine_gun: {
    id: "machine_gun",
    slot: 3,
    label: "Rotary MG",
    cooldown: 0.1,
    damage: 15,
    pellets: 1,
    spreadRad: 0.04,
    ammoCost: 1,
    range: 46,
    color: "#f97316",
  },
  plasma_rifle: {
    id: "plasma_rifle",
    slot: 4,
    label: "Plasma Rifle",
    cooldown: 0.16,
    damage: 28,
    pellets: 1,
    spreadRad: 0.015,
    ammoCost: 1,
    range: 54,
    color: "#22d3ee",
  },
  rocket_launcher: {
    id: "rocket_launcher",
    slot: 5,
    label: "Micro-Rocket",
    cooldown: 0.78,
    damage: 95,
    pellets: 1,
    spreadRad: 0,
    ammoCost: 2,
    range: 50,
    color: "#ef4444",
  },
  nova_cannon: {
    id: "nova_cannon",
    slot: 6,
    label: "Nova Overdrive",
    cooldown: 0.9,
    damage: 150,
    pellets: 3,
    spreadRad: 0.1,
    ammoCost: 4,
    range: 60,
    color: "#c084fc",
  },
};

export interface NDInput {
  forward: number; // -1..1
  strafe: number; // -1..1
  turn: number; // rad/s delta or lookDeltaYaw
  lookDeltaYaw: number;
  lookDeltaPitch: number;
  sprint: boolean;
  crouch: boolean;
  jumpJustPressed: boolean;
  shootHeld: boolean;
  reloadJustPressed: boolean;
  weaponSelect: NeonDepthsWeaponId | null;
}

export function createEmptyNDInput(): NDInput {
  return {
    forward: 0,
    strafe: 0,
    turn: 0,
    lookDeltaYaw: 0,
    lookDeltaPitch: 0,
    sprint: false,
    crouch: false,
    jumpJustPressed: false,
    shootHeld: false,
    reloadJustPressed: false,
    weaponSelect: null,
  };
}

export interface NDEnemyRuntime {
  id: string;
  kind: NeonDepthsEnemyKind;
  x: number;
  y: number;
  z: number;
  hp: number;
  maxHp: number;
  speed: number;
  radius: number;
  shootTimer: number;
  strafeDir: 1 | -1;
  alive: boolean;
  isBoss: boolean;
  phase: 1 | 2 | 3;
}

export interface NDEntityRuntime {
  id: string;
  kind: string;
  col: number;
  row: number;
  x: number;
  z: number;
  alive: boolean;
  activated: boolean;
  linkId?: string;
}

export interface NDDoorRuntime {
  id: string;
  col: number;
  row: number;
  color: NeonDepthsKeyColor;
  opened: boolean;
}

export interface NDProjectileRuntime {
  active: boolean;
  fromPlayer: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  damage: number;
  life: number;
  color: string;
  splashRadius: number;
}

export interface NDWorldState {
  map: NeonDepthsMapDef;
  difficulty: NeonDepthsDifficulty;
  player: {
    x: number;
    y: number;
    z: number;
    vy: number;
    yaw: number;
    pitch: number;
    grounded: boolean;
    crouching: boolean;
    hp: number;
    maxHp: number;
    armor: number;
    ammo: number;
    weapon: NeonDepthsWeaponId;
    shootCooldown: number;
    reloadTimer: number;
    recoil: number;
    muzzleTimer: number;
    hurtFlash: number;
    speedTimer: number;
    damageTimer: number;
    invulnTimer: number;
    keys: NeonDepthsKeyColor[];
    teleportCooldown: number;
  };
  doors: NDDoorRuntime[];
  enemies: NDEnemyRuntime[];
  entities: NDEntityRuntime[];
  projectiles: NDProjectileRuntime[];
  projCursor: number;
  teleporters: Array<{ col: number; row: number; x: number; z: number }>;
  exitCell: { col: number; row: number; x: number; z: number };
  elapsed: number;
  kills: number;
  totalEnemies: number;
  secretsFound: number;
  totalSecrets: number;
  status: "playing" | "won" | "lost";
  events: string[];
  bannerText: string | null;
  bannerTimer: number;
}

const ND_PROJ_POOL = 180;

export function createNDWorld(
  map: NeonDepthsMapDef,
  difficulty: NeonDepthsDifficulty = "normal",
): NDWorldState {
  const cs = map.cellSize;
  let spawnX = cs * 1.5;
  let spawnZ = cs * 1.5;
  let exitCell = { col: 13, row: 9, x: 13.5 * cs, z: 9.5 * cs };
  const doors: NDDoorRuntime[] = [];
  const teleporters: Array<{ col: number; row: number; x: number; z: number }> = [];

  for (let r = 0; r < map.grid.length; r++) {
    const rowStr = map.grid[r];
    for (let c = 0; c < rowStr.length; c++) {
      const ch = rowStr[c];
      const wx = (c + 0.5) * cs;
      const wz = (r + 0.5) * cs;
      if (ch === "S") {
        spawnX = wx;
        spawnZ = wz;
      } else if (ch === "E") {
        exitCell = { col: c, row: r, x: wx, z: wz };
      } else if (ch === "R") {
        doors.push({ id: `door_${c}_${r}`, col: c, row: r, color: "red", opened: false });
      } else if (ch === "B") {
        doors.push({ id: `door_${c}_${r}`, col: c, row: r, color: "blue", opened: false });
      } else if (ch === "G") {
        doors.push({ id: `door_${c}_${r}`, col: c, row: r, color: "gold", opened: false });
      } else if (ch === "P") {
        teleporters.push({ col: c, row: r, x: wx, z: wz });
      }
    }
  }

  const diffMult = difficulty === "easy" ? 0.72 : difficulty === "hard" ? 1.35 : 1;
  const enemies: NDEnemyRuntime[] = [];
  const entities: NDEntityRuntime[] = [];

  for (const sp of map.entities) {
    const wx = (sp.col + 0.5) * cs;
    const wz = (sp.row + 0.5) * cs;
    if (sp.kind === "enemy" && sp.enemyKind) {
      const isBoss = sp.enemyKind.startsWith("boss_");
      const baseHp = isBoss
        ? 620 + map.episodeIndex * 140
        : sp.enemyKind === "heavy_borg" || sp.enemyKind === "shield_mech"
          ? 120
          : sp.enemyKind === "cyber_hound"
            ? 45
            : 65;
      enemies.push({
        id: sp.id,
        kind: sp.enemyKind,
        x: wx,
        y: 1.1,
        z: wz,
        hp: Math.round(baseHp * diffMult),
        maxHp: Math.round(baseHp * diffMult),
        speed: isBoss ? 2.6 : sp.enemyKind === "turret" ? 0 : 2.3,
        radius: isBoss ? 1.3 : 0.65,
        shootTimer: 0.8,
        strafeDir: enemies.length % 2 === 0 ? 1 : -1,
        alive: true,
        isBoss,
        phase: 1,
      });
    } else {
      entities.push({
        id: sp.id,
        kind: sp.kind,
        col: sp.col,
        row: sp.row,
        x: wx,
        z: wz,
        alive: true,
        activated: false,
        linkId: sp.linkId,
      });
    }
  }

  const totalSecrets = entities.filter((e) => e.kind === "secret_cache").length;

  return {
    map,
    difficulty,
    player: {
      x: spawnX,
      y: 1.65,
      z: spawnZ,
      vy: 0,
      yaw: 0,
      pitch: 0,
      grounded: true,
      crouching: false,
      hp: 100,
      maxHp: 100,
      armor: difficulty === "easy" ? 50 : 25,
      ammo: 80,
      weapon: "pistol",
      shootCooldown: 0,
      reloadTimer: 0,
      recoil: 0,
      muzzleTimer: 0,
      hurtFlash: 0,
      speedTimer: 0,
      damageTimer: 0,
      invulnTimer: 0,
      keys: [],
      teleportCooldown: 0,
    },
    doors,
    enemies,
    entities,
    projectiles: Array.from({ length: ND_PROJ_POOL }, () => ({
      active: false,
      fromPlayer: true,
      x: 0,
      y: 0,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      damage: 15,
      life: 0,
      color: "#fde047",
      splashRadius: 0,
    })),
    projCursor: 0,
    teleporters,
    exitCell,
    elapsed: 0,
    kills: 0,
    totalEnemies: enemies.length,
    secretsFound: 0,
    totalSecrets,
    status: "playing",
    events: [],
    bannerText: map.hint ?? null,
    bannerTimer: map.hint ? 5 : 0,
  };
}

function getTileAtWorld(world: NDWorldState, wx: number, wz: number): { ch: string; col: number; row: number } {
  const cs = world.map.cellSize;
  const col = Math.floor(wx / cs);
  const row = Math.floor(wz / cs);
  const ch = world.map.grid[row]?.[col] ?? "#";
  return { ch, col, row };
}

function isBlockedForPoint(world: NDWorldState, wx: number, wz: number, radius = 0.52): boolean {
  const offsets = [
    [-radius, -radius],
    [radius, -radius],
    [-radius, radius],
    [radius, radius],
  ];
  for (const [ox, oz] of offsets) {
    const { ch, col, row } = getTileAtWorld(world, wx + ox, wz + oz);
    if (ch === "#") return true;
    if (ch === "R" || ch === "B" || ch === "G") {
      const door = world.doors.find((d) => d.col === col && d.row === row);
      if (door && !door.opened) {
        if (world.player.keys.includes(door.color)) {
          door.opened = true;
          world.events.push("door_open");
          world.bannerText = `${door.color.toUpperCase()} Security Door Unlocked!`;
          world.bannerTimer = 2.0;
        } else {
          return true;
        }
      }
    }
  }
  return false;
}

function spawnNDProjectile(world: NDWorldState, spec: Omit<NDProjectileRuntime, "active">): void {
  const p = world.projectiles[world.projCursor];
  Object.assign(p, spec, { active: true });
  world.projCursor = (world.projCursor + 1) % world.projectiles.length;
}

function damageNDEnemy(world: NDWorldState, en: NDEnemyRuntime, dmg: number): void {
  if (!en.alive) return;
  en.hp -= dmg;
  if (en.isBoss && en.hp > 0) {
    const ratio = en.hp / en.maxHp;
    const nextPhase: 1 | 2 | 3 = ratio <= 0.34 ? 3 : ratio <= 0.68 ? 2 : 1;
    if (nextPhase !== en.phase) {
      en.phase = nextPhase;
      world.events.push("boss_roar");
      world.bannerText = `BOSS PHASE ${nextPhase}!`;
      world.bannerTimer = 2.2;
    }
  }
  if (en.hp <= 0) {
    en.alive = false;
    world.kills += 1;
    world.events.push("explosion");
  }
}

function hurtNDPlayer(world: NDWorldState, dmg: number): void {
  const p = world.player;
  if (p.invulnTimer > 0) return;
  const scaled = world.difficulty === "easy" ? Math.ceil(dmg * 0.65) : dmg;
  p.hurtFlash = 0.25;
  world.events.push("hit");
  if (p.armor > 0) {
    const abs = Math.min(p.armor, Math.ceil(scaled * 0.6));
    p.armor -= abs;
    p.hp -= scaled - abs;
  } else {
    p.hp -= scaled;
  }
  if (p.hp <= 0) {
    p.hp = 0;
    world.status = "lost";
    world.events.push("lose");
  }
}

export function stepNDWorld(world: NDWorldState, input: NDInput, rawDt: number): void {
  if (world.status !== "playing") return;
  const dt = Math.min(rawDt, 0.05);
  world.elapsed += dt;
  if (world.bannerTimer > 0) {
    world.bannerTimer = Math.max(0, world.bannerTimer - dt);
    if (world.bannerTimer === 0) world.bannerText = null;
  }

  const p = world.player;
  p.shootCooldown = Math.max(0, p.shootCooldown - dt);
  p.reloadTimer = Math.max(0, p.reloadTimer - dt);
  p.recoil = Math.max(0, p.recoil - dt * 5);
  p.muzzleTimer = Math.max(0, p.muzzleTimer - dt);
  p.hurtFlash = Math.max(0, p.hurtFlash - dt);
  p.speedTimer = Math.max(0, p.speedTimer - dt);
  p.damageTimer = Math.max(0, p.damageTimer - dt);
  p.invulnTimer = Math.max(0, p.invulnTimer - dt);
  p.teleportCooldown = Math.max(0, p.teleportCooldown - dt);

  if (input.weaponSelect) {
    p.weapon = input.weaponSelect;
  }
  if (input.reloadJustPressed && p.reloadTimer <= 0) {
    p.reloadTimer = 0.65;
    world.events.push("reload");
  }

  // Camera look & keyboard yaw
  p.yaw -= input.lookDeltaYaw + input.turn * dt * 2.2;
  p.pitch = Math.max(-0.55, Math.min(0.55, p.pitch - input.lookDeltaPitch));

  // Movement in yaw frame (-Z forward, +X right)
  p.crouching = input.crouch;
  const baseSpd = (input.crouch ? 3.8 : input.sprint ? 9.8 : 6.6) * (p.speedTimer > 0 ? 1.45 : 1);
  const sinY = Math.sin(p.yaw);
  const cosY = Math.cos(p.yaw);
  const fwdX = -sinY;
  const fwdZ = -cosY;
  const rightX = cosY;
  const rightZ = -sinY;

  let mvX = fwdX * input.forward + rightX * input.strafe;
  let mvZ = fwdZ * input.forward + rightZ * input.strafe;
  const mvLen = Math.hypot(mvX, mvZ);
  if (mvLen > 1) {
    mvX /= mvLen;
    mvZ /= mvLen;
  }

  const nextX = p.x + mvX * baseSpd * dt;
  if (!isBlockedForPoint(world, nextX, p.z)) p.x = nextX;
  const nextZ = p.z + mvZ * baseSpd * dt;
  if (!isBlockedForPoint(world, p.x, nextZ)) p.z = nextZ;

  // Jump & gravity
  const eyeTarget = p.crouching ? 1.08 : 1.65;
  if (input.jumpJustPressed && p.grounded) {
    p.vy = 6.8;
    p.grounded = false;
    world.events.push("jump");
  }
  if (!p.grounded || p.y > eyeTarget) {
    p.vy -= 20 * dt;
    p.y += p.vy * dt;
    if (p.y <= eyeTarget) {
      p.y = eyeTarget;
      p.vy = 0;
      p.grounded = true;
    }
  } else {
    p.y = eyeTarget;
  }

  // Hazard tiles & teleporters
  const tile = getTileAtWorld(world, p.x, p.z);
  if (tile.ch === "T") {
    if (Math.floor(world.elapsed * 2) !== Math.floor((world.elapsed - dt) * 2)) {
      hurtNDPlayer(world, 6);
    }
  } else if (tile.ch === "Z" || tile.ch === "C") {
    if (Math.sin(world.elapsed * 3.2) > 0.72) {
      hurtNDPlayer(world, 10);
    }
  } else if (tile.ch === "P" && world.teleporters.length >= 2 && p.teleportCooldown <= 0) {
    const other = world.teleporters.find((tp) => tp.col !== tile.col || tp.row !== tile.row);
    if (other) {
      p.x = other.x;
      p.z = other.z;
      p.teleportCooldown = 2.0;
      world.events.push("powerup");
      world.bannerText = "Teleporter Linked!";
      world.bannerTimer = 1.6;
    }
  }

  // Shooting
  if (input.shootHeld && p.shootCooldown <= 0 && p.reloadTimer <= 0) {
    const wep = NEON_DEPTHS_WEAPONS[p.weapon];
    if (wep.ammoCost === 0 || p.ammo >= wep.ammoCost) {
      p.ammo = Math.max(0, p.ammo - wep.ammoCost);
      p.shootCooldown = wep.cooldown;
      p.recoil = 1;
      p.muzzleTimer = 0.08;
      const snd =
        p.weapon === "shotgun"
          ? "shotgun"
          : p.weapon === "machine_gun"
            ? "rifle"
            : p.weapon === "plasma_rifle" || p.weapon === "nova_cannon"
              ? "laser"
              : p.weapon === "rocket_launcher"
                ? "rocket"
                : "pistol";
      world.events.push(snd);

      const dmgMult = p.damageTimer > 0 ? 2 : 1;
      for (let k = 0; k < wep.pellets; k++) {
        const yawOff =
          wep.pellets === 1 ? 0 : ((k / Math.max(1, wep.pellets - 1)) - 0.5) * wep.spreadRad;
        const shotYaw = p.yaw + yawOff;
        const sx = -Math.sin(shotYaw);
        const sz = -Math.cos(shotYaw);
        const spd = 42;
        spawnNDProjectile(world, {
          fromPlayer: true,
          x: p.x + sx * 0.6,
          y: p.y - 0.15,
          z: p.z + sz * 0.6,
          vx: sx * spd,
          vy: Math.sin(p.pitch) * spd * 0.5,
          vz: sz * spd,
          damage: wep.damage * dmgMult,
          life: wep.range / spd,
          color: wep.color,
          splashRadius: p.weapon === "rocket_launcher" || p.weapon === "nova_cannon" ? 4.2 : 0,
        });
      }
      if (wep.ammoCost > 0 && p.ammo <= 0) {
        p.weapon = "pistol";
      }
    }
  }

  // Pickups, switches, secrets
  for (const ent of world.entities) {
    if (!ent.alive) continue;
    const dist = Math.hypot(ent.x - p.x, ent.z - p.z);
    if (dist > 1.5) continue;

    if (ent.kind === "key_red" || ent.kind === "key_blue" || ent.kind === "key_gold") {
      ent.alive = false;
      const color: NeonDepthsKeyColor =
        ent.kind === "key_red" ? "red" : ent.kind === "key_blue" ? "blue" : "gold";
      if (!p.keys.includes(color)) p.keys.push(color);
      world.events.push("keycard");
      world.bannerText = `Acquired ${color.toUpperCase()} Keycard!`;
      world.bannerTimer = 2.0;
    } else if (ent.kind === "medkit") {
      ent.alive = false;
      p.hp = Math.min(p.maxHp, p.hp + 35);
      world.events.push("pickup");
    } else if (ent.kind === "armor") {
      ent.alive = false;
      p.armor = Math.min(100, p.armor + 40);
      world.events.push("pickup");
    } else if (ent.kind === "ammo") {
      ent.alive = false;
      p.ammo += 45;
      world.events.push("pickup");
    } else if (ent.kind === "power_speed") {
      ent.alive = false;
      p.speedTimer = 10;
      world.events.push("powerup");
    } else if (ent.kind === "power_damage") {
      ent.alive = false;
      p.damageTimer = 10;
      world.events.push("powerup");
    } else if (ent.kind === "power_invuln") {
      ent.alive = false;
      p.invulnTimer = 8;
      world.events.push("powerup");
    } else if (ent.kind === "secret_cache") {
      ent.alive = false;
      world.secretsFound += 1;
      p.armor = Math.min(100, p.armor + 50);
      p.ammo += 50;
      world.events.push("powerup");
      world.bannerText = "Secret Bunker Cache Discovered!";
      world.bannerTimer = 2.2;
    } else if (ent.kind === "switch" && !ent.activated) {
      ent.activated = true;
      world.events.push("door_open");
      if (world.doors[0]) world.doors[0].opened = true;
      world.bannerText = "Security Switch Engaged!";
      world.bannerTimer = 1.8;
    }
  }

  // Enemies AI (chase / strafe / ranged shot)
  for (const en of world.enemies) {
    if (!en.alive) continue;
    const dx = p.x - en.x;
    const dz = p.z - en.z;
    const dist = Math.hypot(dx, dz) || 1;
    if (dist < 28) {
      if (en.speed > 0 && dist > (en.isBoss ? 5.5 : 3.2)) {
        const stepX = (dx / dist) * en.speed * dt;
        const stepZ = (dz / dist) * en.speed * dt;
        if (!isBlockedForPoint(world, en.x + stepX, en.z, en.radius)) en.x += stepX;
        if (!isBlockedForPoint(world, en.x, en.z + stepZ, en.radius)) en.z += stepZ;
      } else if (en.speed > 0) {
        // Strafe
        const perpX = (-dz / dist) * en.strafeDir * en.speed * 0.65 * dt;
        const perpZ = (dx / dist) * en.strafeDir * en.speed * 0.65 * dt;
        if (!isBlockedForPoint(world, en.x + perpX, en.z + perpZ, en.radius)) {
          en.x += perpX;
          en.z += perpZ;
        } else {
          en.strafeDir = en.strafeDir === 1 ? -1 : 1;
        }
      }

      en.shootTimer -= dt;
      if (en.shootTimer <= 0) {
        en.shootTimer = en.isBoss ? (en.phase === 3 ? 0.6 : 0.95) : 1.55;
        const shots = en.isBoss ? en.phase : 1;
        for (let s = 0; s < shots; s++) {
          const spread = (s - (shots - 1) / 2) * 0.22;
          const baseAng = Math.atan2(dz, dx) + spread;
          spawnNDProjectile(world, {
            fromPlayer: false,
            x: en.x,
            y: 1.2,
            z: en.z,
            vx: Math.cos(baseAng) * 14,
            vy: 0,
            vz: Math.sin(baseAng) * 14,
            damage: en.isBoss ? 14 : 9,
            life: 2.8,
            color: "#fb7185",
            splashRadius: 0,
          });
        }
      }
    }
  }

  // Projectiles step
  for (const pr of world.projectiles) {
    if (!pr.active) continue;
    pr.life -= dt;
    if (pr.life <= 0) {
      pr.active = false;
      continue;
    }
    pr.x += pr.vx * dt;
    pr.y += pr.vy * dt;
    pr.z += pr.vz * dt;

    if (isBlockedForPoint(world, pr.x, pr.z, 0.12)) {
      pr.active = false;
      continue;
    }

    if (pr.fromPlayer) {
      // Check barrel detonation
      for (const ent of world.entities) {
        if (!ent.alive || ent.kind !== "barrel") continue;
        if (Math.hypot(ent.x - pr.x, ent.z - pr.z) < 0.9) {
          ent.alive = false;
          pr.active = false;
          world.events.push("explosion");
          for (const en of world.enemies) {
            if (en.alive && Math.hypot(en.x - ent.x, en.z - ent.z) < 5.2) {
              damageNDEnemy(world, en, 110);
            }
          }
          break;
        }
      }
      if (!pr.active) continue;

      for (const en of world.enemies) {
        if (!en.alive) continue;
        if (Math.hypot(en.x - pr.x, en.z - pr.z) < en.radius + 0.45) {
          pr.active = false;
          if (pr.splashRadius > 0) {
            for (const other of world.enemies) {
              if (other.alive && Math.hypot(other.x - pr.x, other.z - pr.z) <= pr.splashRadius) {
                damageNDEnemy(world, other, pr.damage);
              }
            }
          } else {
            damageNDEnemy(world, en, pr.damage);
          }
          break;
        }
      }
    } else {
      if (Math.hypot(p.x - pr.x, p.z - pr.z) < 0.72) {
        pr.active = false;
        hurtNDPlayer(world, pr.damage);
      }
    }
  }

  // Exit win check
  const distToExit = Math.hypot(p.x - world.exitCell.x, p.z - world.exitCell.z);
  if (distToExit < 1.8) {
    if (world.map.isBoss && world.enemies.some((e) => e.isBoss && e.alive)) {
      world.bannerText = "Eliminate the Sector Boss to unlock the Exit Lift!";
      world.bannerTimer = 1.2;
    } else {
      world.status = "won";
      world.events.push("win");
    }
  }
}
