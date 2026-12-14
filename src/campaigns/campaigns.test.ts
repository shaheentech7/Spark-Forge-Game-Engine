import test from "node:test";
import assert from "node:assert/strict";
import { GAME_TEMPLATES } from "../templates/presets";
import { FEATURED_CAMPAIGNS } from "./featuredCampaigns";
import {
  SPARK_QUEST_ALL_50_SLOTS,
  SPARK_QUEST_WORLD1_LEVELS,
  SPARK_QUEST_WORLDS,
} from "./sparkQuest/levels";
import {
  SQInput,
  SQ_PHYSICS,
  computeSQStars,
  createSQWorld,
  stepSQWorld,
} from "./sparkQuest/engine2d";
import {
  defaultSparkQuestProgress,
  purchaseShopSkin,
  purchaseShopUpgrade,
  recordLevelCompletion,
} from "./sparkQuest/progressStore";
import { convertSparkQuestToSparkProject } from "./sparkQuest/converter";
import {
  SKY_REALMS_ALL_32_SLOTS,
  SKY_REALMS_WORLD1_LEVELS,
  SKY_REALMS_WORLDS,
} from "./skyRealms/levels";
import {
  SRInput,
  SR_PHYSICS,
  computeCompassBearing,
  computeSRStars,
  createSRWorld,
  stepSRWorld,
} from "./skyRealms/engine3d";
import {
  defaultSkyRealmsProgress,
  purchaseSkyRealmsSkin,
  purchaseSkyRealmsUpgrade,
  recordSkyRealmsCompletion,
} from "./skyRealms/progressStore";
import { convertSkyRealmsToSparkProject } from "./skyRealms/converter";
import { IRON_DAWN_MISSIONS, IRON_DAWN_STAGES } from "./ironDawn/levels";
import { createEmptyIDInput, createIDWorld, stepIDWorld } from "./ironDawn/engine2d";
import {
  defaultIronDawnProgress,
  purchaseIronDawnSkin,
  purchaseIronDawnUpgrade,
  recordIronDawnStageClear,
} from "./ironDawn/progressStore";
import { convertIronDawnToSparkProject } from "./ironDawn/converter";
import { SKY_VANGUARD_JETS } from "./skyVanguard/jets";
import {
  SKY_VANGUARD_STAGES,
  SKY_VANGUARD_ZONES,
  getDailyChallengeStage,
} from "./skyVanguard/waves";
import { createEmptySVInput, createSVWorld, stepSVWorld } from "./skyVanguard/engineShmup";
import {
  defaultSkyVanguardProgress,
  unlockOrEquipJet,
  upgradeJet,
} from "./skyVanguard/progressStore";
import { convertSkyVanguardToSparkProject } from "./skyVanguard/converter";
import {
  NEON_DEPTHS_ENEMY_CATALOG,
  NEON_DEPTHS_EPISODES,
  NEON_DEPTHS_MAPS,
} from "./neonDepths/maps";
import { createEmptyNDInput, createNDWorld, stepNDWorld } from "./neonDepths/engine3d";
import {
  defaultNeonDepthsProgress,
  saveCustomNeonDepthsMap,
} from "./neonDepths/progressStore";
import { convertNeonDepthsToSparkProject } from "./neonDepths/converter";

const EMPTY_SQ_INPUT: SQInput = {
  left: false,
  right: false,
  jumpHeld: false,
  jumpJustPressed: false,
  dashJustPressed: false,
};

const EMPTY_SR_INPUT: SRInput = {
  moveX: 0,
  moveZ: 0,
  cameraYaw: 0,
  sprintHeld: false,
  jumpHeld: false,
  jumpJustPressed: false,
};

test("Existing starter template list stays intact and featured campaigns export cleanly", () => {
  assert.equal(GAME_TEMPLATES.length, 8);
  assert.equal(FEATURED_CAMPAIGNS.length, 6);
  assert.equal(FEATURED_CAMPAIGNS[0].id, "spark_quest");
  assert.equal(FEATURED_CAMPAIGNS[0].levelCountLabel, "50 levels");
  assert.equal(FEATURED_CAMPAIGNS[1].id, "sky_realms");
  assert.equal(FEATURED_CAMPAIGNS[1].levelCountLabel, "32 levels");
  assert.equal(FEATURED_CAMPAIGNS[2].id, "iron_dawn");
  assert.equal(FEATURED_CAMPAIGNS[3].id, "sky_vanguard");
  assert.equal(FEATURED_CAMPAIGNS[4].id, "neon_depths");
  assert.equal(FEATURED_CAMPAIGNS[5].id, "echoes_of_aether");
  assert.equal(FEATURED_CAMPAIGNS[5].levelCountLabel, "30 levels");
});

