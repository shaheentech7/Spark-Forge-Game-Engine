import { AETHER_ENEMY_CATALOG, AETHER_WORLDS } from "./levels";
import {
  AetherBossKind,
  AetherEnemyKind,
  AetherLevelDef,
  AetherObjType,
  AetherSaveSlot,
} from "./types";

export const EA_PHYSICS = {
  gravity: 25,
  walkSpeed: 7.4,
  sprintSpeed: 10.6,
  jumpVel: 10.8,
  doubleJumpVel: 9.8,
  glideMaxFall: -3.2,
  dodgeSpeed: 16.5,
  dodgeDuration: 0.24,
  dodgeCooldown: 0.72,
  coyoteTime: 0.14,
  jumpBufferTime: 0.14,
  playerRadius: 0.48,
  playerHeight: 1.75,
  voidY: -15,
};

export interface EAInput {
  moveX: number; // -1..1
  moveZ: number; // -1..1 (-1 is forward away from camera)
  cameraYaw: number;
  sprintHeld: boolean;
  jumpHeld: boolean;
  jumpJustPressed: boolean;
  attackJustPressed: boolean;
  boltJustPressed: boolean;
  dodgeJustPressed: boolean;
  interactJustPressed: boolean;
}

export function createEmptyEAInput(): EAInput {
  return {
    moveX: 0,
    moveZ: 0,
    cameraYaw: 0,
    sprintHeld: false,
    jumpHeld: false,
    jumpJustPressed: false,
    attackJustPressed: false,
    boltJustPressed: false,
    dodgeJustPressed: false,
    interactJustPressed: false,
  };
}

export interface EAEntity {
  id: string;
  type: AetherObjType;
  x: number;
  y: number;
  z: number;
  baseX: number;
  baseY: number;
  baseZ: number;
  w: number;
  h: number;
  d: number;
  vx: number;
  vy: number;
  vz: number;
  alive: boolean;
  activated: boolean;
  color?: string;
  range: number;
  axis: "x" | "y" | "z";
  speed: number;
  phase: number;
  linkId?: string;
  enemyKind?: AetherEnemyKind;
  bossKind?: AetherBossKind;
  hp: number;
  maxHp: number;
  xpValue: number;
  shootTimer: number;
  crumbleTimer: number;
  respawnTimer: number;
  hitFlash: number;
  bossPhase: 1 | 2 | 3;
  npcName?: string;
  npcLines?: string[];
  questRewardCoins?: number;
  rewardClaimed?: boolean;
}

export interface EAProjectile {
  id: string;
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
  active: boolean;
}

export type EAEvent =
  | { type: "burst"; x: number; y: number; z: number; color: string; count?: number }
  | { type: "sound"; id: "jump" | "coin" | "hit" | "win" | "lose" | "powerup" | "shoot" }
  | { type: "dialogue"; speaker: string; text: string }
  | { type: "boss_phase"; phase: 2 | 3; bossName: string };

export interface EAWorldState {
  level: AetherLevelDef;
  status: "playing" | "won" | "lost";
  elapsed: number;
  timeOfDay: number;
  player: {
    x: number;
    y: number;
    z: number;
    vx: number;
    vy: number;
    vz: number;
    yaw: number;
    grounded: boolean;
    gliding: boolean;
    coyoteTimer: number;
    jumpBuffer: number;
    airJumpsLeft: number;
    invulnTimer: number;
    dodgeTimer: number;
    dodgeCooldownTimer: number;
    attackTimer: number;
    comboStep: 1 | 2 | 3;
    comboResetTimer: number;
    onIce: boolean;
  };
  spawn: { x: number; y: number; z: number };
  health: number;
  maxHealth: number;
  mana: number;
  maxMana: number;
  coins: number;
  xpEarned: number;
  relics: number;
  totalRelics: number;
  enemiesDefeated: number;
  keysHeld: string[];
  activeDialogue: { speaker: string; lines: string[]; index: number } | null;
  entities: EAEntity[];
  projectiles: EAProjectile[];
  events: EAEvent[];
  skills: Set<string>;
  ownedGear: Set<string>;
  difficultyDmgMult: number;
  difficultyEnemyHpMult: number;
}

