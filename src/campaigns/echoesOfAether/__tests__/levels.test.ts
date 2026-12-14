import test from "node:test";
import assert from "node:assert/strict";
import { AETHER_ENEMY_CATALOG, AETHER_WORLDS, ECHOES_OF_AETHER_LEVELS } from "../levels";
import { validateLevelJumpReachability } from "../engine3d";
import {
  AETHER_SHOP_ITEMS,
  AETHER_SKILLS,
  defaultAetherSaveContainer,
  purchaseAetherShopItem,
  recordAetherLevelCompletion,
  unlockAetherSkill,
} from "../progressStore";
import { convertEchoesOfAetherToSparkProject } from "../converter";

test("Echoes of Aether defines 5 worlds, 12 enemy types, 5 bosses, and 30 stages", () => {
  assert.equal(AETHER_WORLDS.length, 5);
  assert.ok(AETHER_ENEMY_CATALOG.length >= 12);
  assert.equal(ECHOES_OF_AETHER_LEVELS.length, 30);

  for (const world of AETHER_WORLDS) {
    const worldLevels = ECHOES_OF_AETHER_LEVELS.filter((l) => l.worldId === world.id);
    assert.equal(worldLevels.length, 6, `World ${world.id} should have 6 stages`);
    const bossLevel = worldLevels.find((l) => l.isBoss);
    assert.ok(bossLevel, `World ${world.id} missing stage 6 boss arena`);
  }
});

test("Every Echoes of Aether level passes jump reachability & portal verification", () => {
  for (const lvl of ECHOES_OF_AETHER_LEVELS) {
    const check = validateLevelJumpReachability(lvl);
    assert.ok(
      check.reachable,
      `Level ${lvl.globalIndex} (${lvl.name}) failed reachability: visited ${check.visitedPlatforms}/${check.totalPlatforms}`,
    );
  }
});

test("Echoes of Aether RPG progression, skill tree prerequisites, shop, and SparkProject converter work cleanly", () => {
  let save = defaultAetherSaveContainer();
  save = recordAetherLevelCompletion(save, "w1_1", 1, 3, 3, 50, 90, 42);
  const slot = save.slots.slot_1;
  assert.equal(slot.unlockedGlobalLevel, 2);
  assert.ok(slot.heroLevel >= 2);
  assert.equal(slot.totalRelics, 3);
  assert.ok(slot.achievements.includes("relic_hunter"));

  // Tier 2 without tier 1 fails
  const tier2Blocked = unlockAetherSkill(save, "blade_2");
  assert.equal(tier2Blocked.ok, false);

  const tier1Ok = unlockAetherSkill(save, "blade_1");
  assert.equal(tier1Ok.ok, true);
  assert.ok(tier1Ok.container.slots.slot_1.unlockedSkills.includes("blade_1"));

  const affordableItem = AETHER_SHOP_ITEMS.find((i) => i.costCoins > 0 && i.costCoins <= 50);
  assert.ok(affordableItem);
  const bought = purchaseAetherShopItem(tier1Ok.container, affordableItem.id);
  assert.equal(bought.ok, true);
  assert.ok(AETHER_SKILLS.length >= 9);

  const project = convertEchoesOfAetherToSparkProject();
  assert.equal(project.dimension, "3d");
  assert.equal(project.scenes.length, 10);
});