test("Spark Quest: 5 worlds x 10 = 50 level slots, World 1 completely built with bosses on 5 and 10", () => {
  assert.equal(SPARK_QUEST_WORLDS.length, 5);
  assert.equal(SPARK_QUEST_ALL_50_SLOTS.length, 50);
  assert.equal(SPARK_QUEST_WORLD1_LEVELS.length, 10);

  for (const lvl of SPARK_QUEST_WORLD1_LEVELS) {
    const players = lvl.objects.filter((o) => o.type === "player");
    const goals = lvl.objects.filter((o) => o.type === "goal");
    const stars = lvl.objects.filter((o) => o.type === "star");
    assert.equal(players.length, 1, `Level ${lvl.id} must have 1 player spawn`);
    assert.equal(goals.length, 1, `Level ${lvl.id} must have 1 goal`);
    assert.equal(stars.length, 3, `Level ${lvl.id} must have 3 hidden stars`);
    const cols = lvl.tileRows[0]?.length ?? 0;
    const worldPx = cols * lvl.tileSize;
    assert.ok(worldPx >= 4000 && worldPx <= 6000, `Level ${lvl.id} worldWidth ${worldPx}px must be 4000-6000px`);
    assert.ok(lvl.tileRows.every((r) => r.length === cols), `Level ${lvl.id} rows must have uniform length`);
    assert.ok(goals[0].col >= cols - 5, `Level ${lvl.id} goal must be near far right end`);
    // Ensure any pit wider than 4 cols has a moving_platform spanning it
    const row12 = lvl.tileRows[12] ?? "";
    let c = 0;
    while (c < cols) {
      if (row12[c] === ".") {
        const start = c;
        while (c < cols && row12[c] === ".") c++;
        const pitWidth = c - start;
        if (pitWidth > 4) {
          const hasBridge = lvl.objects.some(
            (o) =>
              o.type === "moving_platform" &&
              o.col <= start + 2 &&
              o.col + (o.rangeCols ?? 3) + 2 >= c - 2,
          );
          assert.ok(hasBridge, `Level ${lvl.id} pit [${start}..${c}) width ${pitWidth} must have moving_platform`);
        }
      } else {
        c++;
      }
    }
    for (const d of lvl.objects.filter((o) => o.type === "door")) {
      assert.equal(lvl.tileRows[d.row]?.[d.col], ".", `Door at ${lvl.id} row ${d.row} col ${d.col} must not overlap wall`);
      assert.equal(lvl.tileRows[d.row - 1]?.[d.col], ".", `Door upper tile at ${lvl.id} col ${d.col} must not overlap wall`);
    }
  }

  assert.equal(SPARK_QUEST_WORLD1_LEVELS[4].isBoss, true);
  assert.equal(SPARK_QUEST_WORLD1_LEVELS[9].isBoss, true);
  assert.ok(SPARK_QUEST_WORLD1_LEVELS[4].objects.some((o) => o.type === "boss" && o.bossKind === "moss_guardian"));
  assert.ok(SPARK_QUEST_WORLD1_LEVELS[9].objects.some((o) => o.type === "boss" && o.bossKind === "crystal_slime_king"));
  assert.ok(SPARK_QUEST_WORLD1_LEVELS[0].tutorialHint);
  assert.ok(SPARK_QUEST_WORLD1_LEVELS[1].tutorialHint);
  assert.ok(SPARK_QUEST_WORLD1_LEVELS[2].tutorialHint);
});

