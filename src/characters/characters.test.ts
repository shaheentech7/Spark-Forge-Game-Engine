import assert from "node:assert/strict";
import test from "node:test";
import {
  CHARACTER_CATEGORIES,
  CHARACTER_LIBRARY,
  createSceneObjectFromCharacter,
} from "./libraryData";
import {
  commitPaintDoc,
  createEmptyPaintDocument,
  createPaintHistory,
  deletePaintElements,
  flipPaintElements,
  groupPaintElements,
  movePaintLayer,
  paintDocumentToSvgMarkup,
  redoPaintHistory,
  undoPaintHistory,
  ungroupPaintElements,
} from "./paintModel";
import {
  deleteCustomCharacter,
  getImportedAsset,
  listCustomCharacters,
  saveCustomCharacter,
  saveImportedAsset,
} from "./characterStore";
import { createRuntimeState, resolveCostumeIndex, stepSimulation } from "../engine/simulation";
import { createBlank2DProject } from "../templates/presets";
import { buildPlayableHtmlExport } from "../engine/exporter";

test("Character Library contains at least 30 original characters across all 7 categories", () => {
  assert.ok(CHARACTER_LIBRARY.length >= 30, `Expected >= 30 characters, got ${CHARACTER_LIBRARY.length}`);
  assert.equal(CHARACTER_CATEGORIES.length, 7);

  for (const cat of CHARACTER_CATEGORIES) {
    const count = CHARACTER_LIBRARY.filter((c) => c.category === cat.id).length;
    assert.ok(count >= 4, `Expected >= 4 characters in category ${cat.id}, got ${count}`);
  }

  for (const char of CHARACTER_LIBRARY) {
    assert.ok(char.costumes.length >= 2, `Character ${char.id} should have multiple costumes`);
    assert.ok(char.costumes[0].svgMarkup?.includes("<svg"), `Character ${char.id} missing inline SVG`);
    assert.ok(char.character3D && char.character3D.bodyColor, `Character ${char.id} missing 3D config`);
  }
});

test("createSceneObjectFromCharacter creates valid 2D and 3D scene objects", () => {
  const knight = CHARACTER_LIBRARY.find((c) => c.id === "hero_aegis_knight")!;
  const obj2d = createSceneObjectFromCharacter(knight, "2d", 120, 240, 0);
  const obj3d = createSceneObjectFromCharacter(knight, "3d", 2, 0, -3);

  assert.equal(obj2d.name, "Aegis Knight");
  assert.equal(obj2d.costumes?.length, 2);
  assert.equal(obj2d.activeCostumeIndex, 0);
  assert.equal(obj2d.x, 120);
  assert.equal(obj2d.y, 240);

  assert.equal(obj3d.character3D?.hat, "helmet");
  assert.equal(obj3d.character3D?.cape, true);
  assert.equal(obj3d.z, -3);
});

test("Paint editor model supports undo/redo, group/ungroup, layering, flip, delete, and SVG export", () => {
  let doc = createEmptyPaintDocument();
  doc.elements.push(
    {
      id: "r1",
      type: "rect",
      x: 20,
      y: 30,
      width: 40,
      height: 50,
      fillColor: "#38bdf8",
      outlineColor: "#0f172a",
      outlineWidth: 3,
    },
    {
      id: "c1",
      type: "circle",
      cx: 120,
      cy: 120,
      rx: 25,
      ry: 25,
      fillColor: "#f59e0b",
      outlineColor: "#0f172a",
      outlineWidth: 2,
    },
  );

  let hist = createPaintHistory(doc);
  const grouped = groupPaintElements(hist.present, ["r1", "c1"], "g1");
  hist = commitPaintDoc(hist, grouped);
  assert.equal(hist.present.elements[0].groupId, "g1");
  assert.equal(hist.present.elements[1].groupId, "g1");

  const movedBack = movePaintLayer(hist.present, ["c1"], "back");
  assert.equal(movedBack.elements[0].id, "c1");
  const movedFront = movePaintLayer(movedBack, ["c1"], "front");
  assert.equal(movedFront.elements[1].id, "c1");

  const flipped = flipPaintElements(movedFront, ["r1", "c1"], "horizontal");
  const flippedRect = flipped.elements.find((e) => e.id === "r1");
  assert.notEqual(flippedRect?.type === "rect" ? flippedRect.x : 0, 20);

  hist = commitPaintDoc(hist, flipped);
  const undone = undoPaintHistory(hist);
  assert.equal(undone.present.elements[0].type === "rect" ? undone.present.elements[0].x : 0, 20);
  const redone = redoPaintHistory(undone);
  assert.equal(redone.present.elements[0].id, "r1");

  const ungrouped = ungroupPaintElements(hist.present, ["r1", "c1"]);
  assert.equal(ungrouped.elements[0].groupId, undefined);

  const svg = paintDocumentToSvgMarkup(hist.present);
  assert.ok(svg.startsWith("<svg"));
  assert.ok(svg.includes("<rect"));
  assert.ok(svg.includes("<ellipse"));

  const afterDel = deletePaintElements(ungrouped, ["r1"]);
  assert.equal(afterDel.elements.length, 1);
});

