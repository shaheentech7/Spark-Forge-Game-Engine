import assert from "node:assert/strict";
import test from "node:test";
import {
  ASSET_CATEGORIES,
  EXPANDED_ASSET_CATALOG,
  filterAssetCatalog,
} from "./assetCatalog";
import { recordRecentId, toggleFavoriteId } from "./assetPrefsStore";
import { ASSET_PALETTE, createBlank2DProject, createObjectFromPalette } from "../templates/presets";
import { createRuntimeState, stepSimulation } from "../engine/simulation";
import { MUSIC_LOOP_PATTERNS } from "../engine/audio";
import { extractPlayableGameData } from "../engine/exporter";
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

test("Expanded Asset Catalog has at least 150 unique assets across all 10 categories", () => {
  assert.ok(
    EXPANDED_ASSET_CATALOG.length >= 150,
    `Expected >= 150 assets, got ${EXPANDED_ASSET_CATALOG.length}`,
  );
  assert.equal(ASSET_CATEGORIES.length, 10);

  const ids = new Set<string>();
  for (const item of EXPANDED_ASSET_CATALOG) {
    assert.ok(!ids.has(item.id), `Duplicate asset id: ${item.id}`);
    ids.add(item.id);
    assert.ok(item.label.trim().length > 0, `Asset ${item.id} missing label`);
    assert.ok(item.description.trim().length > 0, `Asset ${item.id} missing description`);
    assert.ok(item.tags.length >= 2, `Asset ${item.id} missing search tags`);
    assert.ok(item.iconGlyph.trim().length > 0, `Asset ${item.id} missing iconGlyph`);
  }

  for (const cat of ASSET_CATEGORIES) {
    const count = EXPANDED_ASSET_CATALOG.filter((a) => a.category === cat.id).length;
    assert.ok(count >= 10, `Category ${cat.id} expected >= 10 assets, got ${count}`);
  }

  const legacyIds = [
    "hero",
    "coin",
    "slime",
    "chaser",
    "platform",
    "mover",
    "spike",
    "shooter",
    "goal",
    "tree",
    "rock",
    "house",
    "car",
    "terrain",
    "water",
    "point_light",
    "spot_light",
    "sphere",
    "crate",
  ];
  for (const legacyId of legacyIds) {
    assert.ok(ids.has(legacyId), `Legacy asset id missing: ${legacyId}`);
  }
});

test("filterAssetCatalog supports category tabs, tag search, favorites, and recent ordering", () => {
  const favs = toggleFavoriteId(toggleFavoriteId([], "coin"), "veh_space_rocket");
  assert.deepEqual(favs, ["veh_space_rocket", "coin"]);
  assert.deepEqual(toggleFavoriteId(favs, "coin"), ["veh_space_rocket"]);

  let recents: string[] = [];
  recents = recordRecentId(recents, "hero");
  recents = recordRecentId(recents, "platform");
  recents = recordRecentId(recents, "hero");
  assert.deepEqual(recents, ["hero", "platform"]);

  const favFiltered = filterAssetCatalog(EXPANDED_ASSET_CATALOG, "favorites", "", favs, recents);
  assert.equal(favFiltered.length, 2);

  const recentFiltered = filterAssetCatalog(EXPANDED_ASSET_CATALOG, "recent", "", favs, recents);
  assert.deepEqual(
    recentFiltered.map((x) => x.id),
    ["hero", "platform"],
  );

  const tagSearch = filterAssetCatalog(EXPANDED_ASSET_CATALOG, "all", "chiptune", favs, recents);
  assert.ok(tagSearch.some((x) => x.id === "music_cyber"));

  const multiTermSearch = filterAssetCatalog(EXPANDED_ASSET_CATALOG, "all", "spring bounce", favs, recents);
  assert.ok(multiTermSearch.some((x) => x.subKind === "spring"));
});

test("All spawnable palette assets build valid 2D and 3D SceneObjects", () => {
  const spawnables = EXPANDED_ASSET_CATALOG.filter((a) => a.actionType === "spawn");
  assert.ok(spawnables.length >= 120);

  for (const item of spawnables) {
    const pal = ASSET_PALETTE.find((p) => p.id === item.id);
    assert.ok(pal, `Missing ASSET_PALETTE entry for ${item.id}`);

    if (item.dimension === "both" || item.dimension === "2d") {
      const obj2d = createObjectFromPalette(pal!, "2d", 100, 200, 0);
      assert.equal(obj2d.name, item.label);
      assert.ok(obj2d.width > 0 && obj2d.height > 0);
    }
    if (item.dimension === "both" || item.dimension === "3d") {
      const obj3d = createObjectFromPalette(pal!, "3d", 2, 0, -2);
      assert.equal(obj3d.name, item.label);
      assert.ok(obj3d.width > 0 && obj3d.height > 0 && obj3d.depth > 0);
    }
  }
});

test("Web Audio music loop patterns include all 5 original loops", () => {
  const expectedLoops = [
    "forest_adventure",
    "cyber_arcade",
    "boss_battle",
    "space_ambient",
    "happy_quest",
  ] as const;
  for (const id of expectedLoops) {
    const pat = MUSIC_LOOP_PATTERNS[id];
    assert.ok(pat, `Missing music pattern: ${id}`);
    assert.ok(pat.leadNotes.length >= 8);
    assert.ok(pat.bassNotes.length >= 8);
    assert.ok(pat.intervalMs > 100);
  }
});

