import test from "node:test";
import assert from "node:assert/strict";
import {
  createRuntimeState,
  findControlledPlayer,
  isPlayerControlled,
  pushActorOutOfSolids2D,
  stepSimulation,
} from "./simulation";
import { createBlank2DProject, GAME_TEMPLATES } from "../templates/presets";
import { buildPlayableHtmlExport, extractPlayableGameData, validateImportedProjectJson } from "./exporter";
import { InputState } from "../types/game";

const idleInput: InputState = {
  left: false,
  right: false,
  up: false,
  down: false,
  jumpHeld: false,
  jumpJustPressed: false,
  actionJustPressed: false,
};

test("isPlayerControlled & findControlledPlayer allow any object when controlledByPlayer is true and block when false", () => {
  const proj = createBlank2DProject("Player Control Switch");
  const sc = proj.scenes[0];
  const hero = sc.objects.find((o) => o.behavior === "player")!;
  assert.equal(isPlayerControlled(hero), true);
  assert.equal(findControlledPlayer(sc.objects)?.id, hero.id);

  // Turning controlledByPlayer off makes no player exist
  hero.controlledByPlayer = false;
  assert.equal(isPlayerControlled(hero), false);
  assert.equal(findControlledPlayer(sc.objects), undefined);

  // Assigning controlledByPlayer to a coin/prop makes THAT object controllable
  const coin = sc.objects.find((o) => o.kind === "coin")!;
  coin.controlledByPlayer = true;
  coin.speed = 240;
  assert.equal(findControlledPlayer(sc.objects)?.id, coin.id);

  const rt = createRuntimeState(proj);
  const rtCoin = rt.actors.find((a) => a.id === coin.id)!;
  const startX = rtCoin.x;
  for (let i = 0; i < 15; i++) {
    stepSimulation(rt, { ...idleInput, right: true }, 0.016, proj);
  }
  assert.ok(rtCoin.x > startX + 20, "Prop/coin with controlledByPlayer=true should move with keys");
});

test("pushActorOutOfSolids2D pushes overlapping player out of floor/walls at spawn so they can move", () => {
  const proj = createBlank2DProject("Spawn Stuck Fix");
  const sc = proj.scenes[0];
  const hero = sc.objects.find((o) => o.behavior === "player")!;
  const ground = sc.objects.find((o) => o.name === "Ground Floor")!;
  // Place hero overlapped inside Ground Floor
  hero.x = 200;
  hero.y = ground.y;

  const rt = createRuntimeState(proj);
  const rtHero = rt.actors.find((a) => a.id === hero.id)!;
  assert.ok(rtHero.y < ground.y - ground.height / 2, "Spawned player should be pushed out of overlapping platform");

  const sx = rtHero.x;
  for (let i = 0; i < 20; i++) {
    stepSimulation(rt, { ...idleInput, right: true }, 0.016, proj);
  }
  assert.ok(rtHero.x > sx + 20, "Player should move freely after spawn push-out");
});

test("Player speed of 0 does not silently move and platformer jumps even without key_space rule", () => {
  const proj = createBlank2DProject("Zero Speed & Fallback Jump");
  const sc = proj.scenes[0];
  const hero = sc.objects.find((o) => o.behavior === "player")!;
  hero.speed = 0;
  sc.rules = []; // Delete key_space -> jump rule

  const rt = createRuntimeState(proj);
  const rtHero = rt.actors.find((a) => a.id === hero.id)!;
  const startX = rtHero.x;
  for (let i = 0; i < 20; i++) {
    stepSimulation(rt, { ...idleInput, right: true }, 0.016, proj);
  }
  assert.equal(rtHero.x, startX, "Speed=0 should be respected (no movement)");

  // Jump still works via built-in platformer fallback even with empty rules
  for (let i = 0; i < 20; i++) {
    stepSimulation(rt, idleInput, 0.016, proj);
  }
  assert.equal(rtHero.grounded, true);
  stepSimulation(rt, { ...idleInput, jumpJustPressed: true, jumpHeld: true }, 0.016, proj);
  assert.ok(rtHero.vy < 0, "Expected platformer jump even without When/Then rule");
});

test("Safety Floor catches falling player when true and triggers Game Over when false", () => {
  const projOn = createBlank2DProject("Safety Floor On");
  projOn.scenes[0].objects = projOn.scenes[0].objects.filter((o) => o.behavior === "player");
  projOn.scenes[0].objects[0].y = 440;
  projOn.safetyFloor = true;
  const rtOn = createRuntimeState(projOn);
  for (let i = 0; i < 35; i++) {
    stepSimulation(rtOn, idleInput, 0.02, projOn);
  }
  assert.equal(rtOn.phase, "playing");
  assert.equal(rtOn.actors[0].grounded, true);

  const projOff = createBlank2DProject("Safety Floor Off");
  projOff.hud.startLives = 1;
  projOff.safetyFloor = false;
  projOff.scenes[0].objects = projOff.scenes[0].objects.filter((o) => o.behavior === "player");
  projOff.scenes[0].objects[0].y = 440;
  const rtOff = createRuntimeState(projOff);
  for (let i = 0; i < 50; i++) {
    stepSimulation(rtOff, idleInput, 0.02, projOff);
  }
  assert.equal(rtOff.phase, "gameover");
  assert.ok(rtOff.statusMessage.includes("Safety Floor"));
});

test("All 6 2D templates + blank 2D project move smoothly under keyboard simulation", () => {
  const projects = [
    createBlank2DProject("Blank 2D"),
    ...GAME_TEMPLATES.filter((t) => t.dimension === "2d").map((t) => t.create()),
  ];
  assert.equal(projects.length, 7);

  for (const proj of projects) {
    const rt = createRuntimeState(proj);
    const player = rt.actors.find((a) => a.alive && isPlayerControlled(a));
    assert.ok(player, `Expected controlled player in ${proj.title}`);
    const startX = player.x;
    const startY = player.y;

    for (let i = 0; i < 20; i++) {
      stepSimulation(
        rt,
        proj.mode2d === "topdown"
          ? { ...idleInput, right: true, down: true }
          : { ...idleInput, right: true },
        0.016,
        proj,
      );
    }
    assert.ok(
      Math.hypot(player.x - startX, player.y - startY) > 10,
      `Expected player in "${proj.title}" (${proj.mode2d}) to move`,
    );
  }
});

test("Exported HTML includes controlledByPlayer, safetyFloor, pushPlayerOutOfSolids, and title-screen movement start", () => {
  const proj = createBlank2DProject("Export Sync Test");
  proj.safetyFloor = false;
  const coin = proj.scenes[0].objects.find((o) => o.kind === "coin")!;
  coin.controlledByPlayer = true;

  const data = extractPlayableGameData(proj);
  assert.equal(data.safetyFloor, false);
  assert.equal(data.scenes[0].objects.find((o) => o.id === coin.id)?.controlledByPlayer, true);

  const html = buildPlayableHtmlExport(proj);
  assert.ok(html.includes("isPlayerActor"));
  assert.ok(html.includes("pushPlayerOutOfSolids"));
  assert.ok(html.includes("Click the game once to use the keyboard"));
  assert.ok(html.includes('"ArrowRight"'));

  const reimported = validateImportedProjectJson(JSON.stringify(proj));
  assert.equal(reimported.ok, true);
  if (reimported.ok) {
    assert.equal(reimported.project.safetyFloor, false);
  }
});
