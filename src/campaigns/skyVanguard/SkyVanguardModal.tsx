import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Award,
  Calendar,
  Heart,
  Lock,
  Pause,
  Plane,
  Play,
  RotateCcw,
  Shield,
  Star,
  Trophy,
  Volume2,
  VolumeX,
  Wrench,
  X,
  Zap,
} from "lucide-react";
import { audioEngine } from "../../engine/audio";
import { SKY_VANGUARD_JETS, getSkyVanguardJet } from "./jets";
import {
  SKY_VANGUARD_STAGES,
  SKY_VANGUARD_ZONES,
  getDailyChallengeStage,
  getSkyVanguardStage,
} from "./waves";
import {
  SKY_VANGUARD_ACHIEVEMENTS,
  loadSkyVanguardProgress,
  recordSkyVanguardClear,
  resetSkyVanguardProgress,
  setSkyVanguardSettings,
  unlockOrEquipJet,
  upgradeJet,
} from "./progressStore";
import {
  SVInput,
  SVWorldState,
  SV_VIEW_H,
  SV_VIEW_W,
  computeSVStars,
  createSVWorld,
  renderSVWorld,
  stepSVWorld,
} from "./engineShmup";
import { SkyVanguardDifficulty, SkyVanguardProgress, SkyVanguardStageDef } from "./types";

type ScreenMode =
  | "title"
  | "zones"
  | "hangar"
  | "achievements"
  | "playing"
  | "paused"
  | "win"
  | "gameover"
  | "victory";

interface SkyVanguardModalProps {
  onClose: () => void;
  onEditCopy: () => void;
}

interface SVHudSnap {
  hp: number;
  maxHp: number;
  lives: number;
  bombs: number;
  weapon: string;
  weaponLevel: number;
  score: number;
  kills: number;
  elapsed: number;
  duration: number;
  bossHp: number;
  bossMaxHp: number;
  bossName: string | null;
  banner: string | null;
}

