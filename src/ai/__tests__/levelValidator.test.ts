import test from "node:test";
import assert from "node:assert/strict";
import { validateAndRepairLevel } from "../levelValidator";
import { GameScene } from "../../types/game";

function makeEmptyScene(): GameScene {
  return {
    id: "test_scene",
    name: "Test",
    objects: [],
    tiles: [],
    rules: [],
    dialogues: [],
    customScript: "",
    backgroundColor: "#0f172a",
    skyColor: "#38bdf8",
    fogEnabled: false,
    fogColor: "#bae6fd",
    fogDensity: 0.015,
    lightingPreset: "daylight",
  };
}

test("validateAndRepairLevel inserts missing player, starting ground, goal, and starter rules", () => {
  const empty = makeEmptyScene();
  const { scene, repairs } = validateAndRepairLevel(empty, "3d");
  assert.ok(scene.objects.some((o) => o.kind === "player" && o.controlledByPlayer));
  assert.ok(scene.objects.some((o) => o.kind === "platform"));
  assert.ok(scene.objects.some((o) => o.kind === "goal"));
  assert.ok(scene.rules.length > 0);
  assert.ok(repairs.length >= 3);
});

test("validateAndRepairLevel closes oversized 2D platform gaps so levels stay completable", () => {
  const broken = makeEmptyScene();
  broken.objects = [
    {
      id: "p1",
      name: "Start",
      kind: "platform",
      shape: "box",
      x: 150,
      y: 420,
      z: 0,
      width: 140,
      height: 36,
      depth: 1,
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
    },
    {
      id: "p2",
      name: "Far Ledge",
      kind: "platform",
      shape: "box",
      x: 900,
      y: 120,
      z: 0,
      width: 140,
      height: 36,
      depth: 1,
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
    },
  ];
  const { scene, repairs } = validateAndRepairLevel(broken, "2d");
  const platforms = scene.objects.filter((o) => o.kind === "platform").sort((a, b) => a.x - b.x);
  const gap = platforms[1].x - platforms[0].x - (platforms[0].width + platforms[1].width) * 0.5;
  assert.ok(gap <= 160, `Expected repaired gap <= 160, got ${gap}`);
  assert.ok(repairs.some((r) => r.includes("gap") || r.includes("Lowered")));
});