export function createEAWorld(level: AetherLevelDef, slot: AetherSaveSlot): EAWorldState {
  const skills = new Set(slot.unlockedSkills);
  const ownedGear = new Set(slot.ownedItems);
  const diff = slot.difficulty;

  const baseMaxHp = diff === "easy" ? 6 : diff === "hard" ? 4 : 5;
  const maxHealth =
    baseMaxHp + (skills.has("aeth_3") ? 2 : 0) + (ownedGear.has("gear_heart_amulet") ? 1 : 0);
  const maxMana = 100 + (skills.has("aeth_1") ? 20 : 0);

  const difficultyEnemyHpMult = diff === "easy" ? 0.75 : diff === "hard" ? 1.35 : 1.0;
  const difficultyDmgMult = diff === "hard" ? 1.5 : 1.0;

  let spawn = { x: 0, y: 1.5, z: 2.5 };
  const entities: EAEntity[] = [];
  let idx = 0;

  for (const def of level.objects) {
    if (def.type === "player") {
      spawn = { x: def.x, y: def.y, z: def.z };
      continue;
    }

    const id = `ea_ent_${idx++}`;
    let hp = 1;
    let maxHp = 1;
    let xpValue = 0;
    let w = def.w ?? 1.4;
    let h = def.h ?? 1.4;
    let d = def.d ?? 1.4;

    if (def.type === "enemy") {
      const cat = AETHER_ENEMY_CATALOG.find((c) => c.kind === def.enemyKind) ?? AETHER_ENEMY_CATALOG[0];
      hp = Math.max(1, Math.round(cat.hp * difficultyEnemyHpMult));
      maxHp = hp;
      xpValue = cat.xp;
      w = def.enemyKind === "miniboss_warden" ? 2.1 : 1.35;
      h = def.enemyKind === "miniboss_warden" ? 2.4 : 1.45;
      d = w;
    } else if (def.type === "boss") {
      const baseBossHp = 22 + (level.worldIndex - 1) * 7;
      hp = Math.max(16, Math.round(baseBossHp * difficultyEnemyHpMult));
      maxHp = hp;
      xpValue = 220 + level.worldIndex * 45;
      w = 3.2;
      h = 3.4;
      d = 3.2;
    } else if (def.type === "platform") {
      w = def.w ?? 10;
      h = def.h ?? 2.4;
      d = def.d ?? 10;
    } else if (def.type === "moving_platform" || def.type === "crumbling_tile") {
      w = def.w ?? 5.2;
      h = def.h ?? 0.9;
      d = def.d ?? 5.2;
    } else if (def.type === "bounce_pad") {
      w = def.w ?? 2.4;
      h = 0.4;
      d = def.d ?? 2.4;
    } else if (def.type === "portal") {
      w = 2.4;
      h = 3.2;
      d = 2.0;
    } else if (def.type === "npc") {
      w = 1.1;
      h = 1.8;
      d = 1.1;
    }

    entities.push({
      id,
      type: def.type,
      x: def.x,
      y: def.y,
      z: def.z,
      baseX: def.x,
      baseY: def.y,
      baseZ: def.z,
      w,
      h,
      d,
      vx: 0,
      vy: 0,
      vz: 0,
      alive: true,
      activated: false,
      color: def.color,
      range: def.range ?? 3.0,
      axis: def.axis ?? "x",
      speed: def.speed ?? 1.8,
      phase: (idx * 0.7) % (Math.PI * 2),
      linkId: def.linkId,
      enemyKind: def.enemyKind,
      bossKind: def.bossKind,
      hp,
      maxHp,
      xpValue,
      shootTimer: 1.5,
      crumbleTimer: 0,
      respawnTimer: 0,
      hitFlash: 0,
      bossPhase: 1,
      npcName: def.npcName,
      npcLines: def.npcLines,
      questRewardCoins: def.questRewardCoins,
      rewardClaimed: false,
    });
  }

  return {
    level,
    status: "playing",
    elapsed: 0,
    timeOfDay: level.initialTimeOfDay,
    player: {
      x: spawn.x,
      y: spawn.y,
      z: spawn.z,
      vx: 0,
      vy: 0,
      vz: 0,
      yaw: 0,
      grounded: false,
      gliding: false,
      coyoteTimer: 0,
      jumpBuffer: 0,
      airJumpsLeft: 1,
      invulnTimer: 0,
      dodgeTimer: 0,
      dodgeCooldownTimer: 0,
      attackTimer: 0,
      comboStep: 1,
      comboResetTimer: 0,
      onIce: false,
    },
    spawn: { ...spawn },
    health: maxHealth,
    maxHealth,
    mana: maxMana,
    maxMana,
    coins: 0,
    xpEarned: 0,
    relics: 0,
    totalRelics: entities.filter((e) => e.type === "relic").length,
    enemiesDefeated: 0,
    keysHeld: [],
    activeDialogue: null,
    entities,
    projectiles: [],
    events: [],
    skills,
    ownedGear,
    difficultyDmgMult,
    difficultyEnemyHpMult,
  };
}

function aabbContainsXZ(x: number, z: number, pad: number, ent: EAEntity): boolean {
  return Math.abs(x - ent.x) <= ent.w * 0.5 + pad && Math.abs(z - ent.z) <= ent.d * 0.5 + pad;
}

function damagePlayer(world: EAWorldState, rawDmg: number) {
  if (world.player.invulnTimer > 0 || world.player.dodgeTimer > 0 || world.status !== "playing") return;
  const dmg = Math.max(1, Math.round(rawDmg * world.difficultyDmgMult));
  world.health = Math.max(0, world.health - dmg);
  world.player.invulnTimer = 1.05;
  world.events.push({ type: "sound", id: "hit" });
  world.events.push({
    type: "burst",
    x: world.player.x,
    y: world.player.y + 0.9,
    z: world.player.z,
    color: "#ef4444",
    count: 10,
  });
  if (world.health <= 0) {
    world.status = "lost";
    world.events.push({ type: "sound", id: "lose" });
  }
}

function unlockLinkedGates(world: EAWorldState, linkId: string | undefined) {
  if (!linkId) return;
  for (const ent of world.entities) {
    if (ent.type === "gate" && ent.linkId === linkId && ent.alive) {
      ent.alive = false;
      world.events.push({
        type: "burst",
        x: ent.x,
        y: ent.y + 1.5,
        z: ent.z,
        color: "#22d3ee",
        count: 14,
      });
    }
  }
}