test("Spring, conveyor, checkpoint, and powerups behave properly in simulation", () => {
  const proj = createBlank2DProject("Asset Mechanics");
  // Keep only player and ground floor so test props have unobstructed headroom
  proj.scenes[0].objects = proj.scenes[0].objects.slice(0, 2);

  const springPal = ASSET_PALETTE.find((p) => p.subKind === "spring")!;
  const conveyorPal = ASSET_PALETTE.find((p) => p.subKind === "conveyor_right")!;
  const checkpointPal = ASSET_PALETTE.find((p) => p.subKind === "checkpoint")!;
  const healPal = ASSET_PALETTE.find((p) => p.subKind === "powerup_heal")!;

  const springObj = createObjectFromPalette(springPal, "2d", 160, 400, 0);
  const convObj = createObjectFromPalette(conveyorPal, "2d", 360, 400, 0);
  const cpObj = createObjectFromPalette(checkpointPal, "2d", 520, 380, 0);
  const healObj = createObjectFromPalette(healPal, "2d", 600, 380, 0);

  proj.scenes[0].objects.push(springObj, convObj, cpObj, healObj);
  const state = createRuntimeState(proj);
  const player = state.actors.find((a) => a.behavior === "player")!;

  // 1. Landing on spring launches player upward strongly
  player.x = springObj.x;
  player.y = springObj.y - springObj.height / 2 - player.height / 2 + 2;
  player.vy = 100;
  stepSimulation(state, idleInput, 0.016, proj);
  assert.ok(player.vy < -500, `Expected spring bounce vy < -500, got ${player.vy}`);

  // 2. Standing on conveyor carries player right
  player.x = convObj.x;
  player.y = convObj.y - convObj.height / 2 - player.height / 2 + 2;
  player.vy = 20;
  const beforeConvX = player.x;
  stepSimulation(state, idleInput, 0.016, proj);
  assert.ok(player.x > beforeConvX, "Conveyor right should move player right");

  // 3. Touching checkpoint updates player spawn origin
  player.x = cpObj.x;
  player.y = cpObj.y;
  player.vy = 0;
  stepSimulation(state, idleInput, 0.016, proj);
  assert.equal(player.originX, cpObj.x);

  // 4. Heal powerup restores 1 health when hurt
  state.health = Math.max(1, proj.hud.startHealth - 1);
  const prevHp = state.health;
  player.x = healObj.x;
  player.y = healObj.y;
  stepSimulation(state, idleInput, 0.016, proj);
  assert.equal(state.health, prevHp + 1);
});

test("extractPlayableGameData preserves musicTrack, backdropTheme, and subKind", () => {
  const proj = createBlank2DProject("Export Metadata Test");
  proj.musicTrack = "cyber_arcade";
  proj.scenes[0].backdropTheme = "space";
  const sawPal = ASSET_PALETTE.find((p) => p.shape === "saw")!;
  proj.scenes[0].objects.push(createObjectFromPalette(sawPal, "2d", 320, 300, 0));

  const data = extractPlayableGameData(proj);
  assert.equal(data.musicTrack, "cyber_arcade");
  assert.equal(data.scenes[0].backdropTheme, "space");
  assert.ok(data.scenes[0].objects.some((o) => o.shape === "saw"));
});

test("Action Pack adds >= 200 original retro pixel-art assets, 6-frame soldier costumes, and 8 new music loops", () => {
  const actionPackItems = EXPANDED_ASSET_CATALOG.filter((item) => item.id.startsWith("ap_"));
  assert.ok(
    actionPackItems.length >= 200,
    `Expected >= 200 Action Pack assets, got ${actionPackItems.length}`,
  );
  assert.ok(EXPANDED_ASSET_CATALOG.length >= 450);

  const filteredActionPack = filterAssetCatalog(
    EXPANDED_ASSET_CATALOG,
    "action_pack",
    "",
    [],
    [],
  );
  assert.equal(filteredActionPack.length, actionPackItems.length);

  // Soldier hero gets 6 animation frames + costume2 variant
  const soldierPal = ASSET_PALETTE.find((p) => p.id === "ap_hero_commando")!;
  assert.ok(soldierPal);
  const soldierObj = createObjectFromPalette(soldierPal, "2d", 120, 220, 0);
  assert.ok((soldierObj.costumes?.length ?? 0) >= 6);

  // Boss gets 3 attack phases
  const bossPal = ASSET_PALETTE.find((p) => p.id === "ap_boss_spider")!;
  assert.ok(bossPal);
  const bossObj = createObjectFromPalette(bossPal, "2d", 400, 220, 0);
  assert.equal(bossObj.bossPhases, 3);

  // All 8 Action Pack Web Audio music loops exist
  const actionLoops = [
    "action_assault",
    "jungle_ops",
    "steel_carrier",
    "volcano_siege",
    "desert_convoy",
    "orbit_overdrive",
    "bunker_pulse",
    "boss_overload",
  ] as const;
  for (const loopId of actionLoops) {
    assert.ok(MUSIC_LOOP_PATTERNS[loopId], `Missing Action Pack loop ${loopId}`);
  }
});
