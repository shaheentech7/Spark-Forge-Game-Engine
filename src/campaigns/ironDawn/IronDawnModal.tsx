import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Award,
  Crosshair,
  Gamepad2,
  Heart,
  Lock,
  Pause,
  Play,
  RotateCcw,
  Shield,
  ShoppingBag,
  Star,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  Wrench,
  X,
} from "lucide-react";
import { audioEngine } from "../../engine/audio";
import { IRON_DAWN_MISSIONS, IRON_DAWN_STAGES, getIronDawnStage } from "./levels";
import {
  IRON_DAWN_ACHIEVEMENTS,
  IRON_DAWN_HERO_SKINS,
  IRON_DAWN_UPGRADE_ITEMS,
  IRON_DAWN_WEAPON_SKINS,
  loadIronDawnProgress,
  purchaseIronDawnSkin,
  purchaseIronDawnUpgrade,
  recordIronDawnStageClear,
  resetIronDawnProgress,
  setIronDawnSettings,
} from "./progressStore";
import {
  IDPlayerInput,
  IDWorldState,
  IRON_DAWN_VIEW_H,
  IRON_DAWN_VIEW_W,
  IRON_DAWN_WEAPONS,
  computeIDStars,
  createEmptyIDInput,
  createIDWorld,
  renderIDWorld,
  stepIDWorld,
} from "./engine2d";
import { IronDawnDifficulty, IronDawnProgress } from "./types";

type ScreenMode =
  | "title"
  | "missions"
  | "playing"
  | "paused"
  | "win"
  | "gameover"
  | "victory"
  | "shop"
  | "achievements"
  | "credits";

interface IronDawnModalProps {
  onClose: () => void;
  onEditCopy: () => void;
}

interface HudSnap {
  hp: number;
  maxHp: number;
  armor: number;
  lives: number;
  weaponLabel: string;
  ammoLabel: string;
  grenades: number;
  score: number;
  combo: number;
  medals: number;
  elapsed: number;
  bossName: string | null;
  bossHp: number;
  bossMaxHp: number;
  bossPhase: number;
  banner: string | null;
  p2Hp?: number;
  p2MaxHp?: number;
  p2Lives?: number;
}