function applyDamageToEnemy(world: EAWorldState, ent: EAEntity, dmg: number) {
  if (!ent.alive) return;
  ent.hp -= dmg;
  ent.hitFlash = 0.22;
  world.events.push({
    type: "burst",
    x: ent.x,
    y: ent.y + 0.8,
    z: ent.z,
    color: ent.type === "boss" ? "#f97316" : "#ec4899",
    count: 8,
  });

  if (ent.type === "boss" && ent.hp > 0) {
    const ratio = ent.hp / ent.maxHp;
    const bossName = AETHER_WORLDS.find((w) => w.bossKind === ent.bossKind)?.bossName ?? "Guardian";
    if (ratio <= 0.66 && ent.bossPhase === 1) {
      ent.bossPhase = 2;
      world.events.push({ type: "boss_phase", phase: 2, bossName });
    } else if (ratio <= 0.33 && ent.bossPhase === 2) {
      ent.bossPhase = 3;
      world.events.push({ type: "boss_phase", phase: 3, bossName });
    }
  }

  if (ent.hp <= 0) {
    ent.alive = false;
    world.enemiesDefeated++;
    world.xpEarned += ent.xpValue;
    world.coins += ent.type === "boss" ? 50 : 6;
    world.events.push({
      type: "burst",
      x: ent.x,
      y: ent.y + 1.1,
      z: ent.z,
      color: "#facc15",
      count: ent.type === "boss" ? 28 : 12,
    });
    if (ent.type === "boss") {
      world.events.push({ type: "sound", id: "win" });
    }
  }
}

