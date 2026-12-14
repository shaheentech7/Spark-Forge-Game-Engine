import {
  BehaviorType,
  GameDimension,
  GameScene,
  ObjectKind,
  ObjectShape,
  SceneObject,
} from "../types/game";
import { defaultStarterRules, uid } from "../templates/presets";

const VALID_KINDS = new Set<ObjectKind>([
  "player",
  "enemy",
  "coin",
  "platform",
  "obstacle",
  "goal",
  "mover",
  "shooter",
  "prop",
  "water",
]);

const VALID_SHAPES = new Set<ObjectShape>([
  "box",
  "sphere",
  "cylinder",
  "plane",
  "tree",
  "rock",
  "house",
  "car",
  "crystal",
  "sprite_hero",
  "sprite_slime",
  "sprite_gem",
  "sprite_flag",
  "sprite_crate",
  "coin_disc",
  "heart",
  "key",
  "star",
  "powerup",
  "checkpoint",
  "spring",
  "saw",
  "falling_block",
  "bridge",
  "fence",
  "water",
  "lava",
]);

const VALID_BEHAVIORS = new Set<BehaviorType>([
  "none",
  "player",
  "enemy_patrol",
  "enemy_chase",
  "collectible",
  "platform",
  "obstacle",
  "goal",
  "mover",
  "shooter",
]);

