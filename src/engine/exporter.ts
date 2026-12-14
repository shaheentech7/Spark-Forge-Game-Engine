import { SparkProject } from "../types/game";
import { createZipBlob } from "./zip";

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function triggerBrowserDownload(filename: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1200);
}

export function encodeProjectShareHash(project: SparkProject): string {
  const json = JSON.stringify(project);
  const bytes = new TextEncoder().encode(json);
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export function decodeProjectShareHash(hash: string): SparkProject | null {
  try {
    const clean = hash.replace(/^#?project=/, "");
    if (!clean) return null;
    const binary = atob(clean);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    const json = new TextDecoder().decode(bytes);
    const parsed = JSON.parse(json) as SparkProject;
    if (!parsed || !Array.isArray(parsed.scenes) || parsed.scenes.length === 0) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function slugifyProjectTitle(title: string): string {
  const slug = (title || "sparkforge-game")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slug || "sparkforge-game";
}

/**
 * Strips editor-only clutter and extracts strictly the runtime game data
 * needed by the standalone offline HTML player.
 */
export function extractPlayableGameData(project: SparkProject) {
  return {
    title: project.title || "SparkForge Game",
    description: project.description || "Playable offline game",
    dimension: project.dimension,
    mode2d: project.mode2d,
    gravity: project.gravity ?? 980,
    safetyFloor: project.safetyFloor !== false,
    resolution: project.resolution ?? { width: 800, height: 500 },
    mobileControls: Boolean(project.mobileControls),
    musicTrack: project.musicTrack ?? "happy_quest",
    hud: project.hud ?? {
      showScore: true,
      showHealth: true,
      showTimer: false,
      showLives: true,
      startHealth: 3,
      startLives: 3,
      timerSeconds: 90,
      targetScore: 5,
    },
    soundOverrides: project.soundOverrides ?? {},
    scenes: project.scenes.map((sc) => ({
      id: sc.id,
      name: sc.name,
      backgroundColor: sc.backgroundColor || "#0f172a",
      skyColor: sc.skyColor || "#1e293b",
      backdropTheme: sc.backdropTheme || "default",
      objects: (sc.objects || []).map((o) => ({
        id: o.id,
        name: o.name,
        kind: o.kind,
        shape: o.shape,
        subKind: o.subKind,
        behavior: o.behavior,
        controlledByPlayer: o.controlledByPlayer,
        x: o.x,
        y: o.y,
        z: o.z,
        width: o.width,
        height: o.height,
        depth: o.depth,
        color: o.color,
        speed: o.speed,
        jumpForce: o.jumpForce,
        hp: o.hp,
        points: o.points,
        patrolRange: o.patrolRange,
        shootInterval: o.shootInterval,
        animStyle: o.animStyle,
        visible: o.visible,
        costumes: o.costumes,
        activeCostumeIndex: o.activeCostumeIndex,
      })),
      tiles: sc.tiles || [],
      rules: sc.rules || [],
      dialogues: sc.dialogues || [],
    })),
  };
}

export function buildProjectBackupJson(project: SparkProject): string {
  return JSON.stringify(project, null, 2);
}

export function downloadProjectBackupJson(project: SparkProject): string {
  const filename = `${slugifyProjectTitle(project.title)}.sparkforge.json`;
  const blob = new Blob([buildProjectBackupJson(project)], { type: "application/json;charset=utf-8" });
  triggerBrowserDownload(filename, blob);
  return filename;
}

export type ImportValidationResult =
  | { ok: true; project: SparkProject }
  | { ok: false; errorCode: "invalid_json" | "not_sparkforge" | "empty_scenes"; message: string };

export function validateImportedProjectJson(rawText: string): ImportValidationResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return {
      ok: false,
      errorCode: "invalid_json",
      message: "That file could not be read as JSON. Please choose a valid .sparkforge.json backup file.",
    };
  }

  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return {
      ok: false,
      errorCode: "not_sparkforge",
      message: "This file does not look like a SparkForge project backup.",
    };
  }

  const candidate = parsed as Partial<SparkProject>;
  if (!Array.isArray(candidate.scenes) || candidate.scenes.length === 0) {
    return {
      ok: false,
      errorCode: "empty_scenes",
      message: "This SparkForge backup is missing game scenes and cannot be opened.",
    };
  }

  const firstScene = candidate.scenes[0];
  if (!firstScene || typeof firstScene !== "object" || !Array.isArray(firstScene.objects)) {
    return {
      ok: false,
      errorCode: "not_sparkforge",
      message: "This file is missing valid scene objects. Please select a SparkForge .json project file.",
    };
  }

  const dimension = candidate.dimension === "3d" ? "3d" : "2d";
  const normalized: SparkProject = {
    id: typeof candidate.id === "string" && candidate.id.trim() ? candidate.id : `proj_${Date.now()}`,
    title: typeof candidate.title === "string" && candidate.title.trim() ? candidate.title.trim() : "Imported Game",
    description: typeof candidate.description === "string" ? candidate.description : "Imported SparkForge project",
    icon: typeof candidate.icon === "string" ? candidate.icon : dimension === "3d" ? "box" : "gamepad",
    dimension,
    mode2d:
      candidate.mode2d === "topdown" || candidate.mode2d === "runner" || candidate.mode2d === "platformer"
        ? candidate.mode2d
        : "platformer",
    cameraMode: candidate.cameraMode ?? (dimension === "3d" ? "third-person" : "follow"),
    cameraShake: candidate.cameraShake ?? true,
    resolution:
      candidate.resolution &&
      typeof candidate.resolution.width === "number" &&
      typeof candidate.resolution.height === "number"
        ? candidate.resolution
        : { width: 800, height: 500 },
    gravity: typeof candidate.gravity === "number" ? candidate.gravity : 980,
    safetyFloor: typeof candidate.safetyFloor === "boolean" ? candidate.safetyFloor : true,
    mobileControls: Boolean(candidate.mobileControls),
    hud: candidate.hud ?? {
      showScore: true,
      showHealth: true,
      showTimer: false,
      showLives: true,
      startHealth: 3,
      startLives: 3,
      timerSeconds: 90,
      targetScore: 5,
    },
    scenes: candidate.scenes,
    activeSceneId:
      typeof candidate.activeSceneId === "string" && candidate.scenes.some((s) => s.id === candidate.activeSceneId)
        ? candidate.activeSceneId
        : candidate.scenes[0].id,
    soundOverrides: candidate.soundOverrides ?? {},
    updatedAt: Date.now(),
  };

  return { ok: true, project: normalized };
}

export function buildReadmeTxt(project: SparkProject, authorName = "SparkForge Creator"): string {
  const title = project.title || "SparkForge Game";
  const author = authorName.trim() || "SparkForge Creator";
  const controls =
    project.mode2d === "topdown" || project.dimension === "3d"
      ? "Arrow Keys or WASD to move in 4 directions, E/Enter to shoot (if enabled), M to mute sound, P to pause, R to restart."
      : "Arrow Keys or A/D to move, Space / W / Up Arrow to jump, E/Enter to shoot (if enabled), M to mute sound, P to pause, R to restart.";

  return [
    `${title}`,
    "=".repeat(Math.min(60, Math.max(12, title.length))),
    `Author: ${author}`,
    `Mode: ${project.dimension.toUpperCase()} (${project.mode2d})`,
    `Description: ${project.description || "Built with SparkForge"}`,
    "",
    "HOW TO PLAY OFFLINE",
    "-------------------",
    "1. Unzip this folder if it is still compressed.",
    "2. Double-click index.html to open and play in any web browser.",
    "   No internet connection or web server is required.",
    "",
    "CONTROLS",
    "--------",
    controls,
    "",
    "UPLOAD TO ITCH.IO",
    "-----------------",
    "1. Go to itch.io -> Dashboard -> Create new project.",
    "2. Set 'Kind of project' to HTML.",
    "3. Upload this .zip file (or index.html directly).",
    "4. Check 'This file will be played in the browser' and Save.",
    "",
  ].join("\n");
}

export function downloadPlayableHtmlGame(project: SparkProject): string {
  const html = buildPlayableHtmlExport(project);
  const filename = `${slugifyProjectTitle(project.title)}.html`;
  const blob = new Blob([html], { type: "text/html;charset=utf-8" });
  triggerBrowserDownload(filename, blob);
  return filename;
}

export function downloadProjectZipBundle(project: SparkProject, authorName?: string): string {
  const html = buildPlayableHtmlExport(project);
  const readme = buildReadmeTxt(project, authorName);
  const filename = `${slugifyProjectTitle(project.title)}-game.zip`;
  const blob = createZipBlob([
    { name: "index.html", content: html },
    { name: "README.txt", content: readme },
  ]);
  triggerBrowserDownload(filename, blob);
  return filename;
}

export function buildPlayableHtmlExport(project: SparkProject): string {
  const gameData = extractPlayableGameData(project);
  const safeJson = JSON.stringify(gameData).replace(/</g, "\\u003c");
  const title = escapeHtml(gameData.title);
  const description = escapeHtml(gameData.description);

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${title}</title>
<meta name="description" content="${description}" />
<style>
  * { box-sizing: border-box; }
  body { margin: 0; background: #0b0e14; color: #f8fafc; font-family: system-ui, -apple-system, sans-serif; display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: 100vh; overflow: hidden; }
  #wrap { position: relative; width: 100%; max-width: ${gameData.resolution.width}px; aspect-ratio: ${gameData.resolution.width} / ${gameData.resolution.height}; background: ${gameData.scenes[0]?.backgroundColor || "#0f172a"}; border: 1px solid #1e293b; border-radius: 12px; overflow: hidden; box-shadow: 0 24px 60px rgba(0,0,0,0.45); }
  canvas { width: 100%; height: 100%; display: block; outline: none; }
  #hud { position: absolute; top: 12px; left: 12px; right: 12px; display: flex; justify-content: space-between; align-items: center; pointer-events: none; font-weight: 700; font-size: 16px; text-shadow: 0 2px 6px rgba(0,0,0,0.75); }
  #hud-actions { display: flex; align-items: center; gap: 10px; pointer-events: auto; }
  #mute-btn { background: rgba(15,23,42,0.8); color: #f8fafc; border: 1px solid rgba(255,255,255,0.2); padding: 4px 10px; border-radius: 6px; font-size: 12px; font-weight: 600; cursor: pointer; }
  #mute-btn:hover { background: rgba(30,41,59,0.95); }
  #overlay { position: absolute; inset: 0; background: rgba(11,14,20,0.84); display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 14px; text-align: center; padding: 24px; }
  #overlay.hidden { display: none; }
  #start-btn { background: #f59e0b; color: #0b0e14; border: none; padding: 12px 24px; border-radius: 8px; font-weight: 700; font-size: 16px; cursor: pointer; }
  #start-btn:hover { background: #fbbf24; }
  #mobile { position: absolute; bottom: 14px; left: 14px; right: 14px; display: ${gameData.mobileControls ? "flex" : "none"}; justify-content: space-between; pointer-events: none; }
  #focus-tip { position: absolute; top: 48px; left: 50%; transform: translateX(-50%); background: #0ea5e9; color: #082f49; border: none; border-radius: 999px; padding: 6px 14px; font-size: 12px; font-weight: 700; cursor: pointer; display: none; z-index: 5; }
  .pad { display: flex; gap: 8px; pointer-events: auto; }
  .pad button { width: 48px; height: 48px; padding: 0; border-radius: 8px; background: rgba(15,23,42,0.75); color: #f8fafc; border: 1px solid rgba(255,255,255,0.25); font-weight: 700; cursor: pointer; }
</style>
</head>
<body>
<div id="wrap" data-phase="title" data-score="0" data-sound-count="0">
  <canvas id="game" tabindex="0" width="${gameData.resolution.width}" height="${gameData.resolution.height}"></canvas>
  <button id="focus-tip" type="button">Click the game once to use the keyboard</button>
  <div id="hud">
    <div id="hud-left">Score: 0</div>
    <div id="hud-actions">
      <div id="hud-right">HP: ${gameData.hud.startHealth}</div>
      <button id="mute-btn" type="button" aria-label="Toggle Sound">Sound: On</button>
    </div>
  </div>
  <div id="mobile">
    <div class="pad">
      <button id="m-left" type="button" aria-label="Left">&larr;</button>
      <button id="m-right" type="button" aria-label="Right">&rarr;</button>
    </div>
    <div class="pad">
      <button id="m-jump" type="button" aria-label="Jump">Jump</button>
    </div>
  </div>
  <div id="overlay">
    <h1 style="margin:0;font-size:32px;">${title}</h1>
    <p id="status-msg" style="margin:0;color:#cbd5e1;max-width:440px;">${description}</p>
    <p style="margin:0;font-size:13px;color:#94a3b8;">Controls: Arrow Keys / WASD to Move, Space to Jump, E for Action, M to Mute</p>
    <button id="start-btn" type="button">Play Game</button>
  </div>
</div>
<script>
const PROJECT = ${safeJson};
const wrap = document.getElementById("wrap");
const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const overlay = document.getElementById("overlay");
const startBtn = document.getElementById("start-btn");
const focusTip = document.getElementById("focus-tip");
const statusMsg = document.getElementById("status-msg");
const hudLeft = document.getElementById("hud-left");
const hudRight = document.getElementById("hud-right");
const muteBtn = document.getElementById("mute-btn");

const DEFAULT_SOUNDS = {
  jump:  { wave: "sine",     startFreq: 240, endFreq: 560,  duration: 0.16, volume: 0.22 },
  coin:  { wave: "triangle", startFreq: 660, endFreq: 1120, duration: 0.18, volume: 0.22 },
  hit:   { wave: "sawtooth", startFreq: 190, endFreq: 75,   duration: 0.18, volume: 0.24 },
  win:   { wave: "triangle", startFreq: 440, endFreq: 880,  duration: 0.45, volume: 0.24 },
  lose:  { wave: "sawtooth", startFreq: 320, endFreq: 110,  duration: 0.42, volume: 0.22 },
  shoot: { wave: "square",   startFreq: 520, endFreq: 180,  duration: 0.11, volume: 0.16 }
};

let audioCtx = null;
let muted = false;
let soundCount = 0;

function ensureAudio() {
  if (muted) return null;
  try {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return null;
    if (!audioCtx) audioCtx = new AudioCtor();
    if (audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  } catch {
    return null;
  }
}

function playSound(presetId) {
  if (muted || !presetId || presetId === "none") return;
  const ctxAudio = ensureAudio();
  const cfg = (PROJECT.soundOverrides && PROJECT.soundOverrides[presetId]) || DEFAULT_SOUNDS[presetId];
  if (!cfg) return;
  soundCount += 1;
  wrap.setAttribute("data-sound-count", String(soundCount));
  if (!ctxAudio) return;
  try {
    const now = ctxAudio.currentTime;
    const o = ctxAudio.createOscillator();
    const g = ctxAudio.createGain();
    o.type = cfg.wave || "sine";
    o.frequency.setValueAtTime(Math.max(40, cfg.startFreq || 240), now);
    o.frequency.exponentialRampToValueAtTime(Math.max(40, cfg.endFreq || 480), now + (cfg.duration || 0.15));
    g.gain.setValueAtTime(0.001, now);
    g.gain.exponentialRampToValueAtTime(cfg.volume || 0.2, now + 0.012);
    g.gain.exponentialRampToValueAtTime(0.001, now + (cfg.duration || 0.15));
    o.connect(g); g.connect(ctxAudio.destination);
    o.start(now); o.stop(now + (cfg.duration || 0.15) + 0.02);
  } catch {}
}

const MUSIC_PATTERNS = {
  forest_adventure: { ms: 360, lead: [329.63, 392.0, 440.0, 523.25, 440.0, 392.0, 329.63, 293.66], wave: "triangle" },
  cyber_arcade:     { ms: 185, lead: [523.25, 659.25, 783.99, 659.25, 587.33, 698.46, 880.0, 698.46], wave: "square" },
  boss_battle:      { ms: 195, lead: [220.0, 261.63, 311.13, 329.63, 293.66, 261.63, 246.94, 196.0], wave: "sawtooth" },
  space_ambient:    { ms: 560, lead: [392.0, 493.88, 587.33, 739.99, 587.33, 493.88, 440.0, 329.63], wave: "sine" },
  happy_quest:      { ms: 280, lead: [261.63, 329.63, 392.0, 523.25, 392.0, 440.0, 392.0, 349.23], wave: "triangle" }
};
let musicTimer = null;
let musicStep = 0;

function stopExportMusic() {
  if (musicTimer !== null) { clearInterval(musicTimer); musicTimer = null; }
}

function startExportMusic() {
  stopExportMusic();
  const track = PROJECT.musicTrack || "happy_quest";
  if (muted || track === "none") return;
  const pat = MUSIC_PATTERNS[track] || MUSIC_PATTERNS.happy_quest;
  const tickNote = function () {
    if (muted || !playing || paused) return;
    const ctxAudio = ensureAudio();
    if (!ctxAudio) return;
    try {
      const freq = pat.lead[musicStep++ % pat.lead.length];
      const now = ctxAudio.currentTime;
      const o = ctxAudio.createOscillator();
      const g = ctxAudio.createGain();
      o.type = pat.wave;
      o.frequency.setValueAtTime(freq, now);
      g.gain.setValueAtTime(0.001, now);
      g.gain.exponentialRampToValueAtTime(0.04, now + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, now + (pat.ms / 1000) * 0.85);
      o.connect(g); g.connect(ctxAudio.destination);
      o.start(now); o.stop(now + (pat.ms / 1000) * 0.9);
    } catch {}
  };
  musicStep = 0;
  tickNote();
  musicTimer = setInterval(tickNote, pat.ms);
}

muteBtn.onclick = function () {
  muted = !muted;
  muteBtn.textContent = muted ? "Sound: Off" : "Sound: On";
  if (!muted) { ensureAudio(); if (playing && !paused) startExportMusic(); }
  else { stopExportMusic(); }
  canvas.focus();
};

let sceneIdx = 0;
let actors = [];
let tiles = [];
let projectiles = [];
let particles = [];
let score = 0;
let health = PROJECT.hud.startHealth;
let lives = PROJECT.hud.startLives;
let timer = PROJECT.hud.timerSeconds;
let damageCd = 0;
let playing = false;
let paused = false;
let animClock = 0;
let jumpBuffer = 0;
let every2sTimer = 0;
const keys = {};
const costumeImgCache = {};
function getExportCostumeImg(cos) {
  if (!cos) return null;
  const src = cos.kind === "image" && cos.dataUrl
    ? cos.dataUrl
    : cos.svgMarkup
      ? "data:image/svg+xml;charset=utf-8," + encodeURIComponent(cos.svgMarkup)
      : null;
  if (!src) return null;
  if (!costumeImgCache[src]) {
    const img = new Image();
    img.src = src;
    costumeImgCache[src] = img;
  }
  const cached = costumeImgCache[src];
  return cached && cached.complete && cached.naturalWidth > 0 ? cached : null;
}
function applySwitchCostumeRule(player, param) {
  if (!player || !Array.isArray(player.costumes) || player.costumes.length === 0) return;
  const raw = String(param || "").trim().toLowerCase();
  const cur = player.activeCostumeIndex || 0;
  if (!raw || raw === "next") {
    player.activeCostumeIndex = (cur + 1) % player.costumes.length;
    return;
  }
  const idx = player.costumes.findIndex(c => (c.name || "").toLowerCase() === raw || (c.id || "").toLowerCase() === raw);
  if (idx >= 0) player.activeCostumeIndex = idx;
}

function spawnSpark(x, y, color, count) {
  for (let i = 0; i < count; i++) {
    const a = (Math.PI * 2 * i) / count;
    const sp = 60 + Math.random() * 90;
    particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 30, color, life: 0.42 });
  }
}

function isPlayerActor(a) {
  if (a.controlledByPlayer === true) return true;
  if (a.controlledByPlayer === false) return false;
  return a.behavior === "player" || a.kind === "player";
}

function pushPlayerOutOfSolids(player) {
  const aw = (player.width || 32) / 2;
  const ah = (player.height || 32) / 2;
  for (let pass = 0; pass < 6; pass++) {
    let moved = false;
    for (const p of actors) {
      if (!p.alive || p === player) continue;
      const blocksTop = p.behavior === "platform" || p.behavior === "mover" || p.behavior === "obstacle";
      const blocksPlat = p.behavior === "platform" || p.behavior === "mover";
      if (PROJECT.mode2d === "topdown" ? !blocksTop : !blocksPlat) continue;
      if (!overlap(player, p)) continue;
      const dx = player.x - p.x;
      const dy = player.y - p.y;
      const ox = aw + p.width / 2 - Math.abs(dx);
      const oy = ah + p.height / 2 - Math.abs(dy);
      if (ox <= 0 || oy <= 0) continue;
      if (ox < oy) player.x += (dx >= 0 ? 1 : -1) * (ox + 1);
      else player.y += (dy > 0 ? 1 : -1) * (oy + 1);
      player.x = Math.max(aw, Math.min(PROJECT.resolution.width - aw, player.x));
      player.y = Math.max(ah, Math.min(PROJECT.resolution.height - ah, player.y));
      moved = true;
    }
    if (!moved) break;
  }
}

function loadScene(idx) {
  sceneIdx = idx;
  const sc = PROJECT.scenes[sceneIdx];
  projectiles = [];
  particles = [];
  tiles = PROJECT.dimension === "2d" && Array.isArray(sc.tiles) ? sc.tiles : [];
  actors = sc.objects.filter(o => o.visible !== false).map(o => ({
    ...o,
    x: PROJECT.dimension === "3d" ? (o.x * 22 + PROJECT.resolution.width / 2) : o.x,
    y: PROJECT.dimension === "3d" ? (o.z * 14 + PROJECT.resolution.height / 2) : o.y,
    width: PROJECT.dimension === "3d" ? Math.max(24, o.width * 22) : o.width,
    height: PROJECT.dimension === "3d" ? Math.max(24, o.depth * 22) : o.height,
    vx: 0, vy: 0, grounded: false, alive: true, facingX: 1,
    originX: PROJECT.dimension === "3d" ? (o.x * 22 + PROJECT.resolution.width / 2) : o.x,
    originY: PROJECT.dimension === "3d" ? (o.z * 14 + PROJECT.resolution.height / 2) : o.y,
    patrolDir: 1,
    shootTimer: o.shootInterval > 0 ? o.shootInterval * 0.5 : 1.8
  }));
  if (PROJECT.dimension === "2d") {
    for (const t of tiles) {
      if (!t.solid || (t.layer && t.layer !== "ground")) continue;
      actors.push({
        id: "tile_" + t.col + "_" + t.row,
        kind: "platform", behavior: "platform", shape: "box",
        x: t.col * 40 + 20, y: t.row * 40 + 20, width: 40, height: 40,
        color: t.color, speed: 0, alive: true, _isTileProxy: true
      });
    }
    const sp = actors.find(a => a.alive && isPlayerActor(a));
    if (sp) pushPlayerOutOfSolids(sp);
  }
}

function syncDomState(phase) {
  wrap.setAttribute("data-phase", phase);
  wrap.setAttribute("data-score", String(score));
}

function focusGame() {
  try { window.focus && window.focus(); canvas.focus(); } catch {}
  focusTip.style.display = "none";
}

function startGame() {
  ensureAudio();
  score = 0; health = PROJECT.hud.startHealth; lives = PROJECT.hud.startLives; timer = PROJECT.hud.timerSeconds;
  paused = false;
  jumpBuffer = 0;
  loadScene(0);
  playing = true;
  overlay.classList.add("hidden");
  syncDomState("playing");
  startExportMusic();
  focusGame();
  if (!document.hasFocus()) focusTip.style.display = "inline-block";
}

function firePlayerShot() {
  const sc = PROJECT.scenes[sceneIdx];
  const hasShootRule = (sc.rules || []).some(r => r.enabled && r.when === "key_e" && r.then === "shoot");
  if (!hasShootRule) return;
  const player = actors.find(a => a.alive && isPlayerActor(a));
  if (!player) return;
  projectiles.push({ x: player.x, y: player.y, vx: (player.facingX || 1) * 420, vy: 0, fromPlayer: true, color: "#38bdf8", ttl: 2.0 });
  playSound("shoot");
}

focusTip.onclick = focusGame;
canvas.addEventListener("pointerdown", focusGame);
startBtn.onclick = startGame;
window.addEventListener("keydown", e => {
  if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.code)) {
    e.preventDefault();
  }
  focusTip.style.display = "none";
  ensureAudio();
  if (!keys[e.code] && (e.code === "KeyE" || e.code === "Enter") && playing && !paused) firePlayerShot();
  if (!keys[e.code] && e.code === "KeyM") {
    muted = !muted;
    muteBtn.textContent = muted ? "Sound: Off" : "Sound: On";
  }
  if (!keys[e.code] && e.code === "KeyP" && playing) {
    paused = !paused;
    statusMsg.textContent = paused ? "Paused (press P to resume)" : "";
    startBtn.textContent = paused ? "Resume / Restart" : "Play Game";
    overlay.classList.toggle("hidden", !paused);
    syncDomState(paused ? "paused" : "playing");
  }
  if (!keys[e.code] && e.code === "KeyR" && playing) startGame();
  if (!keys[e.code] && (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW") && playing && !paused) {
    jumpBuffer = 0.14;
  }
  if (!keys[e.code] && playing && !paused) {
    const scNow = PROJECT.scenes[sceneIdx];
    const pNow = actors.find(a => a.alive && isPlayerActor(a));
    for (const r of (scNow.rules || [])) {
      if (!r.enabled || r.then !== "switch_costume") continue;
      if ((r.when === "key_space" && e.code === "Space") || (r.when === "key_e" && (e.code === "KeyE" || e.code === "Enter"))) {
        applySwitchCostumeRule(pNow, r.param);
      }
    }
  }
  keys[e.code] = true;
  if (!playing && ["Space", "Enter", "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "KeyW", "KeyA", "KeyS", "KeyD"].includes(e.code)) {
    startGame();
  }
}, { capture: true });
window.addEventListener("keyup", e => { keys[e.code] = false; }, { capture: true });
window.addEventListener("blur", () => { for (const k in keys) keys[k] = false; });

["m-left","m-right","m-jump"].forEach(id => {
  const el = document.getElementById(id);
  if (!el) return;
  const code = id === "m-left" ? "ArrowLeft" : id === "m-right" ? "ArrowRight" : "Space";
  el.addEventListener("pointerdown", () => { ensureAudio(); keys[code] = true; if (code === "Space") jumpBuffer = 0.14; });
  el.addEventListener("pointerup", () => { keys[code] = false; });
});

function overlap(a, b) {
  return Math.abs(a.x - b.x) < (a.width + b.width) / 2 && Math.abs(a.y - b.y) < (a.height + b.height) / 2;
}

function hurtPlayer(dmg) {
  if (damageCd > 0) return;
  health = Math.max(0, health - dmg);
  damageCd = 0.7;
  playSound("hit");
  if (health <= 0) {
    if (lives > 1) {
      lives -= 1; health = PROJECT.hud.startHealth; loadScene(sceneIdx);
    } else {
      playing = false;
      playSound("lose");
      statusMsg.textContent = "Game Over! Score: " + score;
      startBtn.textContent = "Try Again";
      overlay.classList.remove("hidden");
      syncDomState("gameover");
    }
  }
}

let last = performance.now();
function loop(now) {
  const dt = Math.min((now - last) / 1000, 0.05);
  last = now;
  animClock += dt;
  const sc = PROJECT.scenes[sceneIdx];
  if (playing && !paused) {
    if (damageCd > 0) damageCd -= dt;
    every2sTimer += dt;
    if (every2sTimer >= 2.0) {
      every2sTimer -= 2.0;
      const pTimer = actors.find(a => a.alive && isPlayerActor(a));
      for (const r of (sc.rules || [])) {
        if (r.enabled && r.when === "every_2s" && r.then === "switch_costume") {
          applySwitchCostumeRule(pTimer, r.param);
        }
      }
    }
    if (PROJECT.hud.showTimer && PROJECT.hud.timerSeconds > 0 && timer > 0) {
      timer = Math.max(0, timer - dt);
      if (timer <= 0) {
        playing = false;
        playSound("lose");
        statusMsg.textContent = "Time is up! Final score: " + score;
        startBtn.textContent = "Play Again";
        overlay.classList.remove("hidden");
        syncDomState("gameover");
      }
    }
    const player = actors.find(a => a.alive && isPlayerActor(a));
    if (player) {
      const ix = (keys["ArrowRight"] || keys["KeyD"] ? 1 : 0) - (keys["ArrowLeft"] || keys["KeyA"] ? 1 : 0);
      const iy = (keys["ArrowDown"] || keys["KeyS"] ? 1 : 0) - (keys["ArrowUp"] || keys["KeyW"] ? 1 : 0);
      const hasSpd = typeof player.speed === "number" && isFinite(player.speed);
      const spd = PROJECT.dimension === "3d" ? (hasSpd ? Math.max(0, player.speed) : 7.5) * 26 : (hasSpd ? Math.max(0, player.speed) : 240);
      if (ix !== 0) player.facingX = Math.sign(ix);
      if (PROJECT.mode2d === "topdown" || PROJECT.dimension === "3d") {
        const len = Math.hypot(ix, iy) || 1;
        player.x += (ix / len) * spd * dt;
        for (const p of actors) {
          if (!p.alive || p === player || (p.behavior !== "platform" && p.behavior !== "mover")) continue;
          if (overlap(player, p)) { player.x -= (ix / len) * spd * dt; break; }
        }
        player.y += (iy / len) * spd * dt;
        for (const p of actors) {
          if (!p.alive || p === player || (p.behavior !== "platform" && p.behavior !== "mover")) continue;
          if (overlap(player, p)) { player.y -= (iy / len) * spd * dt; break; }
        }
      } else {
        if (jumpBuffer > 0) jumpBuffer = Math.max(0, jumpBuffer - dt);
        player.vx = PROJECT.mode2d === "runner" ? spd * 0.85 + ix * (spd * 0.45) : ix * spd;
        player.vy += (PROJECT.gravity || 980) * dt;
        if ((keys["Space"] || keys["ArrowUp"] || keys["KeyW"] || jumpBuffer > 0) && player.grounded) {
          player.vy = -(player.jumpForce || 480);
          player.grounded = false;
          jumpBuffer = 0;
          playSound("jump");
        }
        player.x += player.vx * dt;
        for (const p of actors) {
          if (!p.alive || p === player || (p.behavior !== "platform" && p.behavior !== "mover")) continue;
          if (overlap(player, p)) player.x -= player.vx * dt;
        }
        player.y += player.vy * dt;
        player.grounded = false;
        for (const p of actors) {
          if (!p.alive || p === player || (p.behavior !== "platform" && p.behavior !== "mover")) continue;
          if (overlap(player, p)) {
            if (player.vy >= 0) {
              player.y = p.y - p.height / 2 - player.height / 2;
              if (p.subKind === "spring") {
                player.vy = -(player.jumpForce || 490) * 1.48;
                player.grounded = false;
                playSound("jump");
              } else {
                player.vy = 0; player.grounded = true;
                if (p.subKind === "conveyor_right") player.x += 115 * dt;
                else if (p.subKind === "conveyor_left") player.x -= 115 * dt;
              }
            } else {
              player.y = p.y + p.height / 2 + player.height / 2;
              player.vy = 0;
            }
          }
        }
        if (PROJECT.safetyFloor !== false) {
          if (player.y >= PROJECT.resolution.height - player.height / 2) {
            player.y = PROJECT.resolution.height - player.height / 2;
            player.vy = 0; player.grounded = true;
          }
        } else if (player.y - player.height / 2 > PROJECT.resolution.height + 24) {
          hurtPlayer(PROJECT.hud.startHealth);
          if (playing) { player.x = player.originX; player.y = player.originY; player.vx = 0; player.vy = 0; }
        }
      }
      player.x = Math.max(16, Math.min(PROJECT.resolution.width - 16, player.x));
      if (PROJECT.safetyFloor !== false || PROJECT.mode2d === "topdown" || PROJECT.dimension === "3d") {
        player.y = Math.max(16, Math.min(PROJECT.resolution.height - 16, player.y));
      }

      for (const a of actors) {
        if (!a.alive || a === player || a._isTileProxy) continue;
        if (a.behavior === "enemy_patrol" || a.behavior === "mover") {
          a.x += a.patrolDir * (PROJECT.dimension === "3d" ? (a.speed || 2.5) * 22 : (a.speed || 90)) * dt;
          const rng = PROJECT.dimension === "3d" ? (a.patrolRange || 4.5) * 22 : (a.patrolRange || 80);
          if (Math.abs(a.x - a.originX) > rng) a.patrolDir *= -1;
        } else if (a.behavior === "enemy_chase") {
          const dx = player.x - a.x;
          const dy = (PROJECT.mode2d === "topdown" || PROJECT.dimension === "3d") ? player.y - a.y : 0;
          const d = Math.hypot(dx, dy);
          if (d > 4 && d < 360) {
            const cSpd = PROJECT.dimension === "3d" ? (a.speed || 2.5) * 22 : (a.speed || 85);
            a.x += (dx / d) * cSpd * dt; a.y += (dy / d) * cSpd * dt;
          }
        } else if (a.behavior === "shooter") {
          a.shootTimer -= dt;
          if (a.shootTimer <= 0) {
            a.shootTimer = a.shootInterval || 2;
            const dx = player.x - a.x; const dy = player.y - a.y; const d = Math.hypot(dx, dy) || 1;
            projectiles.push({ x: a.x, y: a.y, vx: (dx / d) * 220, vy: (dy / d) * 220, fromPlayer: false, color: "#f97316", ttl: 3 });
          }
        }

        if (!overlap(player, a)) continue;
        if (a.behavior === "collectible") {
          a.alive = false;
          score += a.points || 1;
          spawnSpark(a.x, a.y, a.color || "#facc15", 8);
          playSound("coin");
        } else if (a.behavior === "enemy_patrol" || a.behavior === "enemy_chase" || a.behavior === "shooter" || a.behavior === "obstacle") {
          hurtPlayer(1);
        } else if (a.behavior === "goal") {
          if (sceneIdx + 1 < PROJECT.scenes.length) {
            loadScene(sceneIdx + 1);
            playSound("win");
          } else {
            playing = false;
            playSound("win");
            statusMsg.textContent = "You Win! Final Score: " + score;
            startBtn.textContent = "Play Again";
            overlay.classList.remove("hidden");
            syncDomState("victory");
          }
        }
      }

      for (let i = projectiles.length - 1; i >= 0; i--) {
        const pr = projectiles[i];
        pr.x += pr.vx * dt; pr.y += pr.vy * dt; pr.ttl -= dt;
        let hit = false;
        if (pr.fromPlayer) {
          for (const e of actors) {
            if (!e.alive || (e.behavior !== "enemy_patrol" && e.behavior !== "enemy_chase" && e.behavior !== "shooter")) continue;
            if (Math.hypot(pr.x - e.x, pr.y - e.y) < e.width / 2 + 8) {
              e.hp = (e.hp || 1) - 1; hit = true; playSound("hit");
              if (e.hp <= 0) { e.alive = false; score += e.points || 2; spawnSpark(e.x, e.y, e.color, 10); }
              break;
            }
          }
        } else if (Math.hypot(pr.x - player.x, pr.y - player.y) < player.width / 2 + 6) {
          hurtPlayer(1); hit = true;
        }
        if (hit || pr.ttl <= 0) projectiles.splice(i, 1);
      }

      for (let i = particles.length - 1; i >= 0; i--) {
        const pt = particles[i];
        pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.life -= dt;
        if (pt.life <= 0) particles.splice(i, 1);
      }

      const targetRule = (sc.rules || []).find(r => r.enabled && r.when === "score_target" && r.then === "win_game");
      if (targetRule && score >= (targetRule.targetValue || PROJECT.hud.targetScore)) {
        playing = false;
        playSound("win");
        statusMsg.textContent = "You Win! Final Score: " + score;
        startBtn.textContent = "Play Again";
        overlay.classList.remove("hidden");
        syncDomState("victory");
      }
    }
    hudLeft.textContent = "Score: " + score + (PROJECT.hud.showTimer && PROJECT.hud.timerSeconds > 0 ? "  ·  Time: " + Math.ceil(timer) + "s" : "");
    hudRight.textContent = "HP: " + health + "/" + PROJECT.hud.startHealth;
    wrap.setAttribute("data-score", String(score));
  }

  const bgGrad = ctx.createLinearGradient(0, 0, 0, canvas.height);
  bgGrad.addColorStop(0, sc.skyColor || sc.backgroundColor || "#0f172a");
  bgGrad.addColorStop(1, sc.backgroundColor || "#0f172a");
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  for (const lyr of ["background", "ground"]) {
    for (const t of tiles) {
      if ((t.layer || "ground") !== lyr) continue;
      ctx.fillStyle = t.color;
      ctx.fillRect(t.col * 40, t.row * 40, 40, 40);
    }
  }
  for (const a of actors) {
    if (!a.alive || a._isTileProxy) continue;
    const bobOffset = a.animStyle === "bob" ? Math.sin(animClock * 4 + a.x * 0.05) * 3 : 0;
    const drawY = a.y + bobOffset;
    if (Array.isArray(a.costumes) && a.costumes.length > 0) {
      const cIdx = Math.max(0, Math.min(a.activeCostumeIndex || 0, a.costumes.length - 1));
      const cImg = getExportCostumeImg(a.costumes[cIdx]);
      if (cImg) {
        ctx.save();
        ctx.translate(a.x, drawY);
        if ((a.facingX || 1) < 0) ctx.scale(-1, 1);
        ctx.drawImage(cImg, -a.width / 2, -a.height / 2, a.width, a.height);
        ctx.restore();
        continue;
      }
    }
    ctx.fillStyle = a.color;
    if (a.shape === "sphere" || a.shape === "coin_disc" || a.kind === "coin") {
      ctx.beginPath(); ctx.arc(a.x, drawY, a.width / 2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.45)";
      ctx.beginPath(); ctx.arc(a.x - a.width * 0.14, drawY - a.width * 0.14, a.width * 0.14, 0, Math.PI * 2); ctx.fill();
    } else if (a.shape === "saw") {
      ctx.save();
      ctx.translate(a.x, drawY);
      ctx.rotate(animClock * 4);
      ctx.beginPath(); ctx.arc(0, 0, a.width / 2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#ef4444";
      ctx.beginPath(); ctx.arc(0, 0, a.width * 0.18, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    } else if (a.kind === "goal" || a.shape === "checkpoint") {
      ctx.fillStyle = "#e2e8f0";
      ctx.fillRect(a.x - 2, drawY - a.height / 2, 4, a.height);
      ctx.fillStyle = a.color || "#10b981";
      ctx.beginPath();
      ctx.moveTo(a.x + 2, drawY - a.height / 2);
      ctx.lineTo(a.x + a.width * 0.65, drawY - a.height / 2 + 11);
      ctx.lineTo(a.x + 2, drawY - a.height / 2 + 22);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillRect(a.x - a.width / 2, drawY - a.height / 2, a.width, a.height);
      if (a.kind === "player" || a.kind === "enemy") {
        ctx.fillStyle = "#0f172a";
        const eyeOffsetX = a.kind === "player" ? (a.facingX || 1) * 4 : 0;
        ctx.fillRect(a.x - 6 + eyeOffsetX, drawY - 6, 4, 5);
        ctx.fillRect(a.x + 2 + eyeOffsetX, drawY - 6, 4, 5);
      }
    }
  }
  for (const t of tiles) {
    if (t.layer !== "foreground") continue;
    ctx.fillStyle = t.color;
    ctx.fillRect(t.col * 40, t.row * 40, 40, 40);
  }
  for (const pr of projectiles) {
    ctx.fillStyle = pr.color;
    ctx.beginPath(); ctx.arc(pr.x, pr.y, 5, 0, Math.PI * 2); ctx.fill();
  }
  for (const pt of particles) {
    ctx.globalAlpha = Math.max(0, pt.life / 0.42);
    ctx.fillStyle = pt.color;
    ctx.fillRect(pt.x - 2, pt.y - 2, 4, 4);
    ctx.globalAlpha = 1;
  }
  requestAnimationFrame(loop);
}
loadScene(0);
requestAnimationFrame(loop);
</script>
</body>
</html>`;
}