export function stepEAWorld(world: EAWorldState, input: EAInput, dtRaw: number) {
  if (world.status !== "playing") return;
  const dt = Math.min(0.05, Math.max(0.001, dtRaw));
  world.elapsed += dt;

  if (world.level.dayNightCycle) {
    world.timeOfDay = (world.timeOfDay + dt * 0.14) % 24;
  }

  const p = world.player;
  p.invulnTimer = Math.max(0, p.invulnTimer - dt);
  p.dodgeCooldownTimer = Math.max(0, p.dodgeCooldownTimer - dt);
  p.attackTimer = Math.max(0, p.attackTimer - dt);
  p.comboResetTimer = Math.max(0, p.comboResetTimer - dt);
  if (p.comboResetTimer <= 0) p.comboStep = 1;

  // Passive mana regeneration
  const manaRegen = world.skills.has("aeth_1") ? 13 : 9;
  world.mana = Math.min(world.maxMana, world.mana + manaRegen * dt);

  // Advance / close dialogue on interact
  if (input.interactJustPressed && world.activeDialogue) {
    if (world.activeDialogue.index + 1 < world.activeDialogue.lines.length) {
      world.activeDialogue.index++;
    } else {
      world.activeDialogue = null;
    }
    return;
  }

  // Update moving & crumbling platforms
  for (const ent of world.entities) {
    if (ent.hitFlash > 0) ent.hitFlash = Math.max(0, ent.hitFlash - dt);

    if (ent.type === "moving_platform") {
      const prevX = ent.x;
      const prevY = ent.y;
      const prevZ = ent.z;
      const offset = Math.sin(world.elapsed * ent.speed + ent.phase) * ent.range;
      ent.x = ent.baseX + (ent.axis === "x" ? offset : 0);
      ent.y = ent.baseY + (ent.axis === "y" ? offset : 0);
      ent.z = ent.baseZ + (ent.axis === "z" ? offset : 0);
      ent.vx = (ent.x - prevX) / dt;
      ent.vy = (ent.y - prevY) / dt;
      ent.vz = (ent.z - prevZ) / dt;
    } else if (ent.type === "crumbling_tile") {
      if (!ent.alive) {
        ent.respawnTimer -= dt;
        if (ent.respawnTimer <= 0) {
          ent.alive = true;
          ent.activated = false;
          ent.crumbleTimer = 0;
        }
      } else if (ent.activated) {
        ent.crumbleTimer -= dt;
        if (ent.crumbleTimer <= 0) {
          ent.alive = false;
          ent.respawnTimer = 3.2;
          world.events.push({ type: "burst", x: ent.x, y: ent.y, z: ent.z, color: "#cbd5e1", count: 8 });
        }
      }
    }
  }

  // Dodge Roll trigger
  if (input.dodgeJustPressed && p.dodgeCooldownTimer <= 0 && p.dodgeTimer <= 0) {
    p.dodgeTimer = EA_PHYSICS.dodgeDuration;
    p.dodgeCooldownTimer = world.skills.has("mob_3") ? EA_PHYSICS.dodgeCooldown * 0.65 : EA_PHYSICS.dodgeCooldown;
    if (world.skills.has("mob_3")) {
      p.invulnTimer = Math.max(p.invulnTimer, 0.35);
    }
    p.vx = Math.sin(p.yaw) * EA_PHYSICS.dodgeSpeed;
    p.vz = Math.cos(p.yaw) * EA_PHYSICS.dodgeSpeed;
    world.events.push({ type: "sound", id: "jump" });
    world.events.push({ type: "burst", x: p.x, y: p.y + 0.4, z: p.z, color: "#38bdf8", count: 7 });
  }

  // Movement horizontal calculation (camera-relative)
  const cosY = Math.cos(input.cameraYaw);
  const sinY = Math.sin(input.cameraYaw);
  let wishX = input.moveX * cosY + input.moveZ * sinY;
  let wishZ = -input.moveX * sinY + input.moveZ * cosY;
  const wishMag = Math.hypot(wishX, wishZ);
  if (wishMag > 1e-4) {
    wishX /= wishMag;
    wishZ /= wishMag;
  }

  let speedMult = 1;
  if (world.skills.has("mob_1")) speedMult += 0.15;
  if (world.ownedGear.has("gear_swift_greaves")) speedMult += 0.12;
  const moveSpeed = (input.sprintHeld ? EA_PHYSICS.sprintSpeed : EA_PHYSICS.walkSpeed) * speedMult;

  if (p.dodgeTimer > 0) {
    p.dodgeTimer = Math.max(0, p.dodgeTimer - dt);
  } else {
    const accel = p.onIce ? 3.5 : p.grounded ? 16 : 9;
    const targetVx = wishX * moveSpeed;
    const targetVz = wishZ * moveSpeed;
    p.vx += (targetVx - p.vx) * Math.min(1, accel * dt);
    p.vz += (targetVz - p.vz) * Math.min(1, accel * dt);
    if (wishMag > 0.05) {
      p.yaw = Math.atan2(wishX, wishZ);
    }
  }

  // Coyote & Jump Buffer
  p.coyoteTimer = p.grounded ? EA_PHYSICS.coyoteTime : Math.max(0, p.coyoteTimer - dt);
  p.jumpBuffer = input.jumpJustPressed ? EA_PHYSICS.jumpBufferTime : Math.max(0, p.jumpBuffer - dt);

  const jumpBoost = world.ownedGear.has("gear_swift_greaves") ? 1.07 : 1.0;
  if (p.jumpBuffer > 0) {
    if (p.coyoteTimer > 0) {
      p.vy = EA_PHYSICS.jumpVel * jumpBoost;
      p.grounded = false;
      p.coyoteTimer = 0;
      p.jumpBuffer = 0;
      world.events.push({ type: "sound", id: "jump" });
    } else if (p.airJumpsLeft > 0) {
      p.vy = EA_PHYSICS.doubleJumpVel * jumpBoost;
      p.airJumpsLeft--;
      p.jumpBuffer = 0;
      world.events.push({ type: "sound", id: "jump" });
      world.events.push({ type: "burst", x: p.x, y: p.y + 0.1, z: p.z, color: "#7dd3fc", count: 8 });
    }
  }

  // Gravity & Glide Wings
  p.vy -= EA_PHYSICS.gravity * dt;
  const glideMaxFall = world.skills.has("mob_2")
    ? EA_PHYSICS.glideMaxFall * 0.6
    : EA_PHYSICS.glideMaxFall;
  if (!p.grounded && input.jumpHeld && p.vy < glideMaxFall) {
    p.vy = glideMaxFall;
    p.gliding = true;
  } else {
    p.gliding = false;
  }

  // Integrate player position
  const prevY = p.y;
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  p.z += p.vz * dt;

  // Resolve platform & solid gate collisions
  p.grounded = false;
  p.onIce = false;

  for (const ent of world.entities) {
    if (!ent.alive) continue;
    if (
      ent.type !== "platform" &&
      ent.type !== "moving_platform" &&
      ent.type !== "crumbling_tile" &&
      ent.type !== "gate" &&
      ent.type !== "pillar"
    ) {
      continue;
    }

    if (ent.type === "gate" || ent.type === "pillar") {
      const topY = ent.y + ent.h;
      const botY = ent.y;
      if (p.y < topY && p.y + EA_PHYSICS.playerHeight > botY) {
        const dx = p.x - ent.x;
        const dz = p.z - ent.z;
        const overlapX = ent.w * 0.5 + EA_PHYSICS.playerRadius - Math.abs(dx);
        const overlapZ = ent.d * 0.5 + EA_PHYSICS.playerRadius - Math.abs(dz);
        if (overlapX > 0 && overlapZ > 0) {
          if (ent.type === "gate" && ent.linkId && world.keysHeld.includes(ent.linkId)) {
            ent.alive = false;
            world.events.push({ type: "sound", id: "powerup" });
            continue;
          }
          if (overlapX < overlapZ) {
            p.x += dx >= 0 ? overlapX : -overlapX;
            p.vx = 0;
          } else {
            p.z += dz >= 0 ? overlapZ : -overlapZ;
            p.vz = 0;
          }
        }
      }
      continue;
    }

    const topY = ent.y;
    const botY = ent.y - ent.h;
    if (aabbContainsXZ(p.x, p.z, EA_PHYSICS.playerRadius * 0.72, ent)) {
      if (p.vy <= 0 && prevY >= topY - 0.55 && p.y <= topY + 0.14) {
        p.y = topY;
        p.vy = 0;
        p.grounded = true;
        p.airJumpsLeft = 1;
        if (ent.type === "moving_platform") {
          p.x += ent.vx * dt;
          p.z += ent.vz * dt;
        } else if (ent.type === "crumbling_tile" && !ent.activated) {
          ent.activated = true;
          ent.crumbleTimer = 0.68;
        }
      } else if (p.y + EA_PHYSICS.playerHeight > botY && p.y < topY - 0.25) {
        // Side push-out
        const dx = p.x - ent.x;
        const dz = p.z - ent.z;
        const overlapX = ent.w * 0.5 + EA_PHYSICS.playerRadius - Math.abs(dx);
        const overlapZ = ent.d * 0.5 + EA_PHYSICS.playerRadius - Math.abs(dz);
        if (overlapX > 0 && overlapZ > 0) {
          if (overlapX < overlapZ) {
            p.x += dx >= 0 ? overlapX : -overlapX;
          } else {
            p.z += dz >= 0 ? overlapZ : -overlapZ;
          }
        }
      }
    }
  }

  // Ice, conveyor, bounce, hazard pads
  for (const ent of world.entities) {
    if (!ent.alive) continue;
    if (ent.type === "ice_pad" && Math.abs(p.y - ent.y) < 0.75 && aabbContainsXZ(p.x, p.z, 0.25, ent)) {
      p.onIce = true;
    } else if (
      ent.type === "conveyor_pad" &&
      Math.abs(p.y - ent.y) < 0.75 &&
      aabbContainsXZ(p.x, p.z, 0.25, ent)
    ) {
      if (ent.axis === "z") p.z += ent.speed * dt;
      else p.x += ent.speed * dt;
    } else if (
      ent.type === "bounce_pad" &&
      Math.abs(p.y - ent.y) < 0.9 &&
      aabbContainsXZ(p.x, p.z, 0.4, ent)
    ) {
      p.vy = EA_PHYSICS.jumpVel * 1.48;
      p.grounded = false;
      p.airJumpsLeft = 1;
      world.events.push({ type: "sound", id: "jump" });
      world.events.push({ type: "burst", x: ent.x, y: ent.y + 0.3, z: ent.z, color: "#f59e0b", count: 8 });
    } else if (
      (ent.type === "lava" || ent.type === "spikes") &&
      Math.abs(p.y - ent.y) < 0.8 &&
      aabbContainsXZ(p.x, p.z, 0.15, ent)
    ) {
      damagePlayer(world, 1);
      p.vy = 8.5;
    }
  }

  // Melee 3-Hit Sword Combo Attack
  if (input.attackJustPressed && p.attackTimer <= 0) {
    p.attackTimer = 0.26;
    p.comboResetTimer = 0.95;
    const step = p.comboStep;
    p.comboStep = step === 3 ? 1 : ((step + 1) as 1 | 2 | 3);

    const meleeRange = world.skills.has("blade_2") ? 3.5 : 2.75;
    const baseDmg =
      1 +
      (world.skills.has("blade_1") ? 1 : 0) +
      (world.ownedGear.has("gear_runic_blade") ? 1 : 0) +
      (step === 3 && world.skills.has("blade_3") ? 2 : 0);

    const strikeX = p.x + Math.sin(p.yaw) * (meleeRange * 0.55);
    const strikeZ = p.z + Math.cos(p.yaw) * (meleeRange * 0.55);

    world.events.push({ type: "sound", id: "shoot" });
    world.events.push({
      type: "burst",
      x: strikeX,
      y: p.y + 0.9,
      z: strikeZ,
      color: step === 3 ? "#facc15" : "#38bdf8",
      count: step === 3 ? 12 : 6,
    });

    for (const ent of world.entities) {
      if (!ent.alive || (ent.type !== "enemy" && ent.type !== "boss")) continue;
      const dist = Math.hypot(ent.x - strikeX, ent.z - strikeZ);
      if (dist <= meleeRange + ent.w * 0.45 && Math.abs(ent.y - p.y) <= 2.6) {
        applyDamageToEnemy(world, ent, baseDmg);
        // Knockback
        const k = world.skills.has("blade_2") ? 6.5 : 4.2;
        const dx = ent.x - p.x;
        const dz = ent.z - p.z;
        const mag = Math.max(0.01, Math.hypot(dx, dz));
        if (ent.type === "enemy") {
          ent.x += (dx / mag) * k * 0.16;
          ent.z += (dz / mag) * k * 0.16;
        }
      }
    }
  }

  // Ranged Aether Bolt
  if (input.boltJustPressed && world.mana >= 18) {
    world.mana -= 18;
    const dmg = 1 + (world.skills.has("aeth_2") ? 1 : 0);
    const dirX = Math.sin(p.yaw);
    const dirZ = Math.cos(p.yaw);
    world.projectiles.push({
      id: `bolt_${world.elapsed}_${Math.random()}`,
      fromPlayer: true,
      x: p.x + dirX * 0.7,
      y: p.y + 1.0,
      z: p.z + dirZ * 0.7,
      vx: dirX * 19,
      vy: 0,
      vz: dirZ * 19,
      damage: dmg,
      life: 1.5,
      color: "#38bdf8",
      active: true,
    });
    world.events.push({ type: "sound", id: "shoot" });
  }

  // Interact with NPC / Shrine / Switch via E key or proximity trigger
  for (const ent of world.entities) {
    if (!ent.alive) continue;
    const dist = Math.hypot(ent.x - p.x, ent.z - p.z);
    const dy = Math.abs(ent.y - p.y);

    if (ent.type === "coin" && dist < 1.35 && dy < 1.8) {
      ent.alive = false;
      world.coins += 5;
      world.xpEarned += 4;
      world.events.push({ type: "sound", id: "coin" });
      world.events.push({ type: "burst", x: ent.x, y: ent.y + 0.5, z: ent.z, color: "#facc15", count: 7 });
    } else if (ent.type === "relic" && dist < 1.45 && dy < 2.0) {
      ent.alive = false;
      world.relics += 1;
      world.xpEarned += 28;
      world.coins += 15;
      world.events.push({ type: "sound", id: "powerup" });
      world.events.push({ type: "burst", x: ent.x, y: ent.y + 0.5, z: ent.z, color: "#38bdf8", count: 14 });
    } else if (ent.type === "heart" && dist < 1.35 && dy < 1.8) {
      ent.alive = false;
      world.health = Math.min(world.maxHealth, world.health + 2);
      world.events.push({ type: "sound", id: "powerup" });
      world.events.push({ type: "burst", x: ent.x, y: ent.y + 0.5, z: ent.z, color: "#f43f5e", count: 8 });
    } else if (ent.type === "mana_orb" && dist < 1.35 && dy < 1.8) {
      ent.alive = false;
      world.mana = world.maxMana;
      world.events.push({ type: "sound", id: "powerup" });
    } else if (ent.type === "key" && dist < 1.45 && dy < 2.0) {
      ent.alive = false;
      if (ent.linkId) {
        world.keysHeld.push(ent.linkId);
        unlockLinkedGates(world, ent.linkId);
      }
      world.events.push({ type: "sound", id: "coin" });
    } else if (ent.type === "switch" && !ent.activated && dist < 1.65 && dy < 1.8) {
      ent.activated = true;
      unlockLinkedGates(world, ent.linkId);
      world.events.push({ type: "sound", id: "powerup" });
    } else if (ent.type === "checkpoint" && !ent.activated && dist < 2.0 && dy < 2.2) {
      ent.activated = true;
      world.spawn = { x: ent.x, y: ent.y + 0.8, z: ent.z };
      world.events.push({ type: "sound", id: "powerup" });
      world.events.push({ type: "burst", x: ent.x, y: ent.y + 1.2, z: ent.z, color: "#22d3ee", count: 12 });
    } else if (ent.type === "shrine" && dist < 2.1 && dy < 2.2) {
      if (!ent.activated || input.interactJustPressed) {
        ent.activated = true;
        world.health = world.maxHealth;
        world.mana = world.maxMana;
        world.spawn = { x: ent.x, y: ent.y + 0.8, z: ent.z };
        world.events.push({ type: "sound", id: "powerup" });
        world.events.push({ type: "burst", x: ent.x, y: ent.y + 1.2, z: ent.z, color: "#10b981", count: 14 });
      }
    } else if (ent.type === "npc" && dist < 2.8 && dy < 2.4 && input.interactJustPressed) {
      const lines = ent.npcLines ?? ["Travel safely through the realms of Aether!"];
      if (!ent.rewardClaimed && ent.questRewardCoins) {
        ent.rewardClaimed = true;
        world.coins += ent.questRewardCoins;
        world.xpEarned += 15;
        world.events.push({ type: "sound", id: "coin" });
      }
      world.activeDialogue = { speaker: ent.npcName ?? "Villager", lines, index: 0 };
    } else if (ent.type === "portal" && dist < 2.0 && dy < 2.4) {
      const activeBoss = world.entities.find((b) => b.type === "boss" && b.alive);
      if (!activeBoss) {
        world.status = "won";
        world.events.push({ type: "sound", id: "win" });
        world.events.push({ type: "burst", x: ent.x, y: ent.y + 1.4, z: ent.z, color: "#10b981", count: 24 });
        return;
      }
    }
  }

  // Enemies & 3-Phase Boss AI
  for (const ent of world.entities) {
    if (!ent.alive) continue;
    if (ent.type === "enemy") {
      const cat = AETHER_ENEMY_CATALOG.find((c) => c.kind === ent.enemyKind) ?? AETHER_ENEMY_CATALOG[0];
      const distToPlayer = Math.hypot(p.x - ent.x, p.z - ent.z);

      if (cat.behavior === "patrol") {
        ent.x = ent.baseX + Math.sin(world.elapsed * cat.speed * 0.65 + ent.phase) * ent.range;
      } else if (cat.behavior === "chase" || cat.behavior === "warden") {
        if (distToPlayer < 10.5 && distToPlayer > 0.4) {
          const dx = (p.x - ent.x) / distToPlayer;
          const dz = (p.z - ent.z) / distToPlayer;
          ent.x += dx * cat.speed * 0.72 * dt;
          ent.z += dz * cat.speed * 0.72 * dt;
        } else {
          ent.x = ent.baseX + Math.sin(world.elapsed * 1.4 + ent.phase) * ent.range;
        }
        if (cat.behavior === "warden") {
          ent.shootTimer -= dt;
          if (ent.shootTimer <= 0 && distToPlayer < 14) {
            ent.shootTimer = 2.1;
            const dx = (p.x - ent.x) / Math.max(0.1, distToPlayer);
            const dz = (p.z - ent.z) / Math.max(0.1, distToPlayer);
            world.projectiles.push({
              id: `warden_${world.elapsed}_${Math.random()}`,
              fromPlayer: false,
              x: ent.x,
              y: ent.y + 1.1,
              z: ent.z,
              vx: dx * 10,
              vy: 0,
              vz: dz * 10,
              damage: 1,
              life: 2.2,
              color: "#f43f5e",
              active: true,
            });
          }
        }
      } else if (cat.behavior === "charger") {
        const rushSpeed = distToPlayer < 8 ? cat.speed * 1.25 : cat.speed * 0.6;
        if (distToPlayer < 9.5 && distToPlayer > 0.35) {
          ent.x += ((p.x - ent.x) / distToPlayer) * rushSpeed * dt;
          ent.z += ((p.z - ent.z) / distToPlayer) * rushSpeed * dt;
        }
      } else if (cat.behavior === "ranged" || cat.behavior === "bomber") {
        ent.shootTimer -= dt;
        if (ent.shootTimer <= 0 && distToPlayer < 14.5) {
          ent.shootTimer = cat.behavior === "bomber" ? 2.4 : 2.1;
          const dx = (p.x - ent.x) / Math.max(0.1, distToPlayer);
          const dz = (p.z - ent.z) / Math.max(0.1, distToPlayer);
          world.projectiles.push({
            id: `eproj_${world.elapsed}_${Math.random()}`,
            fromPlayer: false,
            x: ent.x,
            y: ent.y + 0.9,
            z: ent.z,
            vx: dx * (cat.behavior === "bomber" ? 7.5 : 10.5),
            vy: cat.behavior === "bomber" ? 3.5 : 0,
            vz: dz * (cat.behavior === "bomber" ? 7.5 : 10.5),
            damage: 1,
            life: 2.4,
            color: cat.color,
            active: true,
          });
        }
      }

      // Stomp check or body collision
      if (distToPlayer < ent.w * 0.55 + EA_PHYSICS.playerRadius && Math.abs(p.y - ent.y) < ent.h) {
        if (p.vy < -1.5 && prevY > ent.y + ent.h * 0.5) {
          p.vy = 9.5;
          p.airJumpsLeft = 1;
          applyDamageToEnemy(world, ent, 2);
        } else {
          damagePlayer(world, cat.damage);
        }
      }
    } else if (ent.type === "boss") {
      const dist = Math.hypot(p.x - ent.x, p.z - ent.z);
      const speedMult = ent.bossPhase === 3 ? 1.55 : ent.bossPhase === 2 ? 1.25 : 1.0;
      if (dist > 1.2 && dist < 24) {
        ent.x += ((p.x - ent.x) / dist) * 3.1 * speedMult * dt;
        ent.z += ((p.z - ent.z) / dist) * 3.1 * speedMult * dt;
      }

      ent.shootTimer -= dt;
      if (ent.shootTimer <= 0) {
        ent.shootTimer = ent.bossPhase === 3 ? 1.35 : ent.bossPhase === 2 ? 1.75 : 2.2;
        const burstCount = ent.bossPhase === 3 ? 6 : ent.bossPhase === 2 ? 3 : 1;
        const baseAngle = Math.atan2(p.x - ent.x, p.z - ent.z);
        for (let b = 0; b < burstCount; b++) {
          const offset = burstCount === 1 ? 0 : ((b / burstCount) * Math.PI * 2) / (ent.bossPhase === 3 ? 1 : 2.5) - 0.5;
          const a = baseAngle + offset;
          world.projectiles.push({
            id: `bproj_${world.elapsed}_${b}_${Math.random()}`,
            fromPlayer: false,
            x: ent.x,
            y: ent.y + 1.3,
            z: ent.z,
            vx: Math.sin(a) * (10 + ent.bossPhase * 1.5),
            vy: 0,
            vz: Math.cos(a) * (10 + ent.bossPhase * 1.5),
            damage: 1,
            life: 2.6,
            color: ent.bossPhase === 3 ? "#ef4444" : "#f97316",
            active: true,
          });
        }
      }

      if (dist < 2.0 && Math.abs(p.y - ent.y) < 3.0) {
        if (p.vy < -2 && prevY > ent.y + 2.1) {
          p.vy = 10.5;
          p.airJumpsLeft = 1;
          applyDamageToEnemy(world, ent, 2);
        } else {
          damagePlayer(world, 1);
        }
      }
    }
  }

  // Step projectiles
  for (const proj of world.projectiles) {
    if (!proj.active) continue;
    proj.life -= dt;
    if (proj.life <= 0) {
      proj.active = false;
      continue;
    }
    if (proj.vy !== 0) proj.vy -= 12 * dt;
    proj.x += proj.vx * dt;
    proj.y += proj.vy * dt;
    proj.z += proj.vz * dt;

    if (proj.fromPlayer) {
      for (const ent of world.entities) {
        if (!ent.alive || (ent.type !== "enemy" && ent.type !== "boss")) continue;
        if (Math.hypot(ent.x - proj.x, ent.z - proj.z) < ent.w * 0.65 && Math.abs(ent.y + ent.h * 0.5 - proj.y) < 1.8) {
          proj.active = false;
          applyDamageToEnemy(world, ent, proj.damage);
          break;
        }
      }
    } else {
      if (Math.hypot(p.x - proj.x, p.z - proj.z) < 0.85 && Math.abs(p.y + 0.8 - proj.y) < 1.3) {
        proj.active = false;
        damagePlayer(world, proj.damage);
      }
    }
  }
  world.projectiles = world.projectiles.filter((pr) => pr.active);

  // Void fall respawn
  if (p.y < EA_PHYSICS.voidY) {
    damagePlayer(world, 1);
    if (world.status === "playing") {
      p.x = world.spawn.x;
      p.y = world.spawn.y + 0.5;
      p.z = world.spawn.z;
      p.vx = 0;
      p.vy = 0;
      p.vz = 0;
    }
  }
}