export function validateAndRepairLevel(
  inputScene: GameScene,
  dimension: GameDimension,
): { scene: GameScene; repairs: string[] } {
  const repairs: string[] = [];
  const is3D = dimension === "3d";

  let objects: SceneObject[] = (inputScene.objects ?? []).slice(0, 40).map((o, idx) => {
    const kind: ObjectKind = VALID_KINDS.has(o.kind) ? o.kind : "prop";
    const shape: ObjectShape = VALID_SHAPES.has(o.shape) ? o.shape : "box";
    const behavior: BehaviorType = VALID_BEHAVIORS.has(o.behavior) ? o.behavior : "none";

    const x = is3D
      ? Math.max(-18, Math.min(18, Number.isFinite(o.x) ? o.x : 0))
      : Math.max(40, Math.min(1800, Number.isFinite(o.x) ? o.x : 180 + idx * 60));
    const y = is3D
      ? Math.max(0, Math.min(14, Number.isFinite(o.y) ? o.y : 0.4))
      : Math.max(48, Math.min(440, Number.isFinite(o.y) ? o.y : 320));
    const z = is3D
      ? Math.max(-28, Math.min(18, Number.isFinite(o.z) ? o.z : 0))
      : 0;

    return {
      ...o,
      id: o.id || uid(`rep_${idx}`),
      name: (o.name || `Object ${idx + 1}`).slice(0, 40),
      kind,
      shape,
      behavior,
      x,
      y,
      z,
      width: Math.max(is3D ? 0.6 : 24, Math.min(is3D ? 16 : 900, Number(o.width) || (is3D ? 1.6 : 48))),
      height: Math.max(is3D ? 0.4 : 20, Math.min(is3D ? 8 : 300, Number(o.height) || (is3D ? 1.4 : 40))),
      depth: Math.max(is3D ? 0.6 : 1, Math.min(is3D ? 16 : 2, Number(o.depth) || (is3D ? 1.6 : 1))),
      rotation: Number.isFinite(o.rotation) ? o.rotation : 0,
      scaleX: Number.isFinite(o.scaleX) && o.scaleX > 0 ? o.scaleX : 1,
      scaleY: Number.isFinite(o.scaleY) && o.scaleY > 0 ? o.scaleY : 1,
      scaleZ: Number.isFinite(o.scaleZ) && o.scaleZ > 0 ? o.scaleZ : 1,
      color: /^#[0-9a-fA-F]{6}$/.test(o.color) ? o.color : "#38bdf8",
    };
  });

  // 1. Ensure Player exists and is controlledByPlayer
  let player = objects.find((o) => o.kind === "player" || o.behavior === "player");
  if (!player) {
    const createdPlayer: SceneObject = {
      id: uid("player"),
      name: "Hero",
      kind: "player",
      shape: "sprite_hero",
      x: is3D ? 0 : 100,
      y: is3D ? 0.5 : 340,
      z: is3D ? 8 : 0,
      width: is3D ? 1.1 : 40,
      height: is3D ? 1.7 : 48,
      depth: is3D ? 1.1 : 1,
      rotation: 0,
      scaleX: 1,
      scaleY: 1,
      scaleZ: 1,
      color: "#38bdf8",
      behavior: "player",
      controlledByPlayer: true,
      speed: is3D ? 7.5 : 240,
      jumpForce: is3D ? 10 : 500,
      hp: 3,
      points: 0,
      patrolRange: 4,
      shootInterval: 2,
      particleEffect: "none",
      animStyle: "none",
    };
    objects.unshift(createdPlayer);
    repairs.push("Added missing Player spawn");
  } else {
    player.kind = "player";
    player.behavior = "player";
    player.controlledByPlayer = true;
  }

  // 2. Ensure Ground / Platform exists underneath player
  const hasGround = objects.some((o) => o.kind === "platform");
  if (!hasGround) {
    objects.push({
      id: uid("floor"),
      name: "Starting Ground",
      kind: "platform",
      shape: "box",
      x: is3D ? 0 : 420,
      y: is3D ? -0.5 : 430,
      z: is3D ? 0 : 0,
      width: is3D ? 14 : 760,
      height: is3D ? 1.0 : 40,
      depth: is3D ? 22 : 1,
      rotation: 0,
      scaleX: 1,
      scaleY: 1,
      scaleZ: 1,
      color: "#22c55e",
      behavior: "platform",
      speed: 0,
      jumpForce: 0,
      hp: 1,
      points: 0,
      patrolRange: 0,
      shootInterval: 0,
      particleEffect: "none",
      animStyle: "none",
    });
    repairs.push("Added missing starting floor platform");
  }

  // 3. Ensure Goal exists & is distinct from player
  let goal = objects.find((o) => o.kind === "goal" || o.behavior === "goal");
  if (!goal) {
    const createdGoal: SceneObject = {
      id: uid("goal"),
      name: "Goal Portal",
      kind: "goal",
      shape: "sprite_flag",
      x: is3D ? 0 : 720,
      y: is3D ? 0.5 : 370,
      z: is3D ? -10 : 0,
      width: is3D ? 2.0 : 44,
      height: is3D ? 2.8 : 64,
      depth: is3D ? 1.4 : 1,
      rotation: 0,
      scaleX: 1,
      scaleY: 1,
      scaleZ: 1,
      color: "#10b981",
      behavior: "goal",
      speed: 0,
      jumpForce: 0,
      hp: 1,
      points: 10,
      patrolRange: 0,
      shootInterval: 0,
      particleEffect: "sparkles",
      animStyle: "bob",
    };
    objects.push(createdGoal);
    repairs.push("Added missing Goal object");
  } else {
    goal.kind = "goal";
    goal.behavior = "goal";
  }

  // 4. Repair excessively large platform gaps so all platforms are reachable
  const platforms = objects
    .filter((o) => o.kind === "platform")
    .sort((a, b) => (is3D ? b.z - a.z : a.x - b.x));

  for (let i = 1; i < platforms.length; i++) {
    const prev = platforms[i - 1];
    const curr = platforms[i];
    if (is3D) {
      const gapZ = Math.abs(prev.z - curr.z) - (prev.depth + curr.depth) * 0.5;
      if (gapZ > 5.5) {
        curr.z = prev.z - ((prev.depth + curr.depth) * 0.5 + 3.2);
        repairs.push(`Pulled 3D platform "${curr.name}" closer to prevent unreachable jump`);
      }
      if (curr.y - prev.y > 3.0) {
        curr.y = prev.y + 2.2;
        repairs.push(`Lowered 3D platform "${curr.name}" height to stay reachable`);
      }
    } else {
      const gapX = curr.x - prev.x - (prev.width + curr.width) * 0.5;
      if (gapX > 160) {
        curr.x = prev.x + (prev.width + curr.width) * 0.5 + 115;
        repairs.push(`Bridged large horizontal gap before "${curr.name}"`);
      }
      if (prev.y - curr.y > 140) {
        curr.y = prev.y - 110;
        repairs.push(`Lowered elevated platform "${curr.name}" to stay within jump reach`);
      }
    }
  }

  // 5. Ensure starter When/Then rules exist
  const rules =
    Array.isArray(inputScene.rules) && inputScene.rules.length > 0
      ? inputScene.rules
      : defaultStarterRules();

  return {
    scene: {
      ...inputScene,
      objects,
      rules,
    },
    repairs,
  };
}