export const SkyVanguardModal: React.FC<SkyVanguardModalProps> = ({ onClose, onEditCopy }) => {
  const [progress, setProgress] = useState<SkyVanguardProgress>(() => loadSkyVanguardProgress());
  const [screen, setScreen] = useState<ScreenMode>("title");
  const [selectedZone, setSelectedZone] = useState<number>(1);
  const [activeStage, setActiveStage] = useState<SkyVanguardStageDef>(() => getSkyVanguardStage(1));
  const [hangarMsg, setHangarMsg] = useState<string | null>(null);
  const [winSummary, setWinSummary] = useState<{
    stars: number;
    score: number;
    kills: number;
    medals: number;
    stageName: string;
  } | null>(null);
  const [hud, setHud] = useState<SVHudSnap>({
    hp: 100,
    maxHp: 100,
    lives: 3,
    bombs: 2,
    weapon: "SPREAD",
    weaponLevel: 1,
    score: 0,
    kills: 0,
    elapsed: 0,
    duration: 44,
    bossHp: 0,
    bossMaxHp: 0,
    bossName: null,
    banner: null,
  });

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const worldRef = useRef<SVWorldState | null>(null);
  const keysRef = useRef<Set<string>>(new Set());
  const edgeKeysRef = useRef<Set<string>>(new Set());
  const pointerRef = useRef<{ active: boolean; x: number; y: number }>({
    active: false,
    x: SV_VIEW_W / 2,
    y: SV_VIEW_H - 90,
  });

  const todayStr = new Date().toISOString().slice(0, 10);

  const launchStage = useCallback(
    (stage: SkyVanguardStageDef) => {
      const zone =
        SKY_VANGUARD_ZONES[stage.zoneIndex - 1] ?? SKY_VANGUARD_ZONES[0];
      const world = createSVWorld(stage, {
        difficulty: progress.difficulty,
        jetId: progress.equippedJetId,
        jetUpgradeLevel: progress.jetUpgradeLevel[progress.equippedJetId] ?? 0,
      });
      worldRef.current = world;
      setActiveStage(stage);
      setSelectedZone(stage.zoneIndex);
      setScreen("playing");
      if (!progress.soundMuted) {
        audioEngine.setMuted(false);
        audioEngine.startMusic(zone.musicTrack as never);
      }
    },
    [progress],
  );

  useEffect(() => {
    return () => {
      audioEngine.stopMusic();
    };
  }, []);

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
      if (!keysRef.current.has(e.code)) {
        edgeKeysRef.current.add(e.code);
      }
      keysRef.current.add(e.code);
      if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.code)) {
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
      const gp = navigator.getGamepads?.()[0];
      const gpX = gp && Math.abs(gp.axes[0]) > 0.2 ? gp.axes[0] : 0;
      const gpY = gp && Math.abs(gp.axes[1]) > 0.2 ? gp.axes[1] : 0;

      const moveX =
        (k.has("KeyD") || k.has("ArrowRight") ? 1 : 0) -
        (k.has("KeyA") || k.has("ArrowLeft") ? 1 : 0) +
        gpX;
      const moveY =
        (k.has("KeyS") || k.has("ArrowDown") ? 1 : 0) -
        (k.has("KeyW") || k.has("ArrowUp") ? 1 : 0) +
        gpY;

      const inp: SVInput = {
        moveX: Math.max(-1, Math.min(1, moveX)),
        moveY: Math.max(-1, Math.min(1, moveY)),
        pointerActive: pointerRef.current.active,
        pointerX: pointerRef.current.x,
        pointerY: pointerRef.current.y,
        bombJustPressed: e.has("KeyB") || e.has("Space") || Boolean(gp?.buttons[1]?.pressed),
        dodgeJustPressed: e.has("ShiftLeft") || e.has("KeyC") || Boolean(gp?.buttons[2]?.pressed),
        weaponCyclePressed: e.has("KeyQ") || e.has("Tab"),
      };
      e.clear();

      stepSVWorld(world, inp, dt);
      if (!progress.soundMuted) {
        for (const ev of world.events) {
          audioEngine.playPreset(ev.type as never);
        }
      }
      world.events.length = 0;

      const ctx = canvasRef.current?.getContext("2d");
      if (ctx) {
        renderSVWorld(ctx, world);
      }

      hudTimer += dt;
      if (hudTimer >= 0.08 || world.status !== "playing") {
        hudTimer = 0;
        const boss = world.enemies.find((en) => en.kind === "boss" && en.alive);
        setHud({
          hp: Math.max(0, Math.round(world.player.hp)),
          maxHp: world.player.maxHp,
          lives: world.player.lives,
          bombs: world.player.bombs,
          weapon: world.player.weapon.toUpperCase(),
          weaponLevel: world.player.weaponLevel,
          score: world.score,
          kills: world.kills,
          elapsed: world.elapsed,
          duration: world.stage.durationSec,
          bossHp: boss ? Math.max(0, Math.round(boss.hp)) : 0,
          bossMaxHp: boss ? boss.maxHp : 0,
          bossName: boss ? world.stage.bossName ?? "Zone Boss" : null,
          banner: world.bannerText,
        });
      }

      if (world.status === "won") {
        audioEngine.stopMusic();
        const stars = computeSVStars(world);
        const medalsEarned = world.medalsCollected + stars * 3;
        const updated = recordSkyVanguardClear(
          progress,
          world.stage.id,
          world.stage.globalIndex,
          stars,
          world.score,
          medalsEarned,
          world.kills,
          world.stage.kind === "boss",
          world.stage.dailyDate,
        );
        setProgress(updated);
        setWinSummary({
          stars,
          score: world.score,
          kills: world.kills,
          medals: medalsEarned,
          stageName: world.stage.name,
        });
        setScreen(!world.stage.isDailyChallenge && world.stage.globalIndex >= 30 ? "victory" : "win");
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

  const updatePointerFromEvent = (ev: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const rx = ((ev.clientX - rect.left) / Math.max(1, rect.width)) * SV_VIEW_W;
    const ry = ((ev.clientY - rect.top) / Math.max(1, rect.height)) * SV_VIEW_H;
    pointerRef.current.x = rx;
    pointerRef.current.y = ry;
  };

  const equippedJet = getSkyVanguardJet(progress.equippedJetId);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/92 p-2 sm:p-4 backdrop-blur-md">
      <div className="relative flex w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-cyan-500/35 bg-slate-950 text-slate-100 shadow-2xl max-h-[95vh]">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-900/90 px-4 py-2.5">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-cyan-500 to-blue-600 font-black text-white">
              SV
            </span>
            <div>
              <div className="text-sm font-black tracking-wide text-cyan-300">
                SKY VANGUARD: STEEL STORM
              </div>
              <div className="text-[11px] text-slate-400">
                5 Zones • 30 Stages • 8 Jets • Daily Challenge
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-lg border border-amber-500/40 bg-amber-500/15 px-2.5 py-1 text-xs font-bold text-amber-300">
              Medals: {progress.medals}
            </span>
            <button
              type="button"
              onClick={() => {
                const nextMuted = !progress.soundMuted;
                setProgress(setSkyVanguardSettings(progress, { soundMuted: nextMuted }));
                audioEngine.setMuted(nextMuted);
                if (nextMuted) audioEngine.stopMusic();
              }}
              className="rounded-lg border border-slate-700 bg-slate-800 p-1.5"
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
              className="inline-flex items-center gap-1 rounded-lg border border-cyan-500/40 bg-cyan-500/15 px-2.5 py-1 text-xs font-bold text-cyan-200"
            >
              <Wrench className="h-3.5 w-3.5" /> Edit a Copy
            </button>
            <button
              type="button"
              onClick={() => {
                audioEngine.stopMusic();
                onClose();
              }}
              className="rounded-lg border border-slate-700 bg-slate-800 p-1.5 hover:bg-rose-600/30"
              aria-label="Close Sky Vanguard"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4">
          {screen === "title" && (
            <div className="mx-auto max-w-4xl space-y-5 py-4">
              <div className="rounded-2xl border border-cyan-500/30 bg-gradient-to-br from-slate-900 via-sky-950/50 to-slate-950 p-6">
                <div className="text-xs font-black uppercase tracking-widest text-cyan-400">
                  Vertical Arcade Shoot-'Em-Up
                </div>
                <h2 className="mt-1 text-3xl font-black text-white">
                  SKY VANGUARD: STEEL STORM
                </h2>
                <p className="mt-2 max-w-2xl text-sm text-slate-300">
                  Pilot 8 upgradeable striker jets across 30 missions from Coastal Airbase to
                  Orbit Station. Master Spread, Plasma Laser, Homing Missiles, and Drone Pods to
                  shatter colossal multi-part Zone Dreadnoughts.
                </p>

                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold text-slate-400">Difficulty:</span>
                  {(["easy", "normal", "hard"] as SkyVanguardDifficulty[]).map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() =>
                        setProgress(setSkyVanguardSettings(progress, { difficulty: d }))
                      }
                      className={`rounded-lg px-3 py-1 text-xs font-bold uppercase ${
                        progress.difficulty === d
                          ? "bg-cyan-400 text-slate-950"
                          : "bg-slate-800 text-slate-300"
                      }`}
                    >
                      {d}
                    </button>
                  ))}
                  <span className="ml-auto text-xs font-bold text-cyan-300">
                    Active Jet: {equippedJet.name} (MK-{(progress.jetUpgradeLevel[equippedJet.id] ?? 0) + 1})
                  </span>
                </div>

                <div className="mt-6 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => launchStage(getSkyVanguardStage(progress.unlockedStage))}
                    className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 px-5 py-2.5 text-sm font-black text-slate-950 shadow-lg"
                  >
                    <Play className="h-4 w-4" />
                    {progress.unlockedStage > 1
                      ? `Sortie Stage ${progress.unlockedStage}`
                      : "Launch Sortie 1-1"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setScreen("zones")}
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-4 py-2.5 text-sm font-bold"
                  >
                    Mission Map (30)
                  </button>
                  <button
                    type="button"
                    onClick={() => setScreen("hangar")}
                    className="inline-flex items-center gap-2 rounded-xl border border-amber-500/40 bg-amber-500/15 px-4 py-2.5 text-sm font-bold text-amber-200"
                  >
                    <Plane className="h-4 w-4" /> Jet Hangar (8)
                  </button>
                  <button
                    type="button"
                    onClick={() => launchStage(getDailyChallengeStage(todayStr))}
                    className="inline-flex items-center gap-2 rounded-xl border border-purple-500/40 bg-purple-500/15 px-4 py-2.5 text-sm font-bold text-purple-200"
                  >
                    <Calendar className="h-4 w-4" /> Daily Challenge
                  </button>
                  <button
                    type="button"
                    onClick={() => setScreen("achievements")}
                    className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-4 py-2.5 text-sm font-bold text-emerald-200"
                  >
                    <Trophy className="h-4 w-4" /> Honors ({progress.achievements.length}/
                    {SKY_VANGUARD_ACHIEVEMENTS.length})
                  </button>
                </div>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4 text-xs text-slate-300">
                <div className="font-black text-cyan-300 mb-1">FLIGHT CONTROLS</div>
                <div>
                  Move: Drag/Touch inside flight deck OR WASD / Arrow Keys • Auto-Fire is always
                  active • Bomb (Screen Clear): Space / B • Dodge Roll: Shift / C • Cycle Weapon: Q
                </div>
                {progress.dailyBestByDate[todayStr] && (
                  <div className="mt-2 font-bold text-purple-300">
                    Today's Daily Challenge Best Score: {progress.dailyBestByDate[todayStr]}
                  </div>
                )}
              </div>
            </div>
          )}

          {screen === "zones" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-black text-white">5 Combat Airspaces — 30 Stages</h3>
                <button
                  type="button"
                  onClick={() => setScreen("title")}
                  className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-bold"
                >
                  Back
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                {SKY_VANGUARD_ZONES.map((z) => (
                  <button
                    key={z.id}
                    type="button"
                    onClick={() => setSelectedZone(z.zoneIndex)}
                    className={`rounded-xl border p-2.5 text-left ${
                      selectedZone === z.zoneIndex
                        ? "border-cyan-400 bg-cyan-500/20"
                        : "border-slate-800 bg-slate-900"
                    }`}
                  >
                    <div className="text-[10px] font-black text-cyan-400">ZONE {z.zoneIndex}</div>
                    <div className="text-xs font-bold text-white">{z.name}</div>
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {SKY_VANGUARD_STAGES.filter((s) => s.zoneIndex === selectedZone).map((st) => {
                  const unlocked = st.globalIndex <= progress.unlockedStage;
                  const stars = progress.starsByStage[st.id] ?? 0;
                  const hi = progress.highScoresByStage[st.id] ?? 0;
                  return (
                    <div
                      key={st.id}
                      className={`flex flex-col justify-between rounded-xl border p-4 ${
                        unlocked ? "border-slate-700 bg-slate-900" : "border-slate-800/70 bg-slate-900/40 opacity-65"
                      }`}
                    >
                      <div>
                        <div className="flex justify-between text-xs">
                          <span className="font-black text-cyan-400">
                            SORTIE {st.zoneIndex}-{st.stageInZone}
                          </span>
                          <span className="uppercase text-[10px] font-bold text-slate-400">
                            {st.kind.replace("_", " ")}
                          </span>
                        </div>
                        <div className="mt-1 text-sm font-black text-white">{st.name}</div>
                        <div className="mt-2 flex items-center gap-1">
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
                        onClick={() => launchStage(st)}
                        className="mt-3 inline-flex w-full items-center justify-center gap-1 rounded-lg bg-cyan-400 py-1.5 text-xs font-black text-slate-950 disabled:bg-slate-800 disabled:text-slate-500"
                      >
                        {unlocked ? (
                          <>
                            <Play className="h-3.5 w-3.5" /> Launch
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

          {screen === "hangar" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-black text-white">
                  Squadron Hangar (8 Jets) — {progress.medals} Medals
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    setHangarMsg(null);
                    setScreen("title");
                  }}
                  className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-bold"
                >
                  Back
                </button>
              </div>
              {hangarMsg && (
                <div className="rounded-lg border border-cyan-500/40 bg-cyan-500/15 px-3 py-2 text-xs font-bold text-cyan-200">
                  {hangarMsg}
                </div>
              )}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {SKY_VANGUARD_JETS.map((jet) => {
                  const owned = progress.unlockedJetIds.includes(jet.id);
                  const equipped = progress.equippedJetId === jet.id;
                  const lv = progress.jetUpgradeLevel[jet.id] ?? 0;
                  const upCost = 15 * (lv + 1);
                  return (
                    <div
                      key={jet.id}
                      className={`flex flex-col justify-between rounded-xl border p-3.5 ${
                        equipped
                          ? "border-cyan-400 bg-cyan-950/30"
                          : "border-slate-800 bg-slate-900"
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between">
                          <span
                            className="h-4 w-4 rounded-full border border-white/40"
                            style={{ backgroundColor: jet.bodyColor }}
                          />
                          <span className="text-[10px] font-black uppercase text-slate-400">
                            {jet.defaultWeapon}
                          </span>
                        </div>
                        <div className="mt-1.5 text-sm font-black text-white">{jet.name}</div>
                        <div className="text-[11px] text-cyan-300">{jet.callsign}</div>
                        <div className="mt-2 space-y-0.5 text-[11px] text-slate-300">
                          <div>Speed: {jet.baseSpeed}</div>
                          <div>Armor: {jet.baseArmor}</div>
                          <div>Firepower: {Math.round(jet.baseFirepower * 100)}%</div>
                          <div className="text-amber-300">Special: {jet.specialName}</div>
                        </div>
                      </div>
                      <div className="mt-3 space-y-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            const res = unlockOrEquipJet(progress, jet.id);
                            setProgress(res.progress);
                            setHangarMsg(res.ok ? `Selected ${jet.name}` : res.reason ?? null);
                          }}
                          className={`w-full rounded-lg py-1.5 text-xs font-black ${
                            equipped
                              ? "bg-emerald-500 text-slate-950"
                              : owned
                                ? "bg-slate-800 text-white hover:bg-slate-700"
                                : "bg-amber-500 text-slate-950"
                          }`}
                        >
                          {equipped
                            ? "Equipped"
                            : owned
                              ? "Equip Jet"
                              : `Unlock (${jet.unlockCost} Medals)`}
                        </button>
                        {owned && (
                          <button
                            type="button"
                            disabled={lv >= 3}
                            onClick={() => {
                              const res = upgradeJet(progress, jet.id);
                              setProgress(res.progress);
                              setHangarMsg(
                                res.ok ? `Upgraded ${jet.name} to MK-${lv + 2}` : res.reason ?? null,
                              );
                            }}
                            className="w-full rounded-lg border border-cyan-500/40 bg-cyan-500/15 py-1 text-[11px] font-bold text-cyan-200 disabled:opacity-45"
                          >
                            {lv >= 3 ? "MAX MK-IV" : `Upgrade MK-${lv + 2} (${upCost} M)`}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {screen === "achievements" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-black text-white">Pilot Honors</h3>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setProgress(resetSkyVanguardProgress())}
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
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {SKY_VANGUARD_ACHIEVEMENTS.map((ac) => {
                  const unlocked = progress.achievements.includes(ac.id);
                  return (
                    <div
                      key={ac.id}
                      className={`flex items-center gap-3 rounded-xl border p-3.5 ${
                        unlocked ? "border-amber-500/40 bg-amber-500/10" : "border-slate-800 bg-slate-900/50 opacity-60"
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
            <div className="mx-auto flex max-w-4xl flex-col items-center gap-2.5">
              <div className="flex w-full flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="inline-flex items-center gap-1 font-black text-rose-400">
                    <Heart className="h-4 w-4 fill-rose-500" /> {hud.hp}/{hud.maxHp}
                  </span>
                  <span className="font-bold text-amber-300">Lives: {hud.lives}</span>
                  <span className="font-bold text-cyan-300">Bombs: {hud.bombs}</span>
                  <span className="rounded bg-slate-800 px-2 py-0.5 font-black text-sky-300">
                    {hud.weapon} LV.{hud.weaponLevel}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-black text-white">Score: {hud.score}</span>
                  <button
                    type="button"
                    onClick={() => {
                      edgeKeysRef.current.add("KeyB");
                    }}
                    className="rounded border border-rose-500/50 bg-rose-500/20 px-2 py-1 text-[11px] font-black text-rose-200"
                  >
                    <Zap className="inline h-3 w-3 mr-0.5" /> Bomb
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      edgeKeysRef.current.add("KeyQ");
                    }}
                    className="rounded border border-cyan-500/50 bg-cyan-500/20 px-2 py-1 text-[11px] font-black text-cyan-200"
                  >
                    <Shield className="inline h-3 w-3 mr-0.5" /> Weapon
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

              {hud.bossName && (
                <div className="w-full rounded-lg border border-rose-500/40 bg-rose-950/40 px-3 py-1.5">
                  <div className="flex justify-between text-[11px] font-black text-rose-200">
                    <span>DREADNOUGHT: {hud.bossName}</span>
                    <span>
                      {hud.bossHp} / {hud.bossMaxHp}
                    </span>
                  </div>
                  <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-slate-900">
                    <div
                      className="h-full bg-gradient-to-r from-rose-500 to-amber-400"
                      style={{
                        width: `${Math.max(0, Math.min(100, (hud.bossHp / Math.max(1, hud.bossMaxHp)) * 100))}%`,
                      }}
                    />
                  </div>
                </div>
              )}

              <div className="relative overflow-hidden rounded-xl border border-slate-800 bg-black">
                <canvas
                  ref={canvasRef}
                  width={SV_VIEW_W}
                  height={SV_VIEW_H}
                  onPointerDown={(ev) => {
                    pointerRef.current.active = true;
                    updatePointerFromEvent(ev);
                  }}
                  onPointerMove={(ev) => {
                    if (pointerRef.current.active) updatePointerFromEvent(ev);
                  }}
                  onPointerUp={() => {
                    pointerRef.current.active = false;
                  }}
                  onPointerLeave={() => {
                    pointerRef.current.active = false;
                  }}
                  className="block max-h-[68vh] w-auto touch-none select-none cursor-crosshair"
                />

                {hud.banner && (
                  <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 rounded-lg border border-cyan-400/50 bg-slate-950/85 px-3 py-1.5 text-xs font-black text-cyan-200">
                    {hud.banner}
                  </div>
                )}

                {screen === "paused" && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-slate-950/80 backdrop-blur-sm">
                    <div className="text-2xl font-black text-white">SORTIE PAUSED</div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setScreen("playing")}
                        className="rounded-xl bg-cyan-400 px-4 py-2 text-xs font-black text-slate-950"
                      >
                        Resume
                      </button>
                      <button
                        type="button"
                        onClick={() => launchStage(activeStage)}
                        className="rounded-xl border border-slate-700 bg-slate-800 px-4 py-2 text-xs font-bold"
                      >
                        Restart
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          audioEngine.stopMusic();
                          setScreen("zones");
                        }}
                        className="rounded-xl border border-slate-700 bg-slate-800 px-4 py-2 text-xs font-bold"
                      >
                        Zone Map
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {screen === "win" && winSummary && (
            <div className="mx-auto max-w-lg rounded-2xl border border-emerald-500/40 bg-slate-900 p-6 text-center">
              <div className="text-xs font-black uppercase text-emerald-400">AIRSPACE CLEAR</div>
              <h3 className="mt-1 text-2xl font-black text-white">{winSummary.stageName}</h3>
              <div className="my-4 flex justify-center gap-2">
                {[1, 2, 3].map((n) => (
                  <Star
                    key={n}
                    className={`h-8 w-8 ${
                      n <= winSummary.stars ? "fill-amber-400 text-amber-400" : "text-slate-700"
                    }`}
                  />
                ))}
              </div>
              <div className="grid grid-cols-3 gap-2 text-xs text-slate-300">
                <div className="rounded-lg bg-slate-950 p-2">Score: {winSummary.score}</div>
                <div className="rounded-lg bg-slate-950 p-2">Kills: {winSummary.kills}</div>
                <div className="rounded-lg bg-slate-950 p-2">Medals: +{winSummary.medals}</div>
              </div>
              <div className="mt-5 flex justify-center gap-2">
                {!activeStage.isDailyChallenge && (
                  <button
                    type="button"
                    onClick={() =>
                      launchStage(getSkyVanguardStage(Math.min(30, activeStage.globalIndex + 1)))
                    }
                    className="rounded-xl bg-cyan-400 px-5 py-2 text-xs font-black text-slate-950"
                  >
                    Next Sortie
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setScreen("hangar")}
                  className="rounded-xl border border-amber-500/40 bg-amber-500/15 px-4 py-2 text-xs font-bold text-amber-200"
                >
                  Jet Hangar
                </button>
                <button
                  type="button"
                  onClick={() => setScreen("zones")}
                  className="rounded-xl border border-slate-700 bg-slate-800 px-4 py-2 text-xs font-bold"
                >
                  Zone Map
                </button>
              </div>
            </div>
          )}

          {screen === "gameover" && (
            <div className="mx-auto max-w-md rounded-2xl border border-rose-500/40 bg-slate-900 p-6 text-center">
              <div className="text-2xl font-black text-rose-400">WINGSHOT DOWN</div>
              <p className="mt-2 text-xs text-slate-300">
                Return to the Hangar to upgrade your aircraft or launch another sortie.
              </p>
              <div className="mt-5 flex justify-center gap-2">
                <button
                  type="button"
                  onClick={() => launchStage(activeStage)}
                  className="inline-flex items-center gap-1 rounded-xl bg-cyan-400 px-4 py-2 text-xs font-black text-slate-950"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Retry Sortie
                </button>
                <button
                  type="button"
                  onClick={() => setScreen("hangar")}
                  className="rounded-xl border border-slate-700 bg-slate-800 px-4 py-2 text-xs font-bold"
                >
                  Hangar
                </button>
              </div>
            </div>
          )}

          {screen === "victory" && (
            <div className="mx-auto max-w-xl rounded-2xl border border-amber-400/50 bg-gradient-to-b from-slate-900 to-sky-950/40 p-6 text-center">
              <Trophy className="mx-auto h-12 w-12 text-amber-400" />
              <h3 className="mt-2 text-2xl font-black text-white">STEEL STORM VICTORY!</h3>
              <p className="mt-2 text-sm text-slate-300">
                All 30 Sky Vanguard sorties cleared and Orbit Station's Bastion Prime destroyed!
              </p>
              <div className="mt-5 flex justify-center gap-2">
                <button
                  type="button"
                  onClick={() => setScreen("zones")}
                  className="rounded-xl bg-cyan-400 px-4 py-2 text-xs font-black text-slate-950"
                >
                  Replay Any Sortie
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