export function computeEAStars(world: EAWorldState): number {
  let stars = 1;
  if (world.relics >= 2) stars++;
  if (world.elapsed <= world.level.parTimeSec || world.relics === 3) stars++;
  return Math.min(3, stars);
}

export interface EACompassMinimap {
  angleDeg: number;
  distanceMeters: number;
  label: string;
  markers: Array<{ x: number; z: number; kind: "portal" | "boss" | "relic" | "enemy" }>;
}

export function computeCompassAndMinimap(world: EAWorldState): EACompassMinimap {
  const boss = world.entities.find((e) => e.type === "boss" && e.alive);
  const portal = world.entities.find((e) => e.type === "portal");
  const target = boss ?? portal;
  let angleDeg = 0;
  let distanceMeters = 0;
  let label = boss ? "Boss" : "Portal";

  if (target) {
    const dx = target.x - world.player.x;
    const dz = target.z - world.player.z;
    distanceMeters = Math.round(Math.hypot(dx, dz));
    angleDeg = (Math.atan2(dx, -dz) * 180) / Math.PI;
  }

  const markers: EACompassMinimap["markers"] = [];
  for (const ent of world.entities) {
    if (!ent.alive) continue;
    if (ent.type === "portal" || ent.type === "boss" || ent.type === "relic" || ent.type === "enemy") {
      markers.push({
        x: (ent.x - world.player.x) * 1.4,
        z: (ent.z - world.player.z) * 1.4,
        kind: ent.type,
      });
    }
  }

  return { angleDeg, distanceMeters, label, markers };
}

