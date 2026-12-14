import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Award,
  ChevronLeft,
  ChevronRight,
  Coins,
  Crown,
  Gamepad2,
  Heart,
  Lock,
  Pause,
  Play,
  RotateCcw,
  Settings,
  ShoppingBag,
  Sparkles,
  Star,
  Trash2,
  Trophy,
  Volume2,
  VolumeX,
  Wrench,
  X,
} from "lucide-react";
import { audioEngine } from "../../engine/audio";
import {
  SPARK_QUEST_ALL_50_SLOTS,
  SPARK_QUEST_WORLD1_LEVELS,
  SPARK_QUEST_WORLDS,
} from "./levels";
import {
  SPARK_QUEST_SKINS,
  SPARK_QUEST_UPGRADES,
  loadSparkQuestProgress,
  purchaseShopSkin,
  purchaseShopUpgrade,
  recordLevelCompletion,
  resetSparkQuestProgress,
  saveSparkQuestProgress,
} from "./progressStore";
import {
  SQInput,
  SQWorldState,
  computeSQStars,
  createSQWorld,
  stepSQWorld,
} from "./engine2d";
import { SparkQuestProgress } from "./types";

type ScreenMode =
  | "title"
  | "world_map"
  | "playing"
  | "paused"
  | "win"
  | "gameover"
  | "victory"
  | "shop"
  | "settings"
  | "credits";

interface SparkQuestModalProps {
  onClose: () => void;
  onEditCopy: () => void;
}

interface HudSnapshot {
  health: number;
  maxHealth: number;
  lives: number;
  coins: number;
  stars: number;
  elapsed: number;
  hasKey: boolean;
  hasShield: boolean;
  speedBoost: boolean;
  magnet: boolean;
  extraJump: boolean;
  bossName: string | null;
  bossHp: number;
  bossMaxHp: number;
}

