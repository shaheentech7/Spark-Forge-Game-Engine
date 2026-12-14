import test from "node:test";
import assert from "node:assert/strict";
import {
  CooldownTracker,
  containsBlockedLanguage,
  filterProfanity,
  isSafeMediaUrl,
  sanitizeTags,
  validateAndPackCommunityProject,
} from "../moderation";
import { createBlank3DProject } from "../../templates/presets";

test("Profanity filter and safe URL validators block unsafe inputs", () => {
  assert.equal(containsBlockedLanguage("Great castle parkour!"), false);
  assert.equal(containsBlockedLanguage("What the fuck"), true);
  assert.equal(filterProfanity("What the fuck"), "What the ****");

  assert.equal(isSafeMediaUrl("https://example.com/thumb.png"), true);
  assert.equal(isSafeMediaUrl("data:image/png;base64,AAAA"), true);
  assert.equal(isSafeMediaUrl("javascript:alert(1)"), false);
  assert.equal(isSafeMediaUrl("http://insecure.example.com/a.png"), false);
});

test("sanitizeTags caps at 8 clean lowercase slugs", () => {
  const tags = sanitizeTags([
    " 3D RPG! ",
    "3d rpg",
    "Boss Fight",
    "tag3",
    "tag4",
    "tag5",
    "tag6",
    "tag7",
    "tag8",
    "tag9",
  ]);
  assert.equal(tags.length, 8);
  assert.equal(tags[0], "3d-rpg");
});

test("validateAndPackCommunityProject enforces size budget and title rules", () => {
  const proj = createBlank3DProject("Crystal Keep");
  const bad = validateAndPackCommunityProject(proj, {
    title: "A",
    description: "Too short title",
    tags: [],
    genre: "adventure",
  });
  assert.equal(bad.ok, false);

  const packed = validateAndPackCommunityProject(proj, {
    title: "Crystal Keep",
    description: "Explore floating ruins!",
    tags: ["3d", "adventure"],
    genre: "adventure",
  });
  assert.equal(packed.ok, true);
  if (packed.ok) {
    assert.ok(packed.byteSize <= 250_000);
    assert.ok(packed.thumbnail.startsWith("data:image/svg+xml"));
  }
});

test("CooldownTracker prevents rapid spam within window", () => {
  const tracker = new CooldownTracker();
  assert.equal(tracker.canRun("chat", 2000, 1000).ok, true);
  const blocked = tracker.canRun("chat", 2000, 1800);
  assert.equal(blocked.ok, false);
  assert.ok(blocked.remainingMs > 0);
  assert.equal(tracker.canRun("chat", 2000, 3200).ok, true);
});