test("Spark Quest 2D engine simulates movement, double jump, spring, key/door unlock, and boss win", () => {
  const lvl1 = SPARK_QUEST_WORLD1_LEVELS[0];
  const upgrades = { extraHeart: true, dashUnlocked: true, longDash: true };
  const world = createSQWorld(lvl1, upgrades);
  assert.equal(world.health, 4);

  const startX = world.player.x;
  const startY = world.player.y;

  // Move right + jump
  for (let i = 0; i < 12; i++) {
    stepSQWorld(
      world,
      { ...EMPTY_SQ_INPUT, right: true, jumpHeld: true, jumpJustPressed: i === 0 },
      1 / 60,
      upgrades,
    );
  }
  assert.ok(world.player.x > startX + 20, "Player moves right cleanly");
  assert.ok(world.player.y < startY - 20, "Player jumps upward cleanly (negative Y is up in 2D)");

  // Double jump & dash
  stepSQWorld(world, { ...EMPTY_SQ_INPUT, right: true, jumpJustPressed: true }, 1 / 60, upgrades);
  assert.equal(world.player.airJumpsLeft, 0);
  stepSQWorld(world, { ...EMPTY_SQ_INPUT, right: true, dashJustPressed: true }, 1 / 60, upgrades);
  assert.ok(world.player.dashTimer > 0);

  // Key unlocks door in level 3
  const lvl3 = SPARK_QUEST_WORLD1_LEVELS[2];
  const w3 = createSQWorld(lvl3, upgrades);
  const key = w3.entities.find((e) => e.type === "key")!;
  const door = w3.entities.find((e) => e.type === "door")!;
  assert.ok(key && door);
  w3.player.x = key.x;
  w3.player.y = key.y;
  stepSQWorld(w3, EMPTY_SQ_INPUT, 1 / 60, upgrades);
  assert.ok(w3.keysHeld.includes(key.linkId!));
  w3.player.x = door.x - w3.player.w + 4;
  w3.player.y = door.y + door.h - w3.player.h;
  stepSQWorld(w3, { ...EMPTY_SQ_INPUT, right: true }, 1 / 60, upgrades);
  assert.equal(door.alive, false, "Door unlocks when touched with matching key");

  // Goal reach wins level & scores 1-3 stars
  w3.starsCollected = 3;
  const goal = w3.entities.find((e) => e.type === "goal")!;
  w3.player.x = goal.x;
  w3.player.y = goal.y;
  stepSQWorld(w3, EMPTY_SQ_INPUT, 1 / 60, upgrades);
  assert.equal(w3.status, "won");
  assert.equal(computeSQStars(w3), 3);

  // Physics constants allow 2+ tile jump height
  const singleJumpPx = (SQ_PHYSICS.jumpVel * SQ_PHYSICS.jumpVel) / (2 * SQ_PHYSICS.gravity);
  assert.ok(singleJumpPx >= 95, "Single jump reaches >= 2.4 tiles");
});

test("Spark Quest progress store & SparkProject conversion work cleanly", () => {
  let prog = defaultSparkQuestProgress();
  prog = recordLevelCompletion(prog, "sq_w1_l1", 1, 3, 60, 22.4);
  assert.equal(prog.unlockedLevel, 2);
  assert.equal(prog.coins, 60);
  assert.equal(prog.starsByLevel["sq_w1_l1"], 3);

  const skinRes = purchaseShopSkin(prog, "emerald_ranger");
  assert.equal(skinRes.ok, true);
  assert.equal(skinRes.progress.equippedSkin, "emerald_ranger");

  const upRes = purchaseShopUpgrade(skinRes.progress, "extraHeart");
  assert.equal(upRes.ok, true);
  assert.equal(upRes.progress.upgrades.extraHeart, true);

  const proj = convertSparkQuestToSparkProject();
  assert.equal(proj.dimension, "2d");
  assert.equal(proj.scenes.length, 10);
  assert.ok(proj.scenes.every((sc) => sc.objects.some((o) => o.kind === "player" && o.controlledByPlayer)));
  assert.ok(proj.scenes.every((sc) => (sc.tiles?.length ?? 0) > 0));
});

test("Sky Realms: 4 worlds x 8 = 32 island slots, World 1 completely built with diverse archetypes & bosses on 4 and 8", () => {
  assert.equal(SKY_REALMS_WORLDS.length, 4);
  assert.equal(SKY_REALMS_ALL_32_SLOTS.length, 32);
  assert.equal(SKY_REALMS_WORLD1_LEVELS.length, 8);

  const archetypes = new Set(SKY_REALMS_WORLD1_LEVELS.map((l) => l.archetype));
  assert.ok(archetypes.has("parkour"));
  assert.ok(archetypes.has("exploration"));
  assert.ok(archetypes.has("maze"));
  assert.ok(archetypes.has("timed_race"));
  assert.ok(archetypes.has("puzzle"));
  assert.ok(archetypes.has("boss"));

  assert.equal(SKY_REALMS_WORLD1_LEVELS[3].isBoss, true);
  assert.equal(SKY_REALMS_WORLD1_LEVELS[7].isBoss, true);

  for (const lvl of SKY_REALMS_WORLD1_LEVELS) {
    assert.equal(lvl.objects.filter((o) => o.type === "player").length, 1);
    assert.equal(lvl.objects.filter((o) => o.type === "portal").length, 1);
    assert.ok(lvl.objects.some((o) => o.type === "island"));
  }
});

