import test from "node:test";
import assert from "node:assert/strict";
import { EXPANDED_ASSET_CATALOG } from "../assetCatalog";
import {
  ASSET_COLLECTIONS,
  buildSubCategoryTree,
  getContextSuggestions,
  getSimilarAndCompanionAssets,
  smartSearchAssets,
} from "../assetSmartSearch";

test("EXPANDED_ASSET_CATALOG contains at least 700 unique original assets", () => {
  assert.ok(
    EXPANDED_ASSET_CATALOG.length >= 700,
    `Expected >= 700 assets, got ${EXPANDED_ASSET_CATALOG.length}`,
  );
  const ids = new Set(EXPANDED_ASSET_CATALOG.map((a) => a.id));
  assert.equal(ids.size, EXPANDED_ASSET_CATALOG.length, "Duplicate asset ids detected");
});

test("smartSearchAssets supports natural language, synonyms, and typo tolerance", () => {
  const castleResults = smartSearchAssets(EXPANDED_ASSET_CATALOG, {
    category: "all",
    query: "medieval castle props",
    favoriteIds: [],
    recentIds: [],
  });
  assert.ok(castleResults.length > 0, "Expected results for 'medieval castle props'");

  // Typo tolerance: "knigth" -> knight
  const typoResults = smartSearchAssets(EXPANDED_ASSET_CATALOG, {
    category: "all",
    query: "knigth",
    favoriteIds: [],
    recentIds: [],
  });
  assert.ok(
    typoResults.some((a) => a.label.toLowerCase().includes("knight")),
    "Expected typo-tolerant search to find knight assets",
  );
});

test("ASSET_COLLECTIONS, subcategory trees, and companion suggestions resolve valid catalog assets", () => {
  const idSet = new Set(EXPANDED_ASSET_CATALOG.map((a) => a.id));
  assert.ok(ASSET_COLLECTIONS.length >= 6);
  for (const col of ASSET_COLLECTIONS) {
    assert.ok(col.assetIds.length >= 4, `Collection ${col.id} has too few items`);
    for (const id of col.assetIds) {
      assert.ok(idSet.has(id), `Collection ${col.id} references missing asset ${id}`);
    }
  }

  const tree = buildSubCategoryTree(EXPANDED_ASSET_CATALOG);
  assert.ok(Object.keys(tree).length >= 6);

  const suggestions = getContextSuggestions([], EXPANDED_ASSET_CATALOG);
  assert.equal(suggestions.length, 6);

  const sample = EXPANDED_ASSET_CATALOG[0];
  const companions = getSimilarAndCompanionAssets(sample, EXPANDED_ASSET_CATALOG);
  assert.ok(companions.similar.length > 0);
});
