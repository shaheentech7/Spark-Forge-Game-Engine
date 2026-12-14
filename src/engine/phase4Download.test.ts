import test from "node:test";
import assert from "node:assert/strict";
import { buildZipBytes, crc32Bytes } from "./zip";
import {
  buildPlayableHtmlExport,
  buildProjectBackupJson,
  buildReadmeTxt,
  slugifyProjectTitle,
  validateImportedProjectJson,
} from "./exporter";
import { createBlank2DProject } from "../templates/presets";
import { createGuidedFirstGameProject } from "../guided/firstGame";
import { LANGUAGE_OPTIONS, translate } from "../i18n";

test("Pure TS PKZIP builder creates valid archive bytes with CRC32", () => {
  const bytes = buildZipBytes([
    { name: "index.html", content: "<h1>Hello Game</h1>" },
    { name: "README.txt", content: "Play offline!" },
  ]);
  // Local file header PK\x03\x04
  assert.equal(bytes[0], 0x50);
  assert.equal(bytes[1], 0x4b);
  assert.equal(bytes[2], 0x03);
  assert.equal(bytes[3], 0x04);
  // Contains filenames and CRC32 matches
  const txt = new TextDecoder().decode(bytes);
  assert.ok(txt.includes("index.html"));
  assert.ok(txt.includes("README.txt"));
  assert.equal(crc32Bytes(new TextEncoder().encode("123456789")), 0xcbf43926);
});

test("Playable HTML export includes game data & audio player only (no editor code)", () => {
  const proj = createGuidedFirstGameProject();
  proj.title = "Crystal Quest <Demo>";
  proj.soundOverrides = {
    coin: {
      id: "coin",
      label: "Custom Coin",
      wave: "square",
      startFreq: 740,
      endFreq: 1200,
      duration: 0.2,
      volume: 0.25,
    },
  };

  const html = buildPlayableHtmlExport(proj);
  assert.ok(html.includes("<title>Crystal Quest &lt;Demo&gt;</title>"));
  assert.ok(html.includes("AudioContext"));
  assert.ok(html.includes("Custom Coin"));
  assert.ok(html.includes("data-sound-count"));
  assert.equal(slugifyProjectTitle(proj.title), "crystal-quest-demo");

  // Ensure no editor UI or code leaked into exported HTML
  assert.equal(html.includes("EditorWorkspace"), false);
  assert.equal(html.includes("Inspector"), false);
  assert.equal(html.includes("Asset Browser"), false);
  assert.equal(html.includes("sparkforge_projects"), false);
});

test("README.txt contains title, author, controls, and offline + itch.io instructions", () => {
  const proj = createBlank2DProject("Sky Hopper");
  const readme = buildReadmeTxt(proj, "Amina");
  assert.ok(readme.includes("Sky Hopper"));
  assert.ok(readme.includes("Author: Amina"));
  assert.ok(readme.includes("index.html"));
  assert.ok(readme.includes("itch.io"));
});

test("validateImportedProjectJson accepts valid backups and returns friendly errors for invalid files", () => {
  const validProj = createBlank2DProject("Backup Hero");
  const raw = buildProjectBackupJson(validProj);
  const okRes = validateImportedProjectJson(raw);
  assert.equal(okRes.ok, true);
  if (okRes.ok) {
    assert.equal(okRes.project.title, "Backup Hero");
  }

  const badJson = validateImportedProjectJson("{ not valid json");
  assert.equal(badJson.ok, false);

  const notProject = validateImportedProjectJson(JSON.stringify({ hello: "world" }));
  assert.equal(notProject.ok, false);

  const emptyScenes = validateImportedProjectJson(JSON.stringify({ title: "NoScenes", scenes: [] }));
  assert.equal(emptyScenes.ok, false);
});

test("All 7 language dictionaries translate desktop download help and menu strings", () => {
  for (const lang of LANGUAGE_OPTIONS) {
    assert.ok(translate(lang.code, "downloadMenuBtn").length > 0);
    assert.ok(translate(lang.code, "desktopHelpTitle").length > 0);
    assert.ok(translate(lang.code, "desktopOpt1Title").length > 0);
    assert.ok(translate(lang.code, "desktopOpt2Title").length > 0);
    assert.ok(translate(lang.code, "desktopOpt3Title").length > 0);
    assert.ok(translate(lang.code, "installFallbackGuide").length > 0);
  }
});