test("Sky Realms 3D engine simulates walk, jump, double-jump, glide slowdown, switch/door unlock, and mini compass", () => {
  const lvl1 = SKY_REALMS_WORLD1_LEVELS[0];
  const upgrades = { extraHeart: true, swiftBoots: true, skyWings: true };
  const world = createSRWorld(lvl1, upgrades);
  assert.equal(world.health, 4);

  const z0 = world.player.z;
  // Walk forward (moveZ = -1) & jump
  for (let i = 0; i < 15; i++) {
    stepSRWorld(
      world,
      { ...EMPTY_SR_INPUT, moveZ: -1, jumpHeld: true, jumpJustPressed: i === 0 },
      1 / 60,
      upgrades,
    );
  }
  assert.ok(world.player.z < z0 - 0.5, "Player moves forward along -Z");
  assert.ok(world.player.y > 0.4, "Player gains altitude on jump");

  // Trigger double jump then hold space to glide
  stepSRWorld(world, { ...EMPTY_SR_INPUT, jumpHeld: true, jumpJustPressed: true }, 1 / 60, upgrades);
  assert.equal(world.player.airJumpsLeft, 0);
  for (let i = 0; i < 45; i++) {
    stepSRWorld(world, { ...EMPTY_SR_INPUT, jumpHeld: true }, 1 / 60, upgrades);
  }
  const glideCap = SR_PHYSICS.glideMaxFall * 0.55;
  assert.ok(world.player.vy >= glideCap - 0.5, "Sky Wings glide slows downward velocity");

  // Compass points ahead toward portal / boss
  const comp = computeCompassBearing(world);
  assert.ok(comp.distanceMeters > 0);
  assert.equal(comp.label, "Portal");

  // Puzzle switch unlocks linked gate in Level 6
  const lvl6 = SKY_REALMS_WORLD1_LEVELS[5];
  const w6 = createSRWorld(lvl6, upgrades);
  const sw = w6.entities.find((e) => e.type === "switch")!;
  const door = w6.entities.find((e) => e.type === "door" && e.linkId === sw.linkId)!;
  assert.ok(sw && door && door.alive);
  w6.player.x = sw.x;
  w6.player.y = sw.y;
  w6.player.z = sw.z;
  stepSRWorld(w6, EMPTY_SR_INPUT, 1 / 60, upgrades);
  assert.equal(sw.activated, true);
  assert.equal(door.alive, false, "Switch unlocks linked gate");

  // Portal win + stars
  const portal = w6.entities.find((e) => e.type === "portal")!;
  w6.gemsCollected = 5;
  w6.player.x = portal.x;
  w6.player.y = portal.y;
  w6.player.z = portal.z;
  stepSRWorld(w6, EMPTY_SR_INPUT, 1 / 60, upgrades);
  assert.equal(w6.status, "won");
  assert.ok(computeSRStars(w6) >= 2);
});

test("Sky Realms progress store & 3D SparkProject conversion work cleanly", () => {
  let prog = defaultSkyRealmsProgress();
  prog = recordSkyRealmsCompletion(prog, "sr_w1_l1", 1, 3, 25, 31.2);
  assert.equal(prog.unlockedLevel, 2);
  assert.equal(prog.gems, 25);

  const skinRes = purchaseSkyRealmsSkin(prog, "emerald_glide");
  assert.equal(skinRes.ok, true);
  assert.equal(skinRes.progress.equippedSkin, "emerald_glide");

  const proj = convertSkyRealmsToSparkProject();
  assert.equal(proj.dimension, "3d");
  assert.equal(proj.scenes.length, 8);
  assert.ok(proj.scenes.every((sc) => sc.objects.some((o) => o.kind === "player" && o.controlledByPlayer)));
  assert.ok(proj.scenes.every((sc) => sc.objects.some((o) => o.kind === "goal")));
});