/**
 * Verifies every platform progression step & portal reachability in a level using
 * player double-jump + glide reach envelopes.
 */
export function validateLevelJumpReachability(level: AetherLevelDef): {
  reachable: boolean;
  visitedPlatforms: number;
  totalPlatforms: number;
} {
  const surfaces = level.objects.filter(
    (o) =>
      o.type === "platform" ||
      o.type === "moving_platform" ||
      o.type === "crumbling_tile",
  );
  if (surfaces.length === 0) {
    return { reachable: false, visitedPlatforms: 0, totalPlatforms: 0 };
  }

  const playerSpawn = level.objects.find((o) => o.type === "player") ?? { x: 0, y: 0, z: 0 };
  const portal = level.objects.find((o) => o.type === "portal");
  if (!portal) {
    return { reachable: false, visitedPlatforms: 0, totalPlatforms: surfaces.length };
  }

  const maxHorizEdgeGap = 8.8; // Double-jump + glide span
  const maxStepHeight = 4.2;

  const canReachSurface = (a: typeof surfaces[number], b: typeof surfaces[number]) => {
    const axRange = a.type === "moving_platform" && a.axis === "x" ? a.range ?? 0 : 0;
    const azRange = a.type === "moving_platform" && a.axis === "z" ? a.range ?? 0 : 0;
    const bxRange = b.type === "moving_platform" && b.axis === "x" ? b.range ?? 0 : 0;
    const bzRange = b.type === "moving_platform" && b.axis === "z" ? b.range ?? 0 : 0;

    const dx = Math.max(0, Math.abs(a.x - b.x) - ((a.w ?? 5) + (b.w ?? 5)) * 0.5 - axRange - bxRange);
    const dz = Math.max(0, Math.abs(a.z - b.z) - ((a.d ?? 5) + (b.d ?? 5)) * 0.5 - azRange - bzRange);
    const edgeDist = Math.hypot(dx, dz);

    const hasBounceNearA = level.objects.some(
      (o) => o.type === "bounce_pad" && Math.hypot(o.x - a.x, o.z - a.z) <= (a.w ?? 10) * 0.65,
    );
    const allowedClimb = hasBounceNearA ? 6.2 : maxStepHeight;
    const dy = b.y - a.y;
    return edgeDist <= maxHorizEdgeGap && dy <= allowedClimb;
  };

  // Start surface containing player spawn
  let startIdx = 0;
  let bestDist = Infinity;
  surfaces.forEach((s, idx) => {
    const dist = Math.hypot(s.x - playerSpawn.x, s.z - playerSpawn.z);
    if (dist < bestDist) {
      bestDist = dist;
      startIdx = idx;
    }
  });

  const visited = new Set<number>([startIdx]);
  const queue = [startIdx];
  while (queue.length > 0) {
    const cur = queue.shift()!;
    for (let i = 0; i < surfaces.length; i++) {
      if (!visited.has(i) && canReachSurface(surfaces[cur], surfaces[i])) {
        visited.add(i);
        queue.push(i);
      }
    }
  }

  const portalReachable = Array.from(visited).some((idx) => {
    const s = surfaces[idx];
    return (
      Math.abs(s.x - portal.x) <= (s.w ?? 6) * 0.65 &&
      Math.abs(s.z - portal.z) <= (s.d ?? 6) * 0.65
    );
  });

  return {
    reachable: portalReachable,
    visitedPlatforms: visited.size,
    totalPlatforms: surfaces.length,
  };
}
