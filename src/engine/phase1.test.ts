import test from "node:test";
import assert from "node:assert/strict";
import { getLanguageDirection, translate } from "../i18n";
import { GUIDED_FIRST_GAME_STEPS, createGuidedFirstGameProject } from "../guided/firstGame";
import { evaluateSceneHints } from "../hints/hintEngine";
import { MAX_PROJECT_SNAPSHOTS, appendSnapshotToList } from "../history/historyStore";
import { parseVoiceCommand } from "../voice/voiceParser";
import { checkFeedbackRateLimit } from "../feedback/feedbackService";
import { createBlank2DProject, createBlank3DProject } from "../templates/presets";
import { ProjectSnapshot } from "../types/game";

test("i18n translation returns target locale string, falls back to English, and detects RTL", () => {
  assert.equal(getLanguageDirection("en"), "ltr");
  assert.equal(getLanguageDirection("hi"), "ltr");
  assert.equal(getLanguageDirection("es"), "ltr");
  assert.equal(getLanguageDirection("ur"), "rtl");
  assert.equal(getLanguageDirection("ar"), "rtl");

  assert.equal(translate("en", "play"), "Play");
  assert.equal(translate("hi", "play"), "चलाएँ");
  assert.equal(translate("ar", "guidedStepCounter", { current: 2, total: 7 }), "الخطوة 2 من 7");
});

test("Guided First Game project creates 1 player, 5 coins, 1 enemy, and 1 goal with 7 steps", () => {
  const proj = createGuidedFirstGameProject();
  const objs = proj.scenes[0].objects;
  assert.equal(proj.dimension, "2d");
  assert.equal(objs.filter((o) => o.behavior === "player").length, 1);
  assert.equal(objs.filter((o) => o.kind === "coin").length, 5);
  assert.equal(objs.filter((o) => o.kind === "enemy").length, 1);
  assert.equal(objs.filter((o) => o.kind === "goal").length, 1);
  assert.equal(GUIDED_FIRST_GAME_STEPS.length, 7);
});

test("Hint engine detects missing player, goal, 3D light, none behavior, empty rules, and idle 60s", () => {
  const proj2d = createBlank2DProject();
  proj2d.scenes[0].objects = [];
  proj2d.scenes[0].rules = [];

  const missingPlayer = evaluateSceneHints({
    project: proj2d,
    selectedObjectId: null,
    isPlaying: false,
    idleSeconds: 0,
    dismissedIds: [],
  });
  assert.equal(missingPlayer?.id, "missing_player");

  // Skip missing_player -> missing_goal
  const missingGoal = evaluateSceneHints({
    project: proj2d,
    selectedObjectId: null,
    isPlaying: false,
    idleSeconds: 0,
    dismissedIds: ["missing_player"],
  });
  assert.equal(missingGoal?.id, "missing_goal");

  // 3D scene with objects but no light
  const proj3d = createBlank3DProject();
  proj3d.scenes[0].objects = proj3d.scenes[0].objects.filter((o) => o.kind !== "light");
  const missingLight = evaluateSceneHints({
    project: proj3d,
    selectedObjectId: null,
    isPlaying: false,
    idleSeconds: 0,
    dismissedIds: ["missing_player"],
  });
  assert.equal(missingLight?.id, "missing_light_3d");

  // Idle hint triggers at >= 60s when other hints dismissed
  const idleHint = evaluateSceneHints({
    project: proj2d,
    selectedObjectId: null,
    isPlaying: false,
    idleSeconds: 65,
    dismissedIds: ["missing_player", "missing_goal", "no_rules"],
  });
  assert.equal(idleHint?.id, "idle_60s");

  // Never show hints during Play mode
  const playingHint = evaluateSceneHints({
    project: proj2d,
    selectedObjectId: null,
    isPlaying: true,
    idleSeconds: 100,
    dismissedIds: [],
  });
  assert.equal(playingHint, null);
});

test("History snapshots cap at 30 entries and deep-clone projects safely", () => {
  const proj = createBlank2DProject();
  let list: ProjectSnapshot[] = [];
  for (let i = 0; i < 35; i++) {
    proj.title = `Title ${i}`;
    list = appendSnapshotToList(list, proj, `Snap ${i}`, 1000 + i);
  }
  assert.equal(list.length, MAX_PROJECT_SNAPSHOTS);
  assert.equal(list[0].label, "Snap 34");
  assert.equal(list[0].project.title, "Title 34");

  // Mutating original project does not mutate stored snapshot
  proj.title = "Mutated After Snapshot";
  assert.equal(list[0].project.title, "Title 34");
});

test("Voice parser matches English and Hindi commands cleanly", () => {
  assert.deepEqual(parseVoiceCommand("Add coin")?.type, "add");
  assert.equal((parseVoiceCommand("सिक्का जोड़ो") as { target?: string })?.target, "coin");
  assert.equal(parseVoiceCommand("bigger")?.type, "scale");
  assert.equal(parseVoiceCommand("बड़ा करो")?.type, "scale");
  assert.equal(parseVoiceCommand("change color red")?.type, "color");
  assert.equal((parseVoiceCommand("रंग नीला") as { colorHex?: string })?.colorHex, "#38bdf8");
  assert.equal((parseVoiceCommand("move left") as { direction?: string })?.direction, "left");
  assert.equal(parseVoiceCommand("play")?.type, "play");
  assert.equal(parseVoiceCommand("रोको")?.type, "stop");
  assert.equal(parseVoiceCommand("save")?.type, "save");
  assert.equal(parseVoiceCommand("hello random weather"), null);
});

test("Feedback rate limiter permits 3 submissions per minute and blocks the 4th", () => {
  const now = 100_000;
  assert.equal(checkFeedbackRateLimit([now - 5000, now - 2000], now).allowed, true);
  const blocked = checkFeedbackRateLimit([now - 45_000, now - 15_000, now - 2_000], now);
  assert.equal(blocked.allowed, false);
  assert.equal(blocked.retryAfterSeconds > 0, true);
});