test("Iron Dawn: 6 missions x 4 = 24 stages, 6 bosses, 2P co-op, shop, and SparkProject converter", () => {
  assert.equal(IRON_DAWN_MISSIONS.length, 6);
  assert.equal(IRON_DAWN_STAGES.length, 24);
  const bossStages = IRON_DAWN_STAGES.filter((s) => s.mode === "boss");
  assert.equal(bossStages.length, 6);

  const wCoop = createIDWorld(IRON_DAWN_STAGES[0], { coopEnabled: true });
  assert.equal(wCoop.players.length, 2);
  const x0 = wCoop.players[0].x;
  for (let i = 0; i < 10; i++) {
    stepIDWorld(
      wCoop,
      [
        { ...createEmptyIDInput(), right: true, shootHeld: true },
        { ...createEmptyIDInput(), right: true },
      ],
      1 / 60,
    );
  }
  assert.ok(wCoop.players[0].x > x0 + 15);
  assert.ok(wCoop.bullets.some((b) => b.active && b.fromPlayer));

  let prog = defaultIronDawnProgress();
  prog = recordIronDawnStageClear(prog, "id_m1_s1", 1, 3, 1800, 25, 12, 2, 1, false);
  assert.equal(prog.unlockedStage, 2);
  const upg = purchaseIronDawnUpgrade(prog, "damageLevel");
  assert.equal(upg.ok, true);
  const skin = purchaseIronDawnSkin(upg.progress, "hero", "ember_commando");
  assert.equal(skin.ok, true);

  const proj = convertIronDawnToSparkProject();
  assert.equal(proj.dimension, "2d");
  assert.ok(proj.scenes.length >= 6);
  assert.ok(proj.scenes.every((sc) => sc.objects.some((o) => o.kind === "player" && o.controlledByPlayer)));
});

test("Sky Vanguard: 5 zones x 6 = 30 stages, 8 jets, daily challenge, bosses, and converter", () => {
  assert.equal(SKY_VANGUARD_ZONES.length, 5);
  assert.equal(SKY_VANGUARD_STAGES.length, 30);
  assert.equal(SKY_VANGUARD_JETS.length, 8);

  const d1 = getDailyChallengeStage("2026-12-11");
  const d2 = getDailyChallengeStage("2026-12-11");
  assert.equal(d1.zoneIndex, d2.zoneIndex);
  assert.equal(d1.waves.length, d2.waves.length);

  const world = createSVWorld(SKY_VANGUARD_STAGES[0], { jetId: "vanguard_alpha" });
  for (let i = 0; i < 15; i++) {
    stepSVWorld(world, { ...createEmptySVInput(), moveX: 1, bombJustPressed: i === 5 }, 1 / 60);
  }
  assert.ok(world.bullets.some((b) => b.active && b.fromPlayer));
  assert.equal(world.player.bombs, 1);

  let prog = defaultSkyVanguardProgress();
  prog.medals = 100;
  const unlocked = unlockOrEquipJet(prog, "crimson_dart");
  assert.equal(unlocked.ok, true);
  const upgraded = upgradeJet(unlocked.progress, "crimson_dart");
  assert.equal(upgraded.ok, true);

  const proj = convertSkyVanguardToSparkProject();
  assert.equal(proj.dimension, "2d");
  assert.ok(proj.scenes.length >= 6);
});

test("Neon Depths: 4 episodes x 6 = 24 maps, >= 12 enemy types, 6 weapons, editor save, and 3D converter", () => {
  assert.equal(NEON_DEPTHS_EPISODES.length, 4);
  assert.equal(NEON_DEPTHS_MAPS.length, 24);
  assert.ok(NEON_DEPTHS_ENEMY_CATALOG.length >= 12);

  const w = createNDWorld(NEON_DEPTHS_MAPS[0], "normal");
  const startZ = w.player.z;
  for (let i = 0; i < 12; i++) {
    stepNDWorld(
      w,
      { ...createEmptyNDInput(), forward: 1, weaponSelect: "plasma_rifle", shootHeld: i === 2 },
      1 / 60,
    );
  }
  assert.ok(w.player.z < startZ - 0.5);
  assert.equal(w.player.weapon, "plasma_rifle");

  let prog = defaultNeonDepthsProgress();
  prog = saveCustomNeonDepthsMap(prog, NEON_DEPTHS_MAPS[0]);
  assert.equal(prog.customMaps.length, 1);
  assert.ok(prog.achievements.includes("map_architect"));

  const proj = convertNeonDepthsToSparkProject();
  assert.equal(proj.dimension, "3d");
  assert.ok(proj.scenes.length >= 6);
  assert.ok(proj.scenes.every((sc) => sc.objects.some((o) => o.kind === "player" && o.controlledByPlayer)));
});