test("When/Then logic switch_costume switches activeCostumeIndex in simulation and HTML export", () => {
  const proj = createBlank2DProject("Costume Test");
  const ranger = CHARACTER_LIBRARY[0];
  const playerObj = createSceneObjectFromCharacter(ranger, "2d", 120, 300, 0);
  proj.scenes[0].objects = [playerObj];
  proj.scenes[0].rules = [
    {
      id: "rule_cos",
      enabled: true,
      when: "key_e",
      then: "switch_costume",
      param: "costume2",
      sound: "none",
      particles: "none",
    },
  ];

  assert.equal(resolveCostumeIndex(playerObj.costumes, "costume2", 0), 1);
  assert.equal(resolveCostumeIndex(playerObj.costumes, "next", 1), 0);

  const rt = createRuntimeState(proj);
  const playerActor = rt.actors.find((a) => a.id === playerObj.id)!;
  assert.equal(playerActor.activeCostumeIndex, 0);

  stepSimulation(
    rt,
    {
      left: false,
      right: false,
      up: false,
      down: false,
      jumpHeld: false,
      jumpJustPressed: false,
      actionJustPressed: true,
    },
    0.016,
    proj,
  );

  assert.equal(playerActor.activeCostumeIndex, 1);

  const html = buildPlayableHtmlExport(proj);
  assert.ok(html.includes("applySwitchCostumeRule"));
  assert.ok(html.includes("costume2"));
});

test("Character store persists custom characters and imported 2D/3D assets cleanly", async () => {
  const saved = await saveCustomCharacter({
    id: "custom_test_1",
    name: "Test Hero",
    category: "custom",
    kind: "player",
    behavior: "player",
    color: "#38bdf8",
    costumes: [{ id: "costume1", name: "costume1", kind: "svg", svgMarkup: "<svg></svg>" }],
    character3D: {
      archetype: "humanoid",
      bodyColor: "#38bdf8",
      headShape: "cube",
      size: 1,
      hat: "crown",
      glasses: "visor",
      cape: true,
    },
    createdAt: Date.now(),
    updatedAt: Date.now(),
  });
  assert.equal(saved.name, "Test Hero");

  await saveImportedAsset({
    id: "asset_obj_1",
    name: "CubeModel",
    assetKind: "3d-model",
    format: "obj",
    mimeType: "text/plain",
    textContent: "v 0 0 0\nv 1 0 0\nv 0 1 0\nf 1 2 3\n",
    createdAt: Date.now(),
  });

  const fetchedAsset = await getImportedAsset("asset_obj_1");
  assert.ok(fetchedAsset?.textContent?.includes("f 1 2 3"));

  const allChars = await listCustomCharacters();
  assert.ok(allChars.some((c) => c.id === "custom_test_1"));

  await deleteCustomCharacter("custom_test_1");
  const afterDelete = await listCustomCharacters();
  assert.ok(!afterDelete.some((c) => c.id === "custom_test_1"));
});