export const IronDawnModal: React.FC<IronDawnModalProps> = ({ onClose, onEditCopy }) => {
  const [progress, setProgress] = useState<IronDawnProgress>(() => loadIronDawnProgress());
  const [screen, setScreen] = useState<ScreenMode>("title");
  const [selectedMission, setSelectedMission] = useState<number>(1);
  const [activeStageIdx, setActiveStageIdx] = useState<number>(1);
  const [shopMsg, setShopMsg] = useState<string | null>(null);
  const [winInfo, setWinInfo] = useState<{
    stars: number;
    score: number;
    medals: number;
    kills: number;
    hostages: number;
    secrets: number;
    stageName: string;
    isFinalStage: boolean;
  } | null>(null);
  const [hud, setHud] = useState<HudSnap>({
    hp: 100,
    maxHp: 100,
    armor: 0,
    lives: 3,
    weaponLabel: "Pistol",
    ammoLabel: "INF",
    grenades: 3,
    score: 0,
    combo: 0,
    medals: 0,
    elapsed: 0,
    bossName: null,
    bossHp: 0,
    bossMaxHp: 0,
    bossPhase: 1,
    banner: null,
  });

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const worldRef = useRef<IDWorldState | null>(null);
  const keysRef = useRef<Set<string>>(new Set());
  const edgeKeysRef = useRef<Set<string>>(new Set());
  const touchStateRef = useRef<Partial<IDPlayerInput>>({});

  const [touchUi, setTouchUi] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    return window.matchMedia?.("(pointer: coarse)").matches || window.innerWidth < 768;
  });

  const startStage = useCallback(
    (globalIndex: number) => {
      const stage = getIronDawnStage(globalIndex);
      const mission =
        IRON_DAWN_MISSIONS[stage.missionIndex - 1] ?? IRON_DAWN_MISSIONS[0];
      const world = createIDWorld(stage, {
        difficulty: progress.difficulty,
        coopEnabled: progress.coopEnabled,
        upgrades: progress.upgrades,
        heroSkinId: progress.equippedHeroSkin,
        weaponSkinId: progress.equippedWeaponSkin,
      });
      worldRef.current = world;
      setActiveStageIdx(globalIndex);
      setSelectedMission(stage.missionIndex);
      setScreen("playing");
      if (!progress.soundMuted) {
        audioEngine.setMuted(false);
        audioEngine.startMusic(mission.musicTrack as never);
      }
    },
    [progress],
  );

  useEffect(() => {
    return () => {
      audioEngine.stopMusic();
    };
  }, []);

  // Keyboard bindings (P1 + P2 co-op)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (screen !== "playing") {
        if (e.key === "Escape" && screen === "paused") setScreen("playing");
        return;
      }
      if (e.key === "Escape" || e.key === "p" || e.key === "P") {
        setScreen("paused");
        return;
      }
      const code = e.code;
      if (!keysRef.current.has(code)) {
        edgeKeysRef.current.add(code);
      }
      keysRef.current.add(code);
      if (
        ["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(code)
      ) {
        e.preventDefault();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.code);
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, [screen]);

  // Game Loop
  useEffect(() => {
    if (screen !== "playing") return;
    let rafId = 0;
    let lastTs = performance.now();
    let hudTimer = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.04, (now - lastTs) / 1000);
      lastTs = now;
      const world = worldRef.current;
      if (!world) return;

      const k = keysRef.current;
      const e = edgeKeysRef.current;
      const tc = touchStateRef.current;

      // Poll first gamepad if connected
      const gp = navigator.getGamepads?.()[0];
      const gpLeft = gp ? gp.axes[0] < -0.35 || gp.buttons[14]?.pressed : false;
      const gpRight = gp ? gp.axes[0] > 0.35 || gp.buttons[15]?.pressed : false;
      const gpUp = gp ? gp.axes[1] < -0.35 || gp.buttons[12]?.pressed : false;
      const gpDown = gp ? gp.axes[1] > 0.35 || gp.buttons[13]?.pressed : false;
      const gpJump = gp ? gp.buttons[0]?.pressed : false;
      const gpShoot = gp ? gp.buttons[2]?.pressed || gp.buttons[7]?.pressed : false;

      const p1JumpKey = k.has("Space") || k.has("KeyK");
      const p1Input: IDPlayerInput = {
        left: k.has("KeyA") || (!progress.coopEnabled && k.has("ArrowLeft")) || gpLeft || Boolean(tc.left),
        right: k.has("KeyD") || (!progress.coopEnabled && k.has("ArrowRight")) || gpRight || Boolean(tc.right),
        up: k.has("KeyW") || (!progress.coopEnabled && k.has("ArrowUp")) || gpUp || Boolean(tc.up),
        down: k.has("KeyS") || (!progress.coopEnabled && k.has("ArrowDown")) || gpDown || Boolean(tc.down),
        jumpHeld: p1JumpKey || gpJump || Boolean(tc.jumpHeld),
        jumpJustPressed: e.has("Space") || e.has("KeyK") || Boolean(tc.jumpJustPressed),
        shootHeld: k.has("KeyJ") || k.has("KeyF") || gpShoot || Boolean(tc.shootHeld),
        grenadeJustPressed: e.has("KeyG") || Boolean(tc.grenadeJustPressed),
        meleeJustPressed: e.has("KeyH") || e.has("KeyE") || Boolean(tc.meleeJustPressed),
        rollJustPressed: e.has("KeyC") || e.has("ShiftLeft") || Boolean(tc.rollJustPressed),
        swapJustPressed: e.has("KeyQ") || e.has("Tab") || Boolean(tc.swapJustPressed),
      };

      const p2Input: IDPlayerInput = progress.coopEnabled
        ? {
            left: k.has("ArrowLeft"),
            right: k.has("ArrowRight"),
            up: k.has("ArrowUp"),
            down: k.has("ArrowDown"),
            jumpHeld: k.has("Numpad0") || k.has("ShiftRight"),
            jumpJustPressed: e.has("Numpad0") || e.has("ShiftRight"),
            shootHeld: k.has("Numpad1") || k.has("Enter") || k.has("Slash"),
            grenadeJustPressed: e.has("Numpad2"),
            meleeJustPressed: e.has("Numpad3"),
            rollJustPressed: e.has("ControlRight"),
            swapJustPressed: e.has("NumpadDecimal") || e.has("Backslash"),
          }
        : createEmptyIDInput();

      // Clear one-frame edge triggers
      e.clear();
      touchStateRef.current.jumpJustPressed = false;
      touchStateRef.current.grenadeJustPressed = false;
      touchStateRef.current.meleeJustPressed = false;
      touchStateRef.current.rollJustPressed = false;
      touchStateRef.current.swapJustPressed = false;

      stepIDWorld(world, progress.coopEnabled ? [p1Input, p2Input] : [p1Input], dt);

      // Flush audio events
      if (!progress.soundMuted && world.events.length > 0) {
        for (const ev of world.events) {
          audioEngine.playPreset(ev.type as never);
        }
      }
      world.events.length = 0;

      // Render canvas
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext("2d");
      if (ctx) {
        renderIDWorld(ctx, world);
      }

      hudTimer += dt;
      if (hudTimer >= 0.08 || world.status !== "playing") {
        hudTimer = 0;
        const p1 = world.players[0];
        const p2 = world.players[1];
        const boss = world.enemies.find((en) => en.kind === "boss" && en.alive);
        const wep = IRON_DAWN_WEAPONS[p1.weapon];
        setHud({
          hp: Math.max(0, Math.round(p1.hp)),
          maxHp: p1.maxHp,
          armor: Math.round(p1.armor),
          lives: p1.lives,
          weaponLabel: p1.inVehicle !== "none" ? `${p1.inVehicle.toUpperCase()} CANNON` : wep.label,
          ammoLabel: p1.weapon === "pistol" ? "INF" : String(p1.ammo[p1.weapon]),
          grenades: p1.grenades,
          score: world.score,
          combo: world.combo,
          medals: world.medalsCollected,
          elapsed: world.elapsed,
          bossName: boss?.bossName ?? null,
          bossHp: boss ? Math.max(0, boss.hp) : 0,
          bossMaxHp: boss ? boss.maxHp : 0,
          bossPhase: boss?.phase ?? 1,
          banner: world.bannerText,
          p2Hp: p2 ? Math.max(0, Math.round(p2.hp)) : undefined,
          p2MaxHp: p2?.maxHp,
          p2Lives: p2?.lives,
        });
      }

      if (world.status === "won") {
        audioEngine.stopMusic();
        const stars = computeIDStars(world);
        const updated = recordIronDawnStageClear(
          progress,
          world.stage.id,
          world.stage.globalIndex,
          stars,
          world.score,
          world.medalsCollected + stars * 2,
          world.kills,
          world.hostagesRescued,
          world.secretsFound,
          world.stage.mode === "boss",
        );
        setProgress(updated);
        setWinInfo({
          stars,
          score: world.score,
          medals: world.medalsCollected + stars * 2,
          kills: world.kills,
          hostages: world.hostagesRescued,
          secrets: world.secretsFound,
          stageName: world.stage.name,
          isFinalStage: world.stage.globalIndex >= 24,
        });
        setScreen(world.stage.globalIndex >= 24 ? "victory" : "win");
        return;
      }

      if (world.status === "lost") {
        audioEngine.stopMusic();
        setScreen("gameover");
        return;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [screen, progress]);

  const toggleMute = () => {
    const nextMuted = !progress.soundMuted;
    const next = setIronDawnSettings(progress, { soundMuted: nextMuted });
    setProgress(next);
    audioEngine.setMuted(nextMuted);
    if (nextMuted) audioEngine.stopMusic();
  };

  const setDifficulty = (d: IronDawnDifficulty) => {
    setProgress(setIronDawnSettings(progress, { difficulty: d }));
  };

  const toggleCoop = () => {
    setProgress(setIronDawnSettings(progress, { coopEnabled: !progress.coopEnabled }));
  };

  const handleClose = () => {
    audioEngine.stopMusic();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/92 p-2 sm:p-4 backdrop-blur-md">
      <div className="relative flex w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-orange-500/35 bg-slate-950 text-slate-100 shadow-2xl max-h-[95vh]">
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-900/90 px-4 py-2.5">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-orange-500 to-rose-600 font-black text-white">
              ID
            </span>
            <div>
              <div className="text-sm font-black tracking-wide text-orange-300">
                IRON DAWN: OPERATION EMBER
              </div>
              <div className="text-[11px] text-slate-400">
                6 Missions • 24 Stages • 6 Bosses • 2P Co-op
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-lg border border-amber-500/40 bg-amber-500/15 px-2.5 py-1 text-xs font-bold text-amber-300">
              Medals: {progress.medals}
            </span>
            <button
              type="button"
              onClick={toggleCoop}
              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-bold ${
                progress.coopEnabled
                  ? "border-emerald-500/60 bg-emerald-500/20 text-emerald-200"
                  : "border-slate-700 bg-slate-800 text-slate-300"
              }`}
            >
              <Users className="h-3.5 w-3.5" />
              {progress.coopEnabled ? "2P Co-op ON" : "1P Solo"}
            </button>
            <button
              type="button"
              onClick={toggleMute}
              className="rounded-lg border border-slate-700 bg-slate-800 p-1.5 text-slate-200 hover:bg-slate-700"
              title="Toggle Sound"
            >
              {progress.soundMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={() => {
                audioEngine.stopMusic();
                onEditCopy();
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-cyan-500/40 bg-cyan-500/15 px-2.5 py-1 text-xs font-bold text-cyan-200 hover:bg-cyan-500/25"
            >
              <Wrench className="h-3.5 w-3.5" /> Edit a Copy
            </button>
            <button
              type="button"
              onClick={handleClose}
              className="rounded-lg border border-slate-700 bg-slate-800 p-1.5 text-slate-300 hover:bg-rose-600/30 hover:text-white"
              aria-label="Close Iron Dawn"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4">
          {screen === "title" && (
            <div className="mx-auto flex max-w-4xl flex-col gap-5 py-4">
              <div className="rounded-2xl border border-orange-500/30 bg-gradient-to-br from-slate-900 via-orange-950/40 to-slate-950 p-6">
                <div className="text-xs font-black uppercase tracking-widest text-orange-400">
                  Retro Run-And-Gun Campaign
                </div>
                <h2 className="mt-1 text-3xl font-black text-white">
                  IRON DAWN: OPERATION EMBER
                </h2>
                <p className="mt-2 max-w-2xl text-sm text-slate-300">
                  Battle across 6 warzones from the Jungle Outpost to the Orbital Citadel. Wield 6
                  weapons, command armored vehicles, rescue hostages, uncover hidden intel, and
                  smash 6 multi-phase bosses solo or in 2-player local co-op.
                </p>

                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold text-slate-400">Difficulty:</span>
                  {(["easy", "normal", "hard"] as IronDawnDifficulty[]).map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setDifficulty(d)}
                      className={`rounded-lg px-3 py-1 text-xs font-bold uppercase ${
                        progress.difficulty === d
                          ? "bg-orange-500 text-slate-950"
                          : "bg-slate-800 text-slate-300 hover:bg-slate-700"
                      }`}
                    >
                      {d}
                    </button>
                  ))}
                </div>

                <div className="mt-6 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => startStage(progress.unlockedStage)}
                    className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 px-5 py-2.5 text-sm font-black text-slate-950 shadow-lg hover:brightness-110"
                  >
                    <Play className="h-4 w-4" />
                    {progress.unlockedStage > 1
                      ? `Continue Stage ${progress.unlockedStage}`
                      : "Deploy Mission 1"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setScreen("missions")}
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-4 py-2.5 text-sm font-bold text-slate-100 hover:bg-slate-700"
                  >
                    <Crosshair className="h-4 w-4 text-orange-400" /> Mission Select (24)
                  </button>
                  <button
                    type="button"
                    onClick={() => setScreen("shop")}
                    className="inline-flex items-center gap-2 rounded-xl border border-amber-500/40 bg-amber-500/15 px-4 py-2.5 text-sm font-bold text-amber-200 hover:bg-amber-500/25"
                  >
                    <ShoppingBag className="h-4 w-4" /> Armory Shop
                  </button>
                  <button
                    type="button"
                    onClick={() => setScreen("achievements")}
                    className="inline-flex items-center gap-2 rounded-xl border border-cyan-500/40 bg-cyan-500/15 px-4 py-2.5 text-sm font-bold text-cyan-200 hover:bg-cyan-500/25"
                  >
                    <Trophy className="h-4 w-4" /> Achievements ({progress.achievements.length}/
                    {IRON_DAWN_ACHIEVEMENTS.length})
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4 text-xs text-slate-300">
                  <div className="mb-1.5 font-black text-orange-300">PLAYER 1 CONTROLS</div>
                  <div>Move / 8-Dir Aim: WASD (or Arrows in 1P)</div>
                  <div>Jump / Double Jump: Space or K • Shoot: J or F</div>
                  <div>Grenade: G • Melee: H/E • Dodge Roll: C/Shift • Swap: Q</div>
                </div>
                <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4 text-xs text-slate-300">
                  <div className="mb-1.5 font-black text-emerald-300">PLAYER 2 CO-OP CONTROLS</div>
                  <div>Move / Aim: Arrow Keys • Jump: Numpad 0 or Right Shift</div>
                  <div>Shoot: Numpad 1 / Enter / / • Grenade: Numpad 2</div>
                  <div>Melee: Numpad 3 • Roll: Right Ctrl • Swap: Backslash</div>
                </div>
              </div>
            </div>
          )}

          {screen === "missions" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-black text-white">6 Operations — 24 Combat Stages</h3>
                <button
                  type="button"
                  onClick={() => setScreen("title")}
                  className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-bold"
                >
                  Back
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-6">
                {IRON_DAWN_MISSIONS.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setSelectedMission(m.missionIndex)}
                    className={`rounded-xl border p-2.5 text-left transition ${
                      selectedMission === m.missionIndex
                        ? "border-orange-400 bg-orange-500/20"
                        : "border-slate-800 bg-slate-900 hover:border-slate-700"
                    }`}
                  >
                    <div className="text-[10px] font-black text-orange-400">
                      MISSION {m.missionIndex}
                    </div>
                    <div className="text-xs font-bold text-white">{m.name}</div>
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {IRON_DAWN_STAGES.filter((s) => s.missionIndex === selectedMission).map((st) => {
                  const unlocked = st.globalIndex <= progress.unlockedStage;
                  const stars = progress.starsByStage[st.id] ?? 0;
                  const hi = progress.highScoresByStage[st.id] ?? 0;
                  return (
                    <div
                      key={st.id}
                      className={`flex flex-col justify-between rounded-xl border p-4 ${
                        unlocked
                          ? "border-slate-700 bg-slate-900"
                          : "border-slate-800/70 bg-slate-900/40 opacity-65"
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-black text-orange-400">
                            STAGE {st.missionIndex}-{st.stageInMission}
                          </span>
                          {st.mode === "boss" && (
                            <span className="rounded bg-rose-600/30 px-1.5 py-0.5 text-[10px] font-black text-rose-300">
                              BOSS
                            </span>
                          )}
                        </div>
                        <div className="mt-1 text-sm font-black text-white">{st.name}</div>
                        <div className="mt-1 text-[11px] uppercase text-slate-400">
                          Mode: {st.mode.replace("_", " ")}
                        </div>
                        <div className="mt-2 flex items-center gap-1 text-amber-400">
                          {[1, 2, 3].map((n) => (
                            <Star
                              key={n}
                              className={`h-3.5 w-3.5 ${
                                n <= stars ? "fill-amber-400 text-amber-400" : "text-slate-700"
                              }`}
                            />
                          ))}
                          {hi > 0 && (
                            <span className="ml-auto text-[11px] text-slate-400">Best: {hi}</span>
                          )}
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={!unlocked}
                        onClick={() => startStage(st.globalIndex)}
                        className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-orange-500 py-1.5 text-xs font-black text-slate-950 disabled:bg-slate-800 disabled:text-slate-500"
                      >
                        {unlocked ? (
                          <>
                            <Play className="h-3.5 w-3.5" /> Play
                          </>
                        ) : (
                          <>
                            <Lock className="h-3.5 w-3.5" /> Locked
                          </>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {screen === "shop" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-black text-white">
                  Armory Shop — {progress.medals} Medals Available
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    setShopMsg(null);
                    setScreen("title");
                  }}
                  className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-bold"
                >
                  Back
                </button>
              </div>
              {shopMsg && (
                <div className="rounded-lg border border-cyan-500/40 bg-cyan-500/15 px-3 py-2 text-xs font-bold text-cyan-200">
                  {shopMsg}
                </div>
              )}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {IRON_DAWN_UPGRADE_ITEMS.map((up) => {
                  const lvl = progress.upgrades[up.key];
                  const cost = up.baseCost * (lvl + 1);
                  const maxed = lvl >= up.maxLevel;
                  return (
                    <div key={up.key} className="rounded-xl border border-slate-800 bg-slate-900 p-3.5">
                      <div className="text-sm font-black text-white">{up.label}</div>
                      <div className="mt-1 text-xs text-slate-400">{up.description}</div>
                      <div className="mt-2 text-xs font-bold text-amber-300">
                        Rank {lvl} / {up.maxLevel}
                      </div>
                      <button
                        type="button"
                        disabled={maxed}
                        onClick={() => {
                          const res = purchaseIronDawnUpgrade(progress, up.key);
                          setProgress(res.progress);
                          setShopMsg(res.ok ? `Upgraded ${up.label}!` : res.reason ?? null);
                        }}
                        className="mt-3 w-full rounded-lg bg-amber-500 py-1.5 text-xs font-black text-slate-950 disabled:bg-slate-800 disabled:text-slate-500"
                      >
                        {maxed ? "MAXED" : `Upgrade (${cost} Medals)`}
                      </button>
                    </div>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
                  <div className="mb-2 text-xs font-black uppercase text-orange-300">Hero Outfits</div>
                  <div className="space-y-2">
                    {IRON_DAWN_HERO_SKINS.map((sk) => {
                      const owned = progress.unlockedHeroSkins.includes(sk.id);
                      const equipped = progress.equippedHeroSkin === sk.id;
                      return (
                        <div key={sk.id} className="flex items-center justify-between rounded-lg bg-slate-950/80 px-3 py-2">
                          <div className="flex items-center gap-2">
                            <span className="h-4 w-4 rounded" style={{ backgroundColor: sk.color }} />
                            <span className="text-xs font-bold text-white">{sk.name}</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              const res = purchaseIronDawnSkin(progress, "hero", sk.id);
                              setProgress(res.progress);
                              setShopMsg(res.ok ? `Equipped ${sk.name}` : res.reason ?? null);
                            }}
                            className={`rounded px-2.5 py-1 text-xs font-black ${
                              equipped
                                ? "bg-emerald-500 text-slate-950"
                                : "bg-slate-800 text-slate-200 hover:bg-slate-700"
                            }`}
                          >
                            {equipped ? "Equipped" : owned ? "Equip" : `${sk.cost} Medals`}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
                  <div className="mb-2 text-xs font-black uppercase text-cyan-300">Weapon Finishes</div>
                  <div className="space-y-2">
                    {IRON_DAWN_WEAPON_SKINS.map((sk) => {
                      const owned = progress.unlockedWeaponSkins.includes(sk.id);
                      const equipped = progress.equippedWeaponSkin === sk.id;
                      return (
                        <div key={sk.id} className="flex items-center justify-between rounded-lg bg-slate-950/80 px-3 py-2">
                          <div className="flex items-center gap-2">
                            <span className="h-4 w-4 rounded" style={{ backgroundColor: sk.accent }} />
                            <span className="text-xs font-bold text-white">{sk.name}</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              const res = purchaseIronDawnSkin(progress, "weapon", sk.id);
                              setProgress(res.progress);
                              setShopMsg(res.ok ? `Equipped ${sk.name}` : res.reason ?? null);
                            }}
                            className={`rounded px-2.5 py-1 text-xs font-black ${
                              equipped
                                ? "bg-emerald-500 text-slate-950"
                                : "bg-slate-800 text-slate-200 hover:bg-slate-700"
                            }`}
                          >
                            {equipped ? "Equipped" : owned ? "Equip" : `${sk.cost} Medals`}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}

          {screen === "achievements" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-black text-white">Combat Honors & Stats</h3>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setProgress(resetIronDawnProgress())}
                    className="rounded-lg border border-rose-500/40 bg-rose-500/15 px-3 py-1.5 text-xs font-bold text-rose-200"
                  >
                    Reset Save
                  </button>
                  <button
                    type="button"
                    onClick={() => setScreen("title")}
                    className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-bold"
                  >
                    Back
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-xl border border-slate-800 bg-slate-900 p-3 text-center">
                  <div className="text-xl font-black text-orange-400">{progress.totalKills}</div>
                  <div className="text-[11px] text-slate-400">Enemies Defeated</div>
                </div>
                <div className="rounded-xl border border-slate-800 bg-slate-900 p-3 text-center">
                  <div className="text-xl font-black text-cyan-400">{progress.totalHostages}</div>
                  <div className="text-[11px] text-slate-400">Hostages Rescued</div>
                </div>
                <div className="rounded-xl border border-slate-800 bg-slate-900 p-3 text-center">
                  <div className="text-xl font-black text-purple-400">{progress.totalSecrets}</div>
                  <div className="text-[11px] text-slate-400">Secrets Found</div>
                </div>
                <div className="rounded-xl border border-slate-800 bg-slate-900 p-3 text-center">
                  <div className="text-xl font-black text-emerald-400">{progress.unlockedStage}/24</div>
                  <div className="text-[11px] text-slate-400">Stages Unlocked</div>
                </div>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {IRON_DAWN_ACHIEVEMENTS.map((ac) => {
                  const unlocked = progress.achievements.includes(ac.id);
                  return (
                    <div
                      key={ac.id}
                      className={`flex items-center gap-3 rounded-xl border p-3.5 ${
                        unlocked
                          ? "border-amber-500/40 bg-amber-500/10"
                          : "border-slate-800 bg-slate-900/50 opacity-60"
                      }`}
                    >
                      <Award className={`h-6 w-6 ${unlocked ? "text-amber-400" : "text-slate-600"}`} />
                      <div>
                        <div className="text-sm font-black text-white">{ac.title}</div>
                        <div className="text-xs text-slate-400">{ac.description}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {(screen === "playing" || screen === "paused") && (
            <div className="space-y-2.5">
              {/* HUD Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="inline-flex items-center gap-1 font-black text-rose-400">
                    <Heart className="h-4 w-4 fill-rose-500" /> {hud.hp}/{hud.maxHp}
                  </span>
                  <span className="inline-flex items-center gap-1 font-bold text-cyan-300">
                    <Shield className="h-3.5 w-3.5" /> {hud.armor}
                  </span>
                  <span className="font-bold text-amber-300">Lives: {hud.lives}</span>
                  <span className="rounded bg-slate-800 px-2 py-0.5 font-black text-orange-300">
                    {hud.weaponLabel}: {hud.ammoLabel}
                  </span>
                  <span className="font-bold text-emerald-300">Grenades: {hud.grenades}</span>
                  {hud.p2Hp !== undefined && (
                    <span className="rounded bg-emerald-950/70 px-2 py-0.5 font-bold text-emerald-300">
                      P2: {hud.p2Hp}/{hud.p2MaxHp} (x{hud.p2Lives})
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-black text-white">Score: {hud.score}</span>
                  {hud.combo > 1 && (
                    <span className="rounded bg-orange-500/20 px-1.5 py-0.5 font-black text-orange-300">
                      x{hud.combo}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => setTouchUi((v) => !v)}
                    className="rounded border border-slate-700 bg-slate-800 px-2 py-1 text-[11px] font-bold"
                  >
                    <Gamepad2 className="inline h-3.5 w-3.5 mr-1" />
                    Touch
                  </button>
                  <button
                    type="button"
                    onClick={() => setScreen(screen === "paused" ? "playing" : "paused")}
                    className="rounded border border-slate-700 bg-slate-800 px-2.5 py-1 text-xs font-bold"
                  >
                    <Pause className="inline h-3.5 w-3.5 mr-1" />
                    {screen === "paused" ? "Resume" : "Pause"}
                  </button>
                </div>
              </div>

              {/* Boss Health Bar */}
              {hud.bossName && (
                <div className="rounded-lg border border-rose-500/40 bg-rose-950/40 px-3 py-1.5">
                  <div className="flex justify-between text-[11px] font-black text-rose-200">
                    <span>
                      BOSS: {hud.bossName} (Phase {hud.bossPhase}/3)
                    </span>
                    <span>
                      {hud.bossHp} / {hud.bossMaxHp}
                    </span>
                  </div>
                  <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-slate-900">
                    <div
                      className="h-full bg-gradient-to-r from-rose-500 to-orange-400 transition-all"
                      style={{
                        width: `${Math.max(0, Math.min(100, (hud.bossHp / Math.max(1, hud.bossMaxHp)) * 100))}%`,
                      }}
                    />
                  </div>
                </div>
              )}

              {/* Canvas Viewport */}
              <div className="relative overflow-hidden rounded-xl border border-slate-800 bg-black">
                <canvas
                  ref={canvasRef}
                  width={IRON_DAWN_VIEW_W}
                  height={IRON_DAWN_VIEW_H}
                  className="mx-auto block aspect-video w-full max-h-[62vh] object-contain"
                />

                {hud.banner && (
                  <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 rounded-lg border border-orange-400/50 bg-slate-950/85 px-3 py-1.5 text-xs font-black text-orange-200 shadow">
                    {hud.banner}
                  </div>
                )}

                {screen === "paused" && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-slate-950/80 backdrop-blur-sm">
                    <div className="text-2xl font-black text-white">MISSION PAUSED</div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setScreen("playing")}
                        className="rounded-xl bg-orange-500 px-4 py-2 text-xs font-black text-slate-950"
                      >
                        Resume
                      </button>
                      <button
                        type="button"
                        onClick={() => startStage(activeStageIdx)}
                        className="rounded-xl border border-slate-700 bg-slate-800 px-4 py-2 text-xs font-bold"
                      >
                        Restart Stage
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          audioEngine.stopMusic();
                          setScreen("missions");
                        }}
                        className="rounded-xl border border-slate-700 bg-slate-800 px-4 py-2 text-xs font-bold"
                      >
                        Mission Map
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {touchUi && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-900/90 p-2.5">
                  <div className="flex gap-1.5">
                    {(
                      [
                        ["left", "◀"],
                        ["up", "▲"],
                        ["down", "▼"],
                        ["right", "▶"],
                      ] as const
                    ).map(([dir, glyph]) => (
                      <button
                        key={dir}
                        type="button"
                        onPointerDown={() => {
                          touchStateRef.current[dir] = true;
                        }}
                        onPointerUp={() => {
                          touchStateRef.current[dir] = false;
                        }}
                        onPointerLeave={() => {
                          touchStateRef.current[dir] = false;
                        }}
                        className="h-11 w-11 rounded-lg bg-slate-800 text-sm font-black active:bg-orange-500 active:text-slate-950"
                      >
                        {glyph}
                      </button>
                    ))}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onPointerDown={() => {
                        touchStateRef.current.jumpHeld = true;
                        touchStateRef.current.jumpJustPressed = true;
                      }}
                      onPointerUp={() => {
                        touchStateRef.current.jumpHeld = false;
                      }}
                      className="rounded-lg bg-sky-600 px-3 py-2.5 text-xs font-black text-white"
                    >
                      JUMP
                    </button>
                    <button
                      type="button"
                      onPointerDown={() => {
                        touchStateRef.current.shootHeld = true;
                      }}
                      onPointerUp={() => {
                        touchStateRef.current.shootHeld = false;
                      }}
                      onPointerLeave={() => {
                        touchStateRef.current.shootHeld = false;
                      }}
                      className="rounded-lg bg-orange-500 px-3 py-2.5 text-xs font-black text-slate-950"
                    >
                      FIRE
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        touchStateRef.current.grenadeJustPressed = true;
                      }}
                      className="rounded-lg bg-emerald-600 px-3 py-2.5 text-xs font-black text-white"
                    >
                      GRENADE
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        touchStateRef.current.swapJustPressed = true;
                      }}
                      className="rounded-lg bg-slate-700 px-3 py-2.5 text-xs font-black text-white"
                    >
                      SWAP
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {screen === "win" && winInfo && (
            <div className="mx-auto max-w-lg rounded-2xl border border-emerald-500/40 bg-slate-900 p-6 text-center">
              <div className="text-xs font-black uppercase text-emerald-400">STAGE COMPLETE</div>
              <h3 className="mt-1 text-2xl font-black text-white">{winInfo.stageName}</h3>
              <div className="my-4 flex justify-center gap-2">
                {[1, 2, 3].map((n) => (
                  <Star
                    key={n}
                    className={`h-8 w-8 ${
                      n <= winInfo.stars ? "fill-amber-400 text-amber-400" : "text-slate-700"
                    }`}
                  />
                ))}
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs text-slate-300">
                <div className="rounded-lg bg-slate-950 p-2">Score: {winInfo.score}</div>
                <div className="rounded-lg bg-slate-950 p-2">Medals: +{winInfo.medals}</div>
                <div className="rounded-lg bg-slate-950 p-2">Kills: {winInfo.kills}</div>
                <div className="rounded-lg bg-slate-950 p-2">
                  Hostages: {winInfo.hostages} • Secrets: {winInfo.secrets}
                </div>
              </div>
              <div className="mt-5 flex justify-center gap-2">
                <button
                  type="button"
                  onClick={() => startStage(Math.min(24, activeStageIdx + 1))}
                  className="rounded-xl bg-orange-500 px-5 py-2 text-xs font-black text-slate-950"
                >
                  Next Stage
                </button>
                <button
                  type="button"
                  onClick={() => setScreen("missions")}
                  className="rounded-xl border border-slate-700 bg-slate-800 px-4 py-2 text-xs font-bold"
                >
                  Mission Map
                </button>
              </div>
            </div>
          )}

          {screen === "gameover" && (
            <div className="mx-auto max-w-md rounded-2xl border border-rose-500/40 bg-slate-900 p-6 text-center">
              <div className="text-2xl font-black text-rose-400">SQUAD DOWN</div>
              <p className="mt-2 text-xs text-slate-300">
                Regroup at the staging base or upgrade your armor in the Armory Shop.
              </p>
              <div className="mt-5 flex justify-center gap-2">
                <button
                  type="button"
                  onClick={() => startStage(activeStageIdx)}
                  className="inline-flex items-center gap-1 rounded-xl bg-orange-500 px-4 py-2 text-xs font-black text-slate-950"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Retry Stage
                </button>
                <button
                  type="button"
                  onClick={() => setScreen("shop")}
                  className="rounded-xl border border-slate-700 bg-slate-800 px-4 py-2 text-xs font-bold"
                >
                  Armory Shop
                </button>
              </div>
            </div>
          )}

          {(screen === "victory" || screen === "credits") && (
            <div className="mx-auto max-w-xl rounded-2xl border border-amber-400/50 bg-gradient-to-b from-slate-900 to-orange-950/40 p-6 text-center">
              <Trophy className="mx-auto h-12 w-12 text-amber-400" />
              <h3 className="mt-2 text-2xl font-black text-white">
                OPERATION EMBER VICTORY!
              </h3>
              <p className="mt-2 text-sm text-slate-300">
                You dismantled all 6 enemy strongholds and neutralized the Orbital Citadel Core.
                Thank you for playing Iron Dawn: Operation Ember in SparkForge!
              </p>
              <div className="mt-4 rounded-xl border border-slate-800 bg-slate-950/80 p-3 text-xs text-slate-400">
                <div>Original Engine & Pixel Art • SparkForge Arcade Division</div>
                <div>Total Enemies Defeated: {progress.totalKills} • Total Medals: {progress.medals}</div>
              </div>
              <div className="mt-5 flex justify-center gap-2">
                <button
                  type="button"
                  onClick={() => setScreen("missions")}
                  className="rounded-xl bg-orange-500 px-4 py-2 text-xs font-black text-slate-950"
                >
                  Replay Any Stage
                </button>
                <button
                  type="button"
                  onClick={() => setScreen("title")}
                  className="rounded-xl border border-slate-700 bg-slate-800 px-4 py-2 text-xs font-bold"
                >
                  Title Screen
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