export const SparkQuestModal: React.FC<SparkQuestModalProps> = ({ onClose, onEditCopy }) => {
  const [progress, setProgress] = useState<SparkQuestProgress>(() => loadSparkQuestProgress());
  const [screen, setScreen] = useState<ScreenMode>("title");
  const [selectedWorld, setSelectedWorld] = useState<number>(1);
  const [activeLevelIndex, setActiveLevelIndex] = useState<number>(1);
  const [shopFeedback, setShopFeedback] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [touchControls, setTouchControls] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    return window.matchMedia?.("(pointer: coarse)").matches || window.innerWidth < 768;
  });

  const [winSummary, setWinSummary] = useState<{
    stars: number;
    coins: number;
    elapsed: number;
    levelName: string;
    isFinalBoss: boolean;
  } | null>(null);

  const [hud, setHud] = useState<HudSnapshot>({
    health: 3,
    maxHealth: 3,
    lives: 3,
    coins: 0,
    stars: 0,
    elapsed: 0,
    hasKey: false,
    hasShield: false,
    speedBoost: false,
    magnet: false,
    extraJump: false,
    bossName: null,
    bossHp: 0,
    bossMaxHp: 0,
  });

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const worldRef = useRef<SQWorldState | null>(null);
  const screenRef = useRef<ScreenMode>(screen);
  screenRef.current = screen;
  const progressRef = useRef<SparkQuestProgress>(progress);
  progressRef.current = progress;

  const keysHeldRef = useRef<Set<string>>(new Set());
  const jumpJustPressedRef = useRef(false);
  const dashJustPressedRef = useRef(false);
  const prevGamepadJumpRef = useRef(false);
  const prevGamepadDashRef = useRef(false);
  const touchStateRef = useRef({ left: false, right: false, jumpHeld: false });

  // Sync audio mute & music
  useEffect(() => {
    audioEngine.setMuted(progress.muted);
    if (screen === "playing" && !progress.muted) {
      const lvl = SPARK_QUEST_WORLD1_LEVELS[activeLevelIndex - 1];
      audioEngine.startMusic(lvl?.isBoss ? "boss_battle" : "forest_adventure");
    } else {
      audioEngine.stopMusic();
    }
    return () => audioEngine.stopMusic();
  }, [screen, progress.muted, activeLevelIndex]);

  // Body data-state for testability
  useEffect(() => {
    const prev = document.body.dataset.state;
    document.body.dataset.state = screen === "playing" ? "playing" : screen;
    return () => {
      if (prev) document.body.dataset.state = prev;
      else delete document.body.dataset.state;
    };
  }, [screen]);

  const startLevel = useCallback((lvlIndex: number) => {
    const clamped = Math.max(1, Math.min(10, lvlIndex));
    const def = SPARK_QUEST_WORLD1_LEVELS[clamped - 1];
    const p = progressRef.current;
    const w = createSQWorld(def, p.upgrades);
    worldRef.current = w;
    keysHeldRef.current.clear();
    jumpJustPressedRef.current = false;
    dashJustPressedRef.current = false;
    setActiveLevelIndex(clamped);
    setWinSummary(null);
    setHud({
      health: w.health,
      maxHealth: w.maxHealth,
      lives: w.lives,
      coins: 0,
      stars: 0,
      elapsed: 0,
      hasKey: false,
      hasShield: false,
      speedBoost: false,
      magnet: false,
      extraJump: false,
      bossName: def.isBoss ? def.name : null,
      bossHp: w.entities.find((e) => e.type === "boss")?.hp ?? 0,
      bossMaxHp: w.entities.find((e) => e.type === "boss")?.maxHp ?? 0,
    });
    setScreen("playing");
    (document.activeElement as HTMLElement | null)?.blur?.();
  }, []);

  // Keyboard listeners
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const code = e.code;
      if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(code)) {
        if (screenRef.current === "playing" || screenRef.current === "title") {
          e.preventDefault();
        }
      }
      if (screenRef.current === "title" && (code === "Enter" || code === "Space")) {
        startLevel(progressRef.current.unlockedLevel || 1);
        return;
      }
      if (code === "Escape" || code === "KeyP") {
        if (screenRef.current === "playing") {
          setScreen("paused");
          return;
        } else if (screenRef.current === "paused") {
          setScreen("playing");
          return;
        }
      }
      if (code === "KeyM") {
        setProgress((prev) => saveSparkQuestProgress({ ...prev, muted: !prev.muted }));
        return;
      }
      if (!keysHeldRef.current.has(code)) {
        if (code === "Space" || code === "KeyW" || code === "ArrowUp") {
          jumpJustPressedRef.current = true;
        }
        if (code === "ShiftLeft" || code === "ShiftRight" || code === "KeyX" || code === "KeyK") {
          dashJustPressedRef.current = true;
        }
      }
      keysHeldRef.current.add(code);
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysHeldRef.current.delete(e.code);
    };

    const clearKeys = () => {
      keysHeldRef.current.clear();
      touchStateRef.current = { left: false, right: false, jumpHeld: false };
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", clearKeys);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", clearKeys);
    };
  }, [startLevel]);

  // Main 60 FPS Canvas Simulation + Rendering Loop
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    let hudTimer = 0;

    const drawWorld = (ctx: CanvasRenderingContext2D, world: SQWorldState, animTime: number) => {
      const W = 960;
      const H = 560;
      const ts = world.grid.tileSize;
      const worldMeta = SPARK_QUEST_WORLDS[0];

      // Sky gradient backdrop
      const skyGrad = ctx.createLinearGradient(0, 0, 0, H);
      skyGrad.addColorStop(0, world.level.isBoss ? "#1e1b4b" : worldMeta.skyTop);
      skyGrad.addColorStop(1, world.level.isBoss ? "#3b0764" : worldMeta.skyBottom);
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, W, H);

      // Sky layer (0.2x parallax, seamless tiling)
      const sunCycle = W + 240;
      const sunX = ((780 - world.camX * 0.2) % sunCycle + sunCycle) % sunCycle - 120;
      ctx.fillStyle = world.level.isBoss ? "rgba(232,121,249,0.22)" : "rgba(253,224,71,0.85)";
      ctx.beginPath();
      ctx.arc(sunX, 92, 34, 0, Math.PI * 2);
      ctx.fill();

      // Parallax clouds (0.2x)
      ctx.fillStyle = "rgba(255,255,255,0.16)";
      const cloudCycle = W + 240;
      for (let i = 0; i < 6; i++) {
        const cx = ((i * 220 - world.camX * 0.2) % cloudCycle + cloudCycle) % cloudCycle - 120;
        const cy = 65 + (i % 3) * 44;
        ctx.beginPath();
        ctx.ellipse(cx, cy, 48, 16, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Far rolling meadow hills (0.4x parallax, seamless wave)
      ctx.fillStyle = world.level.isBoss ? "#2e1065" : "#15803d";
      ctx.beginPath();
      ctx.moveTo(0, H);
      for (let x = 0; x <= W; x += 28) {
        const wx = x + world.camX * 0.4;
        const hy = 395 + Math.sin(wx * 0.008) * 38 + Math.cos(wx * 0.017) * 18;
        ctx.lineTo(x, hy);
      }
      ctx.lineTo(W, H);
      ctx.closePath();
      ctx.fill();

      // Near meadow hills (0.7x parallax, seamless wave)
      ctx.fillStyle = world.level.isBoss ? "#1e1b4b" : "#166534";
      ctx.beginPath();
      ctx.moveTo(0, H);
      for (let x = 0; x <= W; x += 24) {
        const wx = x + world.camX * 0.7;
        const hy = 445 + Math.sin(wx * 0.011 + 1.2) * 28 + Math.cos(wx * 0.023) * 12;
        ctx.lineTo(x, hy);
      }
      ctx.lineTo(W, H);
      ctx.closePath();
      ctx.fill();

      ctx.save();
      const shakeMag = world.shakeTrauma * world.shakeTrauma * 9;
      const sx = shakeMag > 0.2 ? (Math.random() - 0.5) * shakeMag : 0;
      const sy = shakeMag > 0.2 ? (Math.random() - 0.5) * shakeMag : 0;
      ctx.translate(-Math.round(world.camX + sx), Math.round(sy));

      // Draw Tiles (only visible columns)
      const startCol = Math.max(0, Math.floor(world.camX / ts) - 1);
      const endCol = Math.min(world.grid.cols - 1, Math.ceil((world.camX + W) / ts) + 1);
      for (let r = 0; r < world.grid.rows; r++) {
        for (let c = startCol; c <= endCol; c++) {
          const ch = world.grid.cells[r][c];
          if (ch === ".") continue;
          const tx = c * ts;
          const ty = r * ts;
          if (ch === "#") {
            ctx.fillStyle = "#4d2f1e";
            ctx.fillRect(tx, ty, ts, ts);
            ctx.fillStyle = "#22c55e";
            ctx.fillRect(tx, ty, ts, 9);
            ctx.fillStyle = "#4ade80";
            ctx.fillRect(tx, ty, ts, 3);
          } else if (ch === "=") {
            ctx.fillStyle = "#475569";
            ctx.fillRect(tx, ty, ts, ts);
            ctx.strokeStyle = "#334155";
            ctx.lineWidth = 2;
            ctx.strokeRect(tx + 1, ty + 1, ts - 2, ts - 2);
          } else if (ch === "B") {
            ctx.fillStyle = "#b45309";
            ctx.fillRect(tx + 2, ty + 2, ts - 4, ts - 4);
            ctx.strokeStyle = "#fde68a";
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(tx + 6, ty + 6);
            ctx.lineTo(tx + ts - 6, ty + ts - 6);
            ctx.moveTo(tx + ts - 6, ty + 6);
            ctx.lineTo(tx + 6, ty + ts - 6);
            ctx.stroke();
          } else if (ch === "^") {
            ctx.fillStyle = "#ef4444";
            for (let k = 0; k < 2; k++) {
              const bx = tx + k * (ts / 2);
              ctx.beginPath();
              ctx.moveTo(bx + 2, ty + ts);
              ctx.lineTo(bx + ts / 4, ty + 10);
              ctx.lineTo(bx + ts / 2 - 2, ty + ts);
              ctx.closePath();
              ctx.fill();
            }
          }
        }
      }

      // Draw Entities
      for (const ent of world.entities) {
        if (!ent.alive) continue;
        if (ent.x + ent.w < world.camX - 80 || ent.x > world.camX + W + 80) continue;
        const bob = Math.sin(animTime * 4 + ent.originX * 0.05) * 4;
        const cx = ent.x + ent.w / 2;
        const cy = ent.y + ent.h / 2;

        switch (ent.type) {
          case "coin":
            ctx.fillStyle = "#facc15";
            ctx.beginPath();
            ctx.arc(cx, cy + bob, 10, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = "#ca8a04";
            ctx.lineWidth = 2;
            ctx.stroke();
            ctx.fillStyle = "#fef08a";
            ctx.fillRect(cx - 2, cy + bob - 5, 4, 10);
            break;
          case "star": {
            ctx.save();
            ctx.translate(cx, cy + bob);
            ctx.rotate(Math.sin(animTime * 2) * 0.14);
            ctx.fillStyle = "#fde047";
            ctx.strokeStyle = "#b45309";
            ctx.lineWidth = 2;
            ctx.beginPath();
            for (let i = 0; i < 10; i++) {
              const r = i % 2 === 0 ? 15 : 7;
              const a = (Math.PI * i) / 5 - Math.PI / 2;
              if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
              else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
            }
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.restore();
            break;
          }
          case "heart":
            ctx.fillStyle = "#f43f5e";
            ctx.beginPath();
            ctx.arc(cx - 5, cy + bob - 3, 6, 0, Math.PI * 2);
            ctx.arc(cx + 5, cy + bob - 3, 6, 0, Math.PI * 2);
            ctx.moveTo(cx - 11, cy + bob - 1);
            ctx.lineTo(cx, cy + bob + 11);
            ctx.lineTo(cx + 11, cy + bob - 1);
            ctx.fill();
            break;
          case "key":
            ctx.fillStyle = "#fbbf24";
            ctx.strokeStyle = "#78350f";
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(cx - 6, cy + bob, 6, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.fillRect(cx, cy + bob - 2, 13, 4);
            ctx.fillRect(cx + 8, cy + bob + 2, 3, 5);
            break;
          case "door":
            ctx.fillStyle = "#92400e";
            ctx.fillRect(ent.x + 2, ent.y, ent.w - 4, ent.h);
            ctx.strokeStyle = "#fbbf24";
            ctx.lineWidth = 3;
            ctx.strokeRect(ent.x + 5, ent.y + 4, ent.w - 10, ent.h - 8);
            ctx.fillStyle = "#fde047";
            ctx.beginPath();
            ctx.arc(cx, cy, 6, 0, Math.PI * 2);
            ctx.fill();
            break;
          case "switch":
            ctx.fillStyle = "#334155";
            ctx.fillRect(ent.x, ent.y + ent.h - 8, ent.w, 8);
            ctx.fillStyle = ent.activated ? "#10b981" : "#22d3ee";
            ctx.fillRect(ent.x + 4, ent.activated ? ent.y + ent.h - 12 : ent.y + 4, ent.w - 8, ent.activated ? 6 : 12);
            break;
          case "powerup_speed":
          case "powerup_shield":
          case "powerup_magnet":
          case "powerup_jump": {
            const pColor =
              ent.type === "powerup_shield"
                ? "#38bdf8"
                : ent.type === "powerup_speed"
                  ? "#fb923c"
                  : ent.type === "powerup_magnet"
                    ? "#facc15"
                    : "#c084fc";
            ctx.fillStyle = pColor;
            ctx.beginPath();
            ctx.roundRect(ent.x + 2, ent.y + bob + 2, ent.w - 4, ent.h - 4, 8);
            ctx.fill();
            ctx.strokeStyle = "#fff";
            ctx.lineWidth = 2;
            ctx.stroke();
            ctx.fillStyle = "#0f172a";
            ctx.font = "bold 13px sans-serif";
            ctx.textAlign = "center";
            ctx.fillText(
              ent.type === "powerup_shield" ? "S" : ent.type === "powerup_speed" ? "⚡" : ent.type === "powerup_magnet" ? "M" : "↑",
              cx,
              cy + bob + 5,
            );
            break;
          }
          case "spring":
            ctx.fillStyle = "#f59e0b";
            ctx.fillRect(ent.x, ent.y, ent.w, 7);
            ctx.strokeStyle = "#e2e8f0";
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(ent.x + 5, ent.y + 7);
            ctx.lineTo(ent.x + ent.w - 5, ent.y + ent.h);
            ctx.moveTo(ent.x + ent.w - 5, ent.y + 7);
            ctx.lineTo(ent.x + 5, ent.y + ent.h);
            ctx.stroke();
            break;
          case "moving_platform":
            ctx.fillStyle = "#6366f1";
            ctx.beginPath();
            ctx.roundRect(ent.x, ent.y, ent.w, ent.h, 6);
            ctx.fill();
            ctx.fillStyle = "#a5b4fc";
            ctx.fillRect(ent.x + 6, ent.y + 3, ent.w - 12, 4);
            break;
          case "falling_rock":
            ctx.fillStyle = "#64748b";
            ctx.beginPath();
            ctx.roundRect(ent.x, ent.y, ent.w, ent.h, 9);
            ctx.fill();
            ctx.strokeStyle = "#334155";
            ctx.lineWidth = 2;
            ctx.stroke();
            break;
          case "slime":
          case "chaser":
            ctx.fillStyle = ent.hitFlash > 0 ? "#ffffff" : ent.type === "chaser" ? "#f97316" : "#ec4899";
            ctx.beginPath();
            ctx.ellipse(cx, ent.y + ent.h * 0.65, ent.w * 0.48, ent.h * 0.38, 0, Math.PI, 0);
            ctx.lineTo(ent.x + ent.w, ent.y + ent.h);
            ctx.lineTo(ent.x, ent.y + ent.h);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = "#ffffff";
            ctx.fillRect(cx - 8, cy, 5, 5);
            ctx.fillRect(cx + 3, cy, 5, 5);
            ctx.fillStyle = "#0f172a";
            ctx.fillRect(cx - 6, cy + 2, 2, 3);
            ctx.fillRect(cx + 5, cy + 2, 2, 3);
            break;
          case "bat": {
            const wing = Math.sin(animTime * 16) * 8;
            ctx.fillStyle = "#7c3aed";
            ctx.beginPath();
            ctx.moveTo(cx, cy);
            ctx.lineTo(cx - 18, cy - 8 + wing);
            ctx.lineTo(cx - 10, cy + 6);
            ctx.lineTo(cx + 10, cy + 6);
            ctx.lineTo(cx + 18, cy - 8 + wing);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = "#fde047";
            ctx.fillRect(cx - 5, cy - 2, 3, 3);
            ctx.fillRect(cx + 2, cy - 2, 3, 3);
            break;
          }
          case "turret":
            ctx.fillStyle = "#581c87";
            ctx.fillRect(ent.x + 2, ent.y + 8, ent.w - 4, ent.h - 8);
            ctx.fillStyle = "#a855f7";
            ctx.beginPath();
            ctx.arc(cx, ent.y + 10, 12, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = "#e879f9";
            ctx.fillRect(cx - 14, ent.y + 7, 28, 6);
            break;
          case "boss": {
            const isKing = ent.bossKind === "crystal_slime_king";
            const flash = ent.hitFlash > 0 || ent.bossState === "telegraph";
            ctx.fillStyle = flash ? "#fde047" : isKing ? "#7c3aed" : "#15803d";
            ctx.beginPath();
            ctx.roundRect(ent.x, ent.y + 10, ent.w, ent.h - 10, 18);
            ctx.fill();
            // Boss Crown
            ctx.fillStyle = "#facc15";
            ctx.beginPath();
            ctx.moveTo(cx - 18, ent.y + 12);
            ctx.lineTo(cx - 14, ent.y - 4);
            ctx.lineTo(cx - 4, ent.y + 8);
            ctx.lineTo(cx, ent.y - 8);
            ctx.lineTo(cx + 4, ent.y + 8);
            ctx.lineTo(cx + 14, ent.y - 4);
            ctx.lineTo(cx + 18, ent.y + 12);
            ctx.closePath();
            ctx.fill();
            // Eyes
            ctx.fillStyle = "#fff";
            ctx.fillRect(cx - 16, ent.y + 26, 10, 10);
            ctx.fillRect(cx + 6, ent.y + 26, 10, 10);
            ctx.fillStyle = "#ef4444";
            ctx.fillRect(cx - 13, ent.y + 29, 5, 6);
            ctx.fillRect(cx + 9, ent.y + 29, 5, 6);
            break;
          }
          case "checkpoint":
            ctx.fillStyle = "#cbd5e1";
            ctx.fillRect(cx - 2, ent.y, 4, ent.h);
            ctx.fillStyle = ent.activated ? "#10b981" : "#64748b";
            ctx.beginPath();
            ctx.moveTo(cx + 2, ent.y + 2);
            ctx.lineTo(cx + 22, ent.y + 10);
            ctx.lineTo(cx + 2, ent.y + 18);
            ctx.closePath();
            ctx.fill();
            break;
          case "goal": {
            const bossAlive = world.entities.some((b) => b.alive && b.type === "boss");
            ctx.fillStyle = "#e2e8f0";
            ctx.fillRect(cx - 2, ent.y, 5, ent.h);
            ctx.fillStyle = bossAlive ? "#64748b" : "#10b981";
            ctx.beginPath();
            ctx.moveTo(cx + 3, ent.y + 2);
            ctx.lineTo(cx + 30, ent.y + 14);
            ctx.lineTo(cx + 3, ent.y + 26);
            ctx.closePath();
            ctx.fill();
            if (!bossAlive) {
              ctx.fillStyle = "rgba(16,185,129,0.28)";
              ctx.beginPath();
              ctx.arc(cx, ent.y + ent.h / 2, 26 + Math.sin(animTime * 4) * 3, 0, Math.PI * 2);
              ctx.fill();
            }
            break;
          }
        }
      }

      // Draw Projectiles
      for (const pr of world.projectiles) {
        ctx.fillStyle = pr.color;
        ctx.beginPath();
        ctx.arc(pr.x, pr.y, pr.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }

      // Draw Player with active Skin + Squash-and-Stretch
      const p = world.player;
      const skin = SPARK_QUEST_SKINS.find((s) => s.id === progressRef.current.equippedSkin) ?? SPARK_QUEST_SKINS[0];
      const blink = p.invulnTimer > 0 && Math.floor(animTime * 16) % 2 === 0;
      if (!blink) {
        ctx.save();
        ctx.translate(p.x + p.w / 2, p.y + p.h);
        ctx.scale(p.facing * p.squashX, p.squashY);

        // Cape
        ctx.fillStyle = skin.capeColor;
        ctx.beginPath();
        ctx.moveTo(-6, -p.h + 10);
        ctx.lineTo(-16, -6);
        ctx.lineTo(-4, -8);
        ctx.closePath();
        ctx.fill();

        // Body
        ctx.fillStyle = skin.bodyColor;
        ctx.beginPath();
        ctx.roundRect(-p.w / 2, -p.h, p.w, p.h, 7);
        ctx.fill();
        ctx.strokeStyle = "#0f172a";
        ctx.lineWidth = 2;
        ctx.stroke();

        // Visor + Eye
        ctx.fillStyle = skin.visorColor;
        ctx.beginPath();
        ctx.roundRect(-2, -p.h + 7, 13, 8, 3);
        ctx.fill();
        ctx.fillStyle = "#0f172a";
        ctx.fillRect(6, -p.h + 9, 3, 4);

        if (p.hasShield) {
          ctx.strokeStyle = "rgba(56,189,248,0.85)";
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(0, -p.h / 2, 23, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Draw Pooled Particles
      for (const pt of world.particles) {
        if (!pt.active) continue;
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.color;
        ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
      }
      ctx.globalAlpha = 1;

      ctx.restore();
    };

    const tick = (now: number) => {
      const rawDt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (screenRef.current === "playing" && worldRef.current) {
        const w = worldRef.current;
        const keys = keysHeldRef.current;

        // Read Gamepad API
        let gpLeft = false;
        let gpRight = false;
        let gpJumpHeld = false;
        let gpDash = false;
        const pads = navigator.getGamepads?.() ?? [];
        const gp = pads[0];
        if (gp) {
          const ax = gp.axes[0] ?? 0;
          gpLeft = ax < -0.35 || Boolean(gp.buttons[14]?.pressed);
          gpRight = ax > 0.35 || Boolean(gp.buttons[15]?.pressed);
          gpJumpHeld = Boolean(gp.buttons[0]?.pressed);
          gpDash = Boolean(gp.buttons[1]?.pressed || gp.buttons[2]?.pressed);
          if (gpJumpHeld && !prevGamepadJumpRef.current) jumpJustPressedRef.current = true;
          if (gpDash && !prevGamepadDashRef.current) dashJustPressedRef.current = true;
          prevGamepadJumpRef.current = gpJumpHeld;
          prevGamepadDashRef.current = gpDash;
        }

        const input: SQInput = {
          left: keys.has("ArrowLeft") || keys.has("KeyA") || touchStateRef.current.left || gpLeft,
          right: keys.has("ArrowRight") || keys.has("KeyD") || touchStateRef.current.right || gpRight,
          jumpHeld:
            keys.has("Space") ||
            keys.has("ArrowUp") ||
            keys.has("KeyW") ||
            touchStateRef.current.jumpHeld ||
            gpJumpHeld,
          jumpJustPressed: jumpJustPressedRef.current,
          dashJustPressed: dashJustPressedRef.current,
        };
        jumpJustPressedRef.current = false;
        dashJustPressedRef.current = false;

        stepSQWorld(w, input, rawDt, progressRef.current.upgrades);

        // Process SFX events
        for (const ev of w.events) {
          if (ev === "jump" || ev === "spring") audioEngine.playPreset("jump");
          else if (ev === "coin" || ev === "star" || ev === "powerup" || ev === "unlock" || ev === "checkpoint") {
            audioEngine.playPreset("coin");
          } else if (ev === "hit" || ev === "hurt" || ev === "boss_hit") audioEngine.playPreset("hit");
          else if (ev === "win") audioEngine.playPreset("win");
          else if (ev === "lose") audioEngine.playPreset("lose");
        }

        // Handle Win / Loss Transitions
        if (w.status === "won") {
          const stars = computeSQStars(w);
          const nextProg = recordLevelCompletion(
            progressRef.current,
            w.level.id,
            w.level.levelIndex,
            stars,
            w.coinsCollected,
            w.elapsed,
          );
          setProgress(nextProg);
          const isFinalBoss = w.level.levelIndex === 10;
          setWinSummary({
            stars,
            coins: w.coinsCollected,
            elapsed: w.elapsed,
            levelName: w.level.name,
            isFinalBoss,
          });
          setScreen(isFinalBoss ? "victory" : "win");
        } else if (w.status === "lost") {
          setScreen("gameover");
        }

        // Throttle HUD React updates to ~10 Hz
        hudTimer += rawDt;
        if (hudTimer >= 0.1) {
          hudTimer = 0;
          const boss = w.entities.find((e) => e.type === "boss" && e.alive);
          setHud({
            health: w.health,
            maxHealth: w.maxHealth,
            lives: w.lives,
            coins: w.coinsCollected,
            stars: w.starsCollected,
            elapsed: Math.floor(w.elapsed),
            hasKey: w.keysHeld.length > 0,
            hasShield: w.player.hasShield,
            speedBoost: w.player.speedBoostTimer > 0,
            magnet: w.player.magnetTimer > 0,
            extraJump: w.player.extraJumpTimer > 0,
            bossName: boss ? (boss.bossKind === "crystal_slime_king" ? "Crystal Slime King" : "Moss Guardian") : null,
            bossHp: boss?.hp ?? 0,
            bossMaxHp: boss?.maxHp ?? 0,
          });
        }

        const ctx = canvasRef.current?.getContext("2d");
        if (ctx) drawWorld(ctx, w, now / 1000);
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const totalStars = Object.values(progress.starsByLevel).reduce((a, b) => a + b, 0);
  const currentLevelDef = SPARK_QUEST_WORLD1_LEVELS[activeLevelIndex - 1] ?? SPARK_QUEST_WORLD1_LEVELS[0];

  return (
    <div
      data-testid="spark-quest-modal"
      className="fixed inset-0 z-50 bg-[#071122] text-slate-100 flex flex-col select-none overflow-hidden"
    >
      {/* TITLE SCREEN */}
      {screen === "title" && (
        <div className="relative flex-1 flex flex-col items-center justify-center p-6 bg-gradient-to-b from-[#0b1f3a] via-[#0e345c] to-[#114842]">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Spark Quest"
            className="absolute top-5 right-5 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900/75 border border-slate-700 text-xs font-semibold hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
            Exit to Studio
          </button>

          <div className="max-w-xl w-full text-center space-y-6">
            {/* Custom SVG Emblem */}
            <svg viewBox="0 0 260 90" className="w-64 h-24 mx-auto drop-shadow-xl">
              <polygon points="130,6 105,40 130,74 155,40" fill="#38bdf8" stroke="#bae6fd" strokeWidth="3" />
              <polygon points="130,6 142,40 130,74" fill="#0284c7" opacity="0.7" />
              <polygon points="82,34 86,43 96,44 88,50 90,60 82,55 74,60 76,50 68,44 78,43" fill="#facc15" />
              <polygon points="178,34 182,43 192,44 184,50 186,60 178,55 170,60 172,50 164,44 174,43" fill="#facc15" />
            </svg>

            <div>
              <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-white">
                Spark Quest: Crystal Kingdom
              </h1>
              <p className="text-sky-200 mt-2 text-sm sm:text-base">
                5 Worlds · 50 Levels · World 1 Green Meadow (10 Levels + 2 Bosses) Ready Now
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 text-xs text-amber-200 tabular-nums">
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <Coins className="w-4 h-4 text-amber-400" />
                {progress.coins} Coins
              </span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <Star className="w-4 h-4 text-yellow-400 fill-yellow-400" />
                {totalStars} / 30 World 1 Stars
              </span>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <button
                type="button"
                data-start="true"
                data-testid="sq-play-btn"
                onClick={() => startLevel(progress.unlockedLevel || 1)}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl bg-amber-500 text-slate-950 font-display font-bold text-base hover:bg-amber-400 shadow-lg"
              >
                <Play className="w-5 h-5 fill-slate-950" />
                Play Level {progress.unlockedLevel}
              </button>
              <button
                type="button"
                data-testid="sq-map-btn"
                onClick={() => setScreen("world_map")}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-slate-900/80 border border-slate-700 font-semibold text-sm hover:border-sky-400"
              >
                <Crown className="w-4 h-4 text-emerald-400" />
                World Map (50 Levels)
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                data-testid="sq-shop-btn"
                onClick={() => {
                  setShopFeedback(null);
                  setScreen("shop");
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900/75 border border-slate-700 text-xs font-semibold hover:border-amber-400"
              >
                <ShoppingBag className="w-4 h-4 text-amber-400" />
                Crystal Shop
              </button>
              <button
                type="button"
                onClick={() => setScreen("settings")}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900/75 border border-slate-700 text-xs font-semibold hover:border-sky-400"
              >
                <Settings className="w-4 h-4 text-sky-400" />
                Settings
              </button>
              <button
                type="button"
                onClick={() => setScreen("credits")}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900/75 border border-slate-700 text-xs font-semibold hover:border-emerald-400"
              >
                <Award className="w-4 h-4 text-emerald-400" />
                Credits
              </button>
              <button
                type="button"
                onClick={onEditCopy}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-sky-500/20 border border-sky-400/50 text-sky-200 text-xs font-semibold hover:bg-sky-500/30"
              >
                <Wrench className="w-4 h-4" />
                Edit Copy in SparkForge
              </button>
            </div>

            <p className="text-xs text-sky-200/80">
              WASD / Arrows Move · Space Jump &amp; Double Jump · Shift Dash · P Pause · Gamepad &amp; Touch Supported
            </p>
          </div>
        </div>
      )}

      {/* WORLD MAP (5 Worlds × 10 = 50 Levels) */}
      {screen === "world_map" && (
        <div className="flex-1 flex flex-col max-w-5xl w-full mx-auto p-5 overflow-y-auto">
          <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-800">
            <button
              type="button"
              onClick={() => setScreen("title")}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs font-semibold hover:bg-slate-800"
            >
              <ChevronLeft className="w-4 h-4" />
              Title
            </button>
            <h2 className="font-display text-xl font-bold">Crystal Kingdom Map · 50 Levels</h2>
            <button
              type="button"
              onClick={() => {
                setShopFeedback(null);
                setScreen("shop");
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-amber-500 text-slate-950 text-xs font-bold"
            >
              <Coins className="w-4 h-4" />
              {progress.coins} · Shop
            </button>
          </div>

          {/* 5 World Tabs */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 my-4">
            {SPARK_QUEST_WORLDS.map((w) => (
              <button
                key={w.id}
                type="button"
                onClick={() => setSelectedWorld(w.worldIndex)}
                className={`p-3 rounded-xl border text-left transition-colors ${
                  selectedWorld === w.worldIndex
                    ? "bg-slate-800 border-amber-400 text-white"
                    : "bg-slate-900/70 border-slate-800 text-slate-300 hover:border-slate-600"
                }`}
              >
                <div className="text-[11px] font-semibold text-slate-400">
                  World {w.worldIndex} · 10 Levels
                </div>
                <div className="font-display font-bold text-sm mt-0.5 truncate">{w.name}</div>
                <div className="text-[11px] mt-1" style={{ color: w.implemented ? "#34d399" : "#94a3b8" }}>
                  {w.implemented ? "Playable Now" : "Coming Soon"}
                </div>
              </button>
            ))}
          </div>

          {/* 10 Level Grid for selected world */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 mt-1">
            {SPARK_QUEST_ALL_50_SLOTS.filter((s) => s.worldIndex === selectedWorld).map((slot) => {
              const unlocked = slot.implemented && slot.levelIndex <= progress.unlockedLevel;
              const stars = progress.starsByLevel[slot.id] ?? 0;
              const bestTime = progress.bestTimeByLevel[slot.id];
              return (
                <button
                  key={slot.id}
                  type="button"
                  disabled={!unlocked}
                  onClick={() => unlocked && startLevel(slot.levelIndex)}
                  className={`p-4 rounded-xl border text-left flex flex-col justify-between gap-3 transition-colors ${
                    unlocked
                      ? "bg-slate-900 border-slate-700 hover:border-amber-400"
                      : "bg-slate-950/70 border-slate-800/80 opacity-60 cursor-not-allowed"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between text-xs text-slate-400">
                      <span className="font-mono">
                        W{slot.worldIndex}-{slot.levelIndex}
                      </span>
                      {slot.isBoss ? (
                        <Crown className="w-4 h-4 text-rose-400" />
                      ) : !unlocked ? (
                        <Lock className="w-3.5 h-3.5" />
                      ) : null}
                    </div>
                    <div className="font-display font-bold text-sm text-white mt-1 leading-snug">
                      {slot.name}
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-800 text-xs">
                    <div className="flex items-center gap-0.5">
                      {[1, 2, 3].map((n) => (
                        <Star
                          key={n}
                          className={`w-3.5 h-3.5 ${
                            n <= stars ? "text-yellow-400 fill-yellow-400" : "text-slate-700"
                          }`}
                        />
                      ))}
                    </div>
                    <span className="text-[11px] text-slate-400 tabular-nums">
                      {bestTime !== undefined ? `${bestTime}s` : slot.implemented ? (unlocked ? "Ready" : "Locked") : "Soon"}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* SHOP */}
      {screen === "shop" && (
        <div className="flex-1 flex flex-col max-w-4xl w-full mx-auto p-6 overflow-y-auto space-y-5">
          <div className="flex items-center justify-between border-b border-slate-800 pb-4">
            <button
              type="button"
              onClick={() => setScreen(worldRef.current ? "paused" : "world_map")}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs font-semibold"
            >
              <ChevronLeft className="w-4 h-4" />
              Back
            </button>
            <h2 className="font-display text-xl font-bold flex items-center gap-2">
              <ShoppingBag className="w-5 h-5 text-amber-400" />
              Crystal Kingdom Shop
            </h2>
            <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-slate-900 border border-amber-500/40 text-amber-300 font-bold text-sm tabular-nums">
              <Coins className="w-4 h-4 text-amber-400" />
              {progress.coins}
            </div>
          </div>

          {shopFeedback && (
            <div className="px-4 py-2.5 rounded-lg bg-sky-500/15 border border-sky-500/40 text-sky-200 text-xs font-semibold">
              {shopFeedback}
            </div>
          )}

          <div>
            <h3 className="font-display font-semibold text-sm text-slate-300 mb-3">Hero Skins</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {SPARK_QUEST_SKINS.map((skin) => {
                const owned = progress.ownedSkins.includes(skin.id);
                const equipped = progress.equippedSkin === skin.id;
                return (
                  <div
                    key={skin.id}
                    className={`p-4 rounded-xl border flex flex-col justify-between gap-3 ${
                      equipped ? "bg-slate-800 border-amber-400" : "bg-slate-900 border-slate-800"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className="w-10 h-10 rounded-lg border-2 border-slate-950 shrink-0"
                        style={{ backgroundColor: skin.bodyColor, boxShadow: `inset -6px 0 0 ${skin.capeColor}` }}
                      />
                      <div>
                        <div className="font-display font-bold text-sm">{skin.name}</div>
                        <div className="text-xs text-slate-400">
                          {owned ? (equipped ? "Equipped" : "Owned") : `${skin.cost} Coins`}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const res = purchaseShopSkin(progress, skin.id);
                        setProgress(res.progress);
                        setShopFeedback(res.message);
                      }}
                      className={`w-full py-2 rounded-lg text-xs font-bold ${
                        equipped
                          ? "bg-emerald-500 text-slate-950"
                          : owned
                            ? "bg-slate-700 hover:bg-slate-600 text-white"
                            : "bg-amber-500 hover:bg-amber-400 text-slate-950"
                      }`}
                    >
                      {equipped ? "Equipped" : owned ? "Equip" : `Buy (${skin.cost})`}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          <div>
            <h3 className="font-display font-semibold text-sm text-slate-300 mb-3">Knight Upgrades</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {SPARK_QUEST_UPGRADES.map((up) => {
                const owned = progress.upgrades[up.id];
                return (
                  <div
                    key={up.id}
                    className={`p-4 rounded-xl border flex flex-col justify-between gap-3 ${
                      owned ? "bg-emerald-950/30 border-emerald-500/40" : "bg-slate-900 border-slate-800"
                    }`}
                  >
                    <div>
                      <div className="font-display font-bold text-sm">{up.name}</div>
                      <p className="text-xs text-slate-400 mt-1">{up.description}</p>
                    </div>
                    <button
                      type="button"
                      disabled={owned}
                      onClick={() => {
                        const res = purchaseShopUpgrade(progress, up.id);
                        setProgress(res.progress);
                        setShopFeedback(res.message);
                      }}
                      className={`w-full py-2 rounded-lg text-xs font-bold ${
                        owned ? "bg-emerald-500/20 text-emerald-300" : "bg-amber-500 hover:bg-amber-400 text-slate-950"
                      }`}
                    >
                      {owned ? "Unlocked" : `Unlock (${up.cost} Coins)`}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* SETTINGS */}
      {screen === "settings" && (
        <div className="flex-1 flex flex-col items-center justify-center p-6">
          <div className="max-w-md w-full bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold">Spark Quest Settings</h2>
              <button
                type="button"
                onClick={() => setScreen(worldRef.current ? "paused" : "title")}
                className="px-3 py-1.5 rounded-lg bg-slate-800 text-xs font-semibold"
              >
                Done
              </button>
            </div>

            <label className="flex items-center justify-between p-3 rounded-xl bg-slate-950 border border-slate-800 text-sm">
              <span>Mute Sound &amp; Music</span>
              <input
                type="checkbox"
                checked={progress.muted}
                onChange={() => setProgress((prev) => saveSparkQuestProgress({ ...prev, muted: !prev.muted }))}
                className="w-4 h-4 accent-amber-500"
              />
            </label>

            <label className="flex items-center justify-between p-3 rounded-xl bg-slate-950 border border-slate-800 text-sm">
              <span>On-Screen Touch Controls</span>
              <input
                type="checkbox"
                checked={touchControls}
                onChange={(e) => setTouchControls(e.target.checked)}
                className="w-4 h-4 accent-amber-500"
              />
            </label>

            <div className="pt-2 border-t border-slate-800 space-y-2">
              {!confirmReset ? (
                <button
                  type="button"
                  data-testid="sq-reset-progress-btn"
                  onClick={() => setConfirmReset(true)}
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl border border-rose-500/40 text-rose-300 text-xs font-semibold hover:bg-rose-500/10"
                >
                  <Trash2 className="w-4 h-4" />
                  Reset Campaign Progress
                </button>
              ) : (
                <div className="p-3 rounded-xl bg-rose-950/40 border border-rose-500/50 space-y-2 text-xs">
                  <p className="text-rose-200">Reset unlocked levels, stars, coins, and shop items?</p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setProgress(resetSparkQuestProgress());
                        setConfirmReset(false);
                      }}
                      className="flex-1 py-1.5 rounded-lg bg-rose-500 text-white font-bold"
                    >
                      Yes, Reset
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="flex-1 py-1.5 rounded-lg bg-slate-800 text-slate-200 font-semibold"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* CREDITS */}
      {screen === "credits" && (
        <div className="flex-1 flex flex-col items-center justify-center p-6">
          <div className="max-w-md w-full bg-slate-900 border border-slate-800 rounded-2xl p-6 text-center space-y-4">
            <Sparkles className="w-8 h-8 text-amber-400 mx-auto" />
            <h2 className="font-display text-xl font-bold">Spark Quest: Crystal Kingdom</h2>
            <p className="text-xs text-slate-300 leading-relaxed">
              Built with 100% original SparkForge procedural graphics, Web Audio chiptune synthesis, and editable SparkForge scene levels.
            </p>
            <p className="text-xs text-slate-400">
              World 1 (Green Meadow, 10 Levels + 2 Bosses) complete. Worlds 2–5 reserved for upcoming expansions.
            </p>
            <button
              type="button"
              onClick={() => setScreen("title")}
              className="px-5 py-2 rounded-xl bg-amber-500 text-slate-950 font-bold text-sm"
            >
              Back to Title
            </button>
          </div>
        </div>
      )}

      {/* GAMEPLAY VIEWPORT + WORLD-MATCHED HUD */}
      {(screen === "playing" || screen === "paused" || screen === "win" || screen === "gameover" || screen === "victory") && (
        <div className="relative flex-1 flex items-center justify-center bg-[#060d19] p-1 sm:p-2">
          <canvas
            ref={canvasRef}
            width={960}
            height={560}
            data-testid="sq-game-canvas"
            className="w-full h-full max-w-[1440px] max-h-[92vh] aspect-[12/7] rounded-xl border border-slate-800 shadow-2xl bg-[#0b1f3a] object-contain"
          />

          {/* Compact Corner HUD Clusters (pointer-events-none wrapper) */}
          <div className="fixed inset-0 pointer-events-none p-3 sm:p-5 flex flex-col justify-between">
            <div className="flex items-start justify-between gap-3">
              {/* Top-left Health, Lives, Level */}
              <div className="pointer-events-auto bg-[#0b1628]/90 border border-slate-700/80 rounded-xl px-3.5 py-2 flex items-center gap-3 shadow-lg">
                <div>
                  <div className="text-[11px] font-semibold text-sky-300">
                    W1-{activeLevelIndex} · {currentLevelDef.name}
                  </div>
                  <div className="flex items-center gap-1.5 mt-1">
                    {Array.from({ length: hud.maxHealth }, (_, i) => (
                      <Heart
                        key={i}
                        className={`w-4 h-4 ${
                          i < hud.health ? "text-rose-500 fill-rose-500" : "text-slate-700"
                        }`}
                      />
                    ))}
                    <span className="text-xs font-bold text-slate-200 ml-1 tabular-nums">
                      ×{hud.lives}
                    </span>
                    {hud.hasKey && <span className="text-xs font-bold text-amber-300 ml-1">KEY</span>}
                    {hud.hasShield && <span className="text-xs font-bold text-sky-300 ml-1">SHIELD</span>}
                  </div>
                </div>
              </div>

              {/* Boss HP Bar */}
              {hud.bossName && hud.bossHp > 0 && (
                <div className="bg-[#1b0c2e]/90 border border-purple-500/60 rounded-xl px-4 py-2 min-w-[210px] sm:min-w-[290px] shadow-lg text-center">
                  <div className="text-xs font-display font-bold text-purple-200 flex items-center justify-between">
                    <span>{hud.bossName}</span>
                    <span className="tabular-nums">
                      {hud.bossHp}/{hud.bossMaxHp}
                    </span>
                  </div>
                  <div className="h-2.5 bg-slate-900 rounded-full overflow-hidden mt-1.5 border border-purple-900">
                    <div
                      className="h-full bg-gradient-to-r from-rose-500 to-fuchsia-400 transition-all"
                      style={{ width: `${Math.max(0, (hud.bossHp / Math.max(1, hud.bossMaxHp)) * 100)}%` }}
                    />
                  </div>
                </div>
              )}

              {/* Top-right Coins, Stars, Timer & Utility Buttons */}
              <div className="pointer-events-auto bg-[#0b1628]/90 border border-slate-700/80 rounded-xl px-3 py-2 flex items-center gap-3 shadow-lg">
                <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-300 tabular-nums">
                  <Coins className="w-4 h-4 text-amber-400" />
                  {hud.coins}
                </span>
                <div className="flex items-center gap-0.5">
                  {[1, 2, 3].map((n) => (
                    <Star
                      key={n}
                      className={`w-4 h-4 ${
                        n <= hud.stars ? "text-yellow-400 fill-yellow-400" : "text-slate-700"
                      }`}
                    />
                  ))}
                </div>
                <span className="text-xs font-mono font-bold text-slate-200 tabular-nums">
                  {hud.elapsed}s
                </span>
                <button
                  type="button"
                  tabIndex={-1}
                  aria-label="Toggle Mute"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    setProgress((prev) => saveSparkQuestProgress({ ...prev, muted: !prev.muted }));
                  }}
                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"
                >
                  {progress.muted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
                </button>
                <button
                  type="button"
                  tabIndex={-1}
                  aria-label="Pause Game"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    setScreen("paused");
                  }}
                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"
                >
                  <Pause className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Bottom area: Tutorial Hint + Optional Touch Controls */}
            <div className="flex items-end justify-between gap-3">
              {touchControls ? (
                <div className="pointer-events-auto flex items-center gap-2">
                  <button
                    type="button"
                    aria-label="Move Left"
                    onPointerDown={() => { touchStateRef.current.left = true; }}
                    onPointerUp={() => { touchStateRef.current.left = false; }}
                    onPointerLeave={() => { touchStateRef.current.left = false; }}
                    className="w-14 h-14 rounded-2xl bg-slate-900/85 border border-slate-600 flex items-center justify-center active:bg-amber-500 active:text-slate-950"
                  >
                    <ChevronLeft className="w-7 h-7" />
                  </button>
                  <button
                    type="button"
                    aria-label="Move Right"
                    onPointerDown={() => { touchStateRef.current.right = true; }}
                    onPointerUp={() => { touchStateRef.current.right = false; }}
                    onPointerLeave={() => { touchStateRef.current.right = false; }}
                    className="w-14 h-14 rounded-2xl bg-slate-900/85 border border-slate-600 flex items-center justify-center active:bg-amber-500 active:text-slate-950"
                  >
                    <ChevronRight className="w-7 h-7" />
                  </button>
                </div>
              ) : (
                <div />
              )}

              {currentLevelDef.tutorialHint && hud.elapsed < 12 && screen === "playing" && (
                <div className="bg-[#0b1628]/90 border border-sky-500/40 rounded-xl px-4 py-2 text-xs text-sky-100 text-center max-w-md shadow-lg">
                  {currentLevelDef.tutorialHint}
                </div>
              )}

              {touchControls ? (
                <div className="pointer-events-auto flex items-center gap-2">
                  {progress.upgrades.dashUnlocked && (
                    <button
                      type="button"
                      onPointerDown={() => { dashJustPressedRef.current = true; }}
                      className="px-4 h-14 rounded-2xl bg-sky-500/90 text-slate-950 font-bold text-xs"
                    >
                      DASH
                    </button>
                  )}
                  <button
                    type="button"
                    aria-label="Jump"
                    onPointerDown={() => {
                      jumpJustPressedRef.current = true;
                      touchStateRef.current.jumpHeld = true;
                    }}
                    onPointerUp={() => { touchStateRef.current.jumpHeld = false; }}
                    onPointerLeave={() => { touchStateRef.current.jumpHeld = false; }}
                    className="w-16 h-16 rounded-2xl bg-amber-500 text-slate-950 font-bold text-xs shadow-lg"
                  >
                    JUMP
                  </button>
                </div>
              ) : (
                <div />
              )}
            </div>
          </div>

          {/* PAUSE MODAL */}
          {screen === "paused" && (
            <div className="fixed inset-0 z-20 bg-slate-950/75 flex items-center justify-center p-4">
              <div className="bg-[#11192b] border border-slate-700 rounded-2xl p-6 max-w-sm w-full text-center space-y-4 shadow-2xl">
                <h3 className="font-display text-xl font-bold">Game Paused</h3>
                <div className="space-y-2.5">
                  <button
                    type="button"
                    onClick={() => setScreen("playing")}
                    className="w-full py-2.5 rounded-xl bg-amber-500 text-slate-950 font-bold text-sm"
                  >
                    Resume
                  </button>
                  <button
                    type="button"
                    onClick={() => startLevel(activeLevelIndex)}
                    className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 font-semibold text-sm"
                  >
                    Restart Level
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShopFeedback(null);
                      setScreen("shop");
                    }}
                    className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 font-semibold text-sm"
                  >
                    Open Shop ({progress.coins} Coins)
                  </button>
                  <button
                    type="button"
                    onClick={() => setScreen("world_map")}
                    className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 font-semibold text-sm"
                  >
                    World Map
                  </button>
                  <button
                    type="button"
                    onClick={onEditCopy}
                    className="w-full py-2.5 rounded-xl bg-sky-500/20 border border-sky-400/50 text-sky-200 font-semibold text-sm"
                  >
                    Edit Copy in SparkForge
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    className="w-full py-2 rounded-xl border border-slate-700 text-slate-300 text-xs font-semibold"
                  >
                    Exit to Home
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* LEVEL WIN SCREEN (1–3 Stars) */}
          {screen === "win" && winSummary && (
            <div className="fixed inset-0 z-20 bg-slate-950/75 flex items-center justify-center p-4">
              <div className="bg-[#11192b] border border-emerald-500/50 rounded-2xl p-6 max-w-md w-full text-center space-y-5 shadow-2xl">
                <div>
                  <div className="text-xs font-semibold text-emerald-400">STAGE CLEAR</div>
                  <h3 className="font-display text-2xl font-bold mt-1">{winSummary.levelName}</h3>
                </div>

                <div className="flex items-center justify-center gap-3">
                  {[1, 2, 3].map((n) => (
                    <Star
                      key={n}
                      className={`w-10 h-10 ${
                        n <= winSummary.stars ? "text-yellow-400 fill-yellow-400" : "text-slate-700"
                      }`}
                    />
                  ))}
                </div>

                <div className="grid grid-cols-3 gap-2 text-xs bg-slate-900/90 border border-slate-800 rounded-xl p-3 tabular-nums">
                  <div>
                    <div className="text-slate-400">Time</div>
                    <div className="font-bold text-sm text-white mt-0.5">{winSummary.elapsed.toFixed(1)}s</div>
                  </div>
                  <div>
                    <div className="text-slate-400">Coins Earned</div>
                    <div className="font-bold text-sm text-amber-400 mt-0.5">+{winSummary.coins}</div>
                  </div>
                  <div>
                    <div className="text-slate-400">Total Coins</div>
                    <div className="font-bold text-sm text-emerald-400 mt-0.5">{progress.coins}</div>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-2.5">
                  <button
                    type="button"
                    data-start="true"
                    onClick={() => startLevel(Math.min(10, activeLevelIndex + 1))}
                    className="flex-1 py-3 rounded-xl bg-emerald-500 text-slate-950 font-bold text-sm hover:bg-emerald-400"
                  >
                    Next Level
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShopFeedback(null);
                      setScreen("shop");
                    }}
                    className="px-4 py-3 rounded-xl bg-amber-500 text-slate-950 font-bold text-sm"
                  >
                    Shop
                  </button>
                  <button
                    type="button"
                    onClick={() => startLevel(activeLevelIndex)}
                    className="px-4 py-3 rounded-xl bg-slate-800 font-semibold text-sm"
                  >
                    Replay
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* GAME OVER */}
          {screen === "gameover" && (
            <div className="fixed inset-0 z-20 bg-slate-950/75 flex items-center justify-center p-4">
              <div className="bg-[#11192b] border border-rose-500/50 rounded-2xl p-6 max-w-sm w-full text-center space-y-4 shadow-2xl">
                <h3 className="font-display text-2xl font-bold text-rose-400">Out of Hearts!</h3>
                <p className="text-xs text-slate-300">
                  Tip: Use Double Jump in mid-air or visit the Crystal Shop for an extra Heart!
                </p>
                <div className="flex flex-col gap-2.5">
                  <button
                    type="button"
                    data-start="true"
                    onClick={() => startLevel(activeLevelIndex)}
                    className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-amber-500 text-slate-950 font-bold text-sm"
                  >
                    <RotateCcw className="w-4 h-4" />
                    Retry Level
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShopFeedback(null);
                      setScreen("shop");
                    }}
                    className="w-full py-2.5 rounded-xl bg-slate-800 font-semibold text-sm"
                  >
                    Crystal Shop
                  </button>
                  <button
                    type="button"
                    onClick={() => setScreen("world_map")}
                    className="w-full py-2.5 rounded-xl border border-slate-700 text-xs font-semibold"
                  >
                    World Map
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* WORLD 1 VICTORY CELEBRATION */}
          {screen === "victory" && winSummary && (
            <div className="fixed inset-0 z-20 bg-slate-950/85 flex items-center justify-center p-4">
              <div className="bg-[#11192b] border border-amber-400 rounded-2xl p-7 max-w-md w-full text-center space-y-5 shadow-2xl">
                <Trophy className="w-12 h-12 text-amber-400 mx-auto" />
                <div>
                  <div className="text-xs font-bold text-amber-400">WORLD 1 COMPLETE!</div>
                  <h3 className="font-display text-2xl font-bold mt-1">
                    Crystal Slime King Defeated!
                  </h3>
                  <p className="text-xs text-slate-300 mt-1.5">
                    Green Meadow is saved! Collect remaining Hidden Stars across all 10 levels or remix this game in the SparkForge Editor.
                  </p>
                </div>
                <div className="flex items-center justify-center gap-3">
                  {[1, 2, 3].map((n) => (
                    <Star
                      key={n}
                      className={`w-9 h-9 ${
                        n <= winSummary.stars ? "text-yellow-400 fill-yellow-400" : "text-slate-700"
                      }`}
                    />
                  ))}
                </div>
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <button
                    type="button"
                    onClick={() => setScreen("world_map")}
                    className="flex-1 py-3 rounded-xl bg-amber-500 text-slate-950 font-bold text-sm"
                  >
                    World Map
                  </button>
                  <button
                    type="button"
                    onClick={onEditCopy}
                    className="flex-1 py-3 rounded-xl bg-sky-500 text-slate-950 font-bold text-sm"
                  >
                    Edit Copy in Studio
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
