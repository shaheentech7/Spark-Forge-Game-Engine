import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  DialogueNode,
  EditorSettings,
  GameScene,
  InputState,
  PlayPhase,
  RuntimeState,
  SceneObject,
  SparkProject,
  TileLayerId,
} from "../types/game";
import {
  createRuntimeState,
  findControlledPlayer,
  getSceneWorldBounds2D,
  isPlayerControlled,
  stepSimulation,
} from "../engine/simulation";
import { audioEngine } from "../engine/audio";
import {
  draw2DGlowPass,
  draw2DVignettePostPass,
  drawActor2D,
  drawParallaxBackdrop2D,
  drawTileLayer2D,
} from "../graphics/canvas2dRenderer";
import { useI18n } from "../i18n";
import {
  AlertTriangle,
  Gamepad2,
  Heart,
  Keyboard,
  Pause,
  Play,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Trophy,
  Wrench,
  X,
} from "lucide-react";

export type ToolMode2D = "move" | "rotate" | "scale" | "tile";

interface SceneViewport2DProps {
  project: SparkProject;
  scene: GameScene;
  isPlaying: boolean;
  selectedId: string | null;
  focusTick?: number;
  focusCanvasTick?: number;
  toolMode: ToolMode2D;
  tileColor: string;
  tileErase: boolean;
  tileLayer?: TileLayerId;
  autoTile?: boolean;
  settings: EditorSettings;
  onSelectObject: (id: string | null) => void;
  onUpdateObject: (id: string, patch: Partial<SceneObject>, recordHistory?: boolean) => void;
  onToggleTile: (
    col: number,
    row: number,
    erase: boolean,
    color: string,
    layer?: TileLayerId,
    recordHistory?: boolean,
  ) => void;
  onDropPaletteItem: (paletteId: string, x: number, y: number, z: number) => void;
  onFixNoPlayer?: () => void;
  onFixZeroSpeed?: (actorId: string) => void;
  onStopPlay: () => void;
}

type DragHandle = "move" | "rotate" | "scale" | "paint" | null;

interface TrailPoint {
  x: number;
  y: number;
  color: string;
  radius: number;
  alpha: number;
}

interface DebugSnapshot {
  mode: SparkProject["mode2d"];
  hasPlayer: boolean;
  playerId: string | null;
  playerX: number;
  playerY: number;
  cameraX: number;
  worldWidth: number;
  vx: number;
  vy: number;
  speed: number;
  grounded: boolean;
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  jump: boolean;
  action: boolean;
  fps: number;
  actorsCount: number;
  particlesCount: number;
  heapMb: number;
}

export const SceneViewport2D: React.FC<SceneViewport2DProps> = ({
  project,
  scene,
  isPlaying,
  selectedId,
  focusTick = 0,
  focusCanvasTick = 0,
  toolMode,
  tileColor,
  tileErase,
  tileLayer = "ground",
  autoTile = true,
  settings,
  onSelectObject,
  onUpdateObject,
  onToggleTile,
  onDropPaletteItem,
  onFixNoPlayer,
  onFixZeroSpeed,
  onStopPlay,
}) => {
  const { t } = useI18n();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const runtimeRef = useRef<RuntimeState | null>(null);
  const trailRef = useRef<TrailPoint[]>([]);
  const focusFlashUntilRef = useRef<number>(0);
  const heldCodesRef = useRef<Set<string>>(new Set());
  const controlsAutoDismissRef = useRef<number | null>(null);
  const cameraRef = useRef({ x: 0, y: 0 });
  const editCameraRef = useRef({ x: 0, y: 0 });
  const prevSceneIdRef = useRef<string | null>(null);

  const inputRef = useRef<InputState>({
    left: false,
    right: false,
    up: false,
    down: false,
    jumpHeld: false,
    jumpJustPressed: false,
    actionJustPressed: false,
  });

  const dragRef = useRef<{
    handle: DragHandle;
    objId: string | null;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    origScaleX: number;
    origScaleY: number;
    origRot: number;
  }>({
    handle: null,
    objId: null,
    startX: 0,
    startY: 0,
    origX: 0,
    origY: 0,
    origScaleX: 1,
    origScaleY: 1,
    origRot: 0,
  });

  const [canvasFocused, setCanvasFocused] = useState(false);
  const [hasReceivedKey, setHasReceivedKey] = useState(false);
  const [needsFocusIdle, setNeedsFocusIdle] = useState(false);
  const [showControlsOverlay, setShowControlsOverlay] = useState(true);
  const [showF3Debug, setShowF3Debug] = useState(false);
  const showF3DebugRef = useRef(false);
  showF3DebugRef.current = showF3Debug;
  const [editCamX, setEditCamX] = useState(0);
  const [stageSize, setStageSize] = useState<{ width: number; height: number } | null>(null);

  const initialBounds = getSceneWorldBounds2D(project, scene);

  const [hudState, setHudState] = useState<{
    phase: PlayPhase;
    sceneIndex: number;
    score: number;
    bestScore: number;
    health: number;
    maxHealth: number;
    lives: number;
    timeRemaining: number;
    dialogue: DialogueNode | null;
    statusMessage: string;
    scriptError: string | null;
    debug: DebugSnapshot;
  }>({
    phase: "playing",
    sceneIndex: 0,
    score: 0,
    bestScore: 0,
    health: project.hud.startHealth,
    maxHealth: project.hud.startHealth,
    lives: project.hud.startLives,
    timeRemaining: project.hud.timerSeconds,
    dialogue: null,
    statusMessage: "",
    scriptError: null,
    debug: {
      mode: project.mode2d,
      hasPlayer: Boolean(findControlledPlayer(scene.objects)),
      playerId: null,
      playerX: 0,
      playerY: 0,
      cameraX: 0,
      worldWidth: initialBounds.worldWidth,
      vx: 0,
      vy: 0,
      speed: 0,
      grounded: false,
      left: false,
      right: false,
      up: false,
      down: false,
      jump: false,
      action: false,
      fps: 60,
      actorsCount: scene.objects.length,
      particlesCount: 0,
      heapMb: 0,
    },
  });

  const latestPropsRef = useRef({ project, scene, selectedId, settings, toolMode, autoTile });
  latestPropsRef.current = { project, scene, selectedId, settings, toolMode, autoTile };

  const { viewWidth, viewHeight, worldWidth, worldHeight } = initialBounds;

  // Fill the available play panel while keeping exact aspect ratio & handling window resize
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const updateSize = () => {
      const availW = el.clientWidth;
      const availH = el.clientHeight;
      if (availW <= 0 || availH <= 0) return;
      const scale = Math.min(availW / viewWidth, availH / viewHeight);
      setStageSize({
        width: Math.max(1, Math.floor(viewWidth * scale)),
        height: Math.max(1, Math.floor(viewHeight * scale)),
      });
    };
    updateSize();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(updateSize) : null;
    ro?.observe(el);
    window.addEventListener("resize", updateSize);
    return () => {
      ro?.disconnect();
      window.removeEventListener("resize", updateSize);
    };
  }, [viewWidth, viewHeight]);

  // Reset edit camera when switching scenes in Edit mode
  useEffect(() => {
    editCameraRef.current = { x: 0, y: 0 };
    setEditCamX(0);
  }, [scene.id]);

  const snapCameraToPlayer = useCallback((rt: RuntimeState, proj: SparkProject) => {
    const sc = proj.scenes.find((s) => s.id === rt.sceneId) ?? proj.scenes[0];
    const bounds = getSceneWorldBounds2D(proj, sc);
    const maxCamX = Math.max(0, bounds.worldWidth - bounds.viewWidth);
    const maxCamY = Math.max(0, bounds.worldHeight - bounds.viewHeight);
    const p = rt.actors.find((a) => a.alive && isPlayerControlled(a));
    if (proj.cameraMode === "fixed" || !p) {
      cameraRef.current = { x: 0, y: 0 };
    } else {
      cameraRef.current = {
        x: Math.max(0, Math.min(maxCamX, p.x - bounds.viewWidth * 0.5)),
        y: Math.max(0, Math.min(maxCamY, p.y - bounds.viewHeight * 0.5)),
      };
    }
    rt.cameraX = cameraRef.current.x;
    rt.cameraY = cameraRef.current.y;
    rt.worldWidth = bounds.worldWidth;
    rt.worldHeight = bounds.worldHeight;
    prevSceneIdRef.current = rt.sceneId;
  }, []);

  const focusGameCanvas = useCallback(() => {
    try {
      const canvas = canvasRef.current;
      if (!canvas) return;
      if (document.activeElement instanceof HTMLElement && document.activeElement !== canvas) {
        document.activeElement.blur();
      }
      window.focus?.();
      canvas.focus({ preventScroll: true });
      const active = document.activeElement === canvas && document.hasFocus();
      setCanvasFocused(active);
      if (active) setNeedsFocusIdle(false);
    } catch {
      // Ignore cross-origin iframe focus restrictions
    }
  }, []);

  // Trigger a crisp focus pulse ring when pressing F in Edit mode (and pan if wide world)
  useEffect(() => {
    if (focusTick > 0 && selectedId && !isPlaying) {
      focusFlashUntilRef.current = performance.now() + 550;
      const sel = scene.objects.find((o) => o.id === selectedId);
      if (sel && worldWidth > viewWidth) {
        const nextCamX = Math.max(0, Math.min(worldWidth - viewWidth, sel.x - viewWidth * 0.5));
        editCameraRef.current.x = nextCamX;
        setEditCamX(Math.round(nextCamX));
      }
    }
  }, [focusTick, selectedId, isPlaying, scene.objects, worldWidth, viewWidth]);

  // Refocus canvas whenever editor toolbar mode switches or fix actions request it
  useEffect(() => {
    if (isPlaying && focusCanvasTick > 0) {
      requestAnimationFrame(() => focusGameCanvas());
    }
  }, [focusCanvasTick, isPlaying, focusGameCanvas]);

  function clientToWorld(clientX: number, clientY: number) {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const cam = isPlaying ? cameraRef.current : editCameraRef.current;
    return {
      x: ((clientX - rect.left) / rect.width) * viewWidth + cam.x,
      y: ((clientY - rect.top) / rect.height) * viewHeight + cam.y,
    };
  }

  function buildDebugSnapshot(rt: RuntimeState | null, proj: SparkProject, measuredFps = 60): DebugSnapshot {
    const p = rt?.actors.find((a) => a.alive && isPlayerControlled(a));
    const sc = rt ? (proj.scenes.find((s) => s.id === rt.sceneId) ?? proj.scenes[0]) : scene;
    const bounds = getSceneWorldBounds2D(proj, sc);
    const perfMem = (performance as unknown as { memory?: { usedJSHeapSize?: number } }).memory;
    return {
      mode: proj.mode2d,
      hasPlayer: Boolean(p),
      playerId: p?.id ?? null,
      playerX: p ? Math.round(p.x) : 0,
      playerY: p ? Math.round(p.y) : 0,
      cameraX: Math.round(isPlaying ? cameraRef.current.x : editCameraRef.current.x),
      worldWidth: Math.round(rt?.worldWidth ?? bounds.worldWidth),
      vx: p ? Math.round(p.vx) : 0,
      vy: p ? Math.round(p.vy) : 0,
      speed: p ? Math.round(p.speed) : 0,
      grounded: Boolean(p?.grounded),
      left: inputRef.current.left,
      right: inputRef.current.right,
      up: inputRef.current.up,
      down: inputRef.current.down,
      jump: inputRef.current.jumpHeld,
      action: inputRef.current.actionJustPressed,
      fps: measuredFps,
      actorsCount: rt?.actors.length ?? sc.objects.length,
      particlesCount: rt?.particles.length ?? 0,
      heapMb: perfMem?.usedJSHeapSize ? Math.round(perfMem.usedJSHeapSize / (1024 * 1024)) : 0,
    };
  }

  const restartPlay = useCallback(() => {
    const proj = latestPropsRef.current.project;
    const rt = createRuntimeState(proj);
    runtimeRef.current = rt;
    trailRef.current = [];
    snapCameraToPlayer(rt, proj);
    document.body.dataset.state = "playing";
    setShowControlsOverlay(true);
    setHudState({
      phase: rt.phase,
      sceneIndex: rt.sceneIndex,
      score: rt.score,
      bestScore: rt.bestScore,
      health: rt.health,
      maxHealth: rt.maxHealth,
      lives: rt.lives,
      timeRemaining: rt.timeRemaining,
      dialogue: rt.activeDialogue,
      statusMessage: rt.statusMessage,
      scriptError: rt.scriptError,
      debug: buildDebugSnapshot(rt, proj),
    });
    requestAnimationFrame(() => focusGameCanvas());
  }, [focusGameCanvas, snapCameraToPlayer]);

  const startNextLevel = useCallback(() => {
    const proj = latestPropsRef.current.project;
    const curIdx = runtimeRef.current?.sceneIndex ?? 0;
    if (curIdx + 1 >= proj.scenes.length) return;
    const rt = createRuntimeState(proj, curIdx + 1);
    runtimeRef.current = rt;
    trailRef.current = [];
    snapCameraToPlayer(rt, proj);
    document.body.dataset.state = "playing";
    setHudState((prev) => ({
      ...prev,
      phase: rt.phase,
      sceneIndex: rt.sceneIndex,
      score: rt.score,
      bestScore: Math.max(prev.bestScore, rt.bestScore),
      health: rt.health,
      maxHealth: rt.maxHealth,
      lives: rt.lives,
      timeRemaining: rt.timeRemaining,
      dialogue: rt.activeDialogue,
      statusMessage: rt.statusMessage,
      scriptError: rt.scriptError,
      debug: buildDebugSnapshot(rt, proj),
    }));
    requestAnimationFrame(() => focusGameCanvas());
  }, [focusGameCanvas, snapCameraToPlayer]);

  const togglePause = useCallback(() => {
    const rt = runtimeRef.current;
    if (!rt) return;
    if (rt.phase === "playing") {
      rt.phase = "paused";
      document.body.dataset.state = "paused";
    } else if (rt.phase === "paused") {
      rt.phase = "playing";
      document.body.dataset.state = "playing";
      requestAnimationFrame(() => focusGameCanvas());
    }
    setHudState((prev) => ({ ...prev, phase: rt.phase }));
  }, [focusGameCanvas]);

  // If the user applies a 1-click fix (adds player or changes speed) while still in Play, sync runtime immediately
  const scenePlayer = findControlledPlayer(scene.objects);
  const scenePlayerId = scenePlayer?.id ?? null;
  const scenePlayerSpeed = scenePlayer?.speed ?? 0;
  useEffect(() => {
    if (!isPlaying) return;
    const rt = runtimeRef.current;
    if (!rt) return;
    const rtHasPlayer = rt.actors.some((a) => a.alive && isPlayerControlled(a));
    if (!rtHasPlayer && scenePlayerId) {
      restartPlay();
      return;
    }
    if (scenePlayerId) {
      const rtActor = rt.actors.find((a) => a.id === scenePlayerId);
      if (rtActor && rtActor.speed !== scenePlayerSpeed) {
        rtActor.speed = scenePlayerSpeed;
      }
    }
  }, [isPlaying, scenePlayerId, scenePlayerSpeed, restartPlay]);

  const handlePlayKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (!isPlaying) return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target?.isContentEditable) {
        return;
      }

      if (e.code === "F3" || e.key === "F3") {
        e.preventDefault();
        if (!e.repeat) {
          setShowF3Debug((v) => !v);
        }
        return;
      }

      const k = e.key.toLowerCase();
      const isMovementOrAction =
        ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space", "KeyW", "KeyA", "KeyS", "KeyD", "KeyE", "Enter"].includes(
          e.code,
        ) || [" ", "arrowup", "arrowdown", "arrowleft", "arrowright", "w", "a", "s", "d", "e", "enter"].includes(k);

      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code) || k === " ") {
        e.preventDefault();
      }

      // If focus was sitting on a toolbar/HUD button, blur it so Space/Enter never clicks UI controls
      if (document.activeElement instanceof HTMLElement && document.activeElement !== canvasRef.current) {
        document.activeElement.blur();
        canvasRef.current?.focus({ preventScroll: true });
      }

      const codeKey = e.code || k;
      const wasHeld = heldCodesRef.current.has(codeKey);
      heldCodesRef.current.add(codeKey);

      const inp = inputRef.current;
      if (e.code === "ArrowLeft" || e.code === "KeyA" || k === "arrowleft" || k === "a") inp.left = true;
      if (e.code === "ArrowRight" || e.code === "KeyD" || k === "arrowright" || k === "d") inp.right = true;
      if (e.code === "ArrowUp" || e.code === "KeyW" || k === "arrowup" || k === "w") inp.up = true;
      if (e.code === "ArrowDown" || e.code === "KeyS" || k === "arrowdown" || k === "s") inp.down = true;
      if (
        e.code === "Space" ||
        k === " " ||
        ((e.code === "ArrowUp" || e.code === "KeyW" || k === "arrowup" || k === "w") &&
          latestPropsRef.current.project.mode2d !== "topdown")
      ) {
        if (!inp.jumpHeld) inp.jumpJustPressed = true;
        inp.jumpHeld = true;
      }
      if (!wasHeld && (e.code === "KeyE" || e.code === "Enter" || k === "e" || k === "enter")) {
        inp.actionJustPressed = true;
      }
      if (!wasHeld && (e.code === "Escape" || e.code === "KeyP" || k === "p")) {
        togglePause();
      }
      if (!wasHeld && (e.code === "KeyR" || k === "r")) {
        restartPlay();
      }

      if (isMovementOrAction) {
        setHasReceivedKey(true);
        setNeedsFocusIdle(false);
        setCanvasFocused(true);
        if (controlsAutoDismissRef.current === null) {
          controlsAutoDismissRef.current = window.setTimeout(() => {
            setShowControlsOverlay(false);
            controlsAutoDismissRef.current = null;
          }, 3600);
        }
      }
    },
    [isPlaying, restartPlay, togglePause],
  );

  const handlePlayKeyUp = useCallback((e: KeyboardEvent) => {
    const k = e.key.toLowerCase();
    heldCodesRef.current.delete(e.code || k);
    const inp = inputRef.current;
    if (e.code === "ArrowLeft" || e.code === "KeyA" || k === "arrowleft" || k === "a") inp.left = false;
    if (e.code === "ArrowRight" || e.code === "KeyD" || k === "arrowright" || k === "d") inp.right = false;
    if (e.code === "ArrowUp" || e.code === "KeyW" || k === "arrowup" || k === "w") inp.up = false;
    if (e.code === "ArrowDown" || e.code === "KeyS" || k === "arrowdown" || k === "s") inp.down = false;
    if (
      e.code === "Space" ||
      k === " " ||
      ((e.code === "ArrowUp" || e.code === "KeyW" || k === "arrowup" || k === "w") &&
        latestPropsRef.current.project.mode2d !== "topdown")
    ) {
      inp.jumpHeld = false;
    }
  }, []);

  // Initialize / teardown play mode
  useEffect(() => {
    if (!isPlaying) {
      runtimeRef.current = null;
      trailRef.current = [];
      heldCodesRef.current.clear();
      setHasReceivedKey(false);
      setNeedsFocusIdle(false);
      setCanvasFocused(false);
      if (controlsAutoDismissRef.current !== null) {
        window.clearTimeout(controlsAutoDismissRef.current);
        controlsAutoDismissRef.current = null;
      }
      document.body.dataset.state = "editor";
      return;
    }

    setHasReceivedKey(false);
    setNeedsFocusIdle(false);
    setShowControlsOverlay(true);
    restartPlay();

    // Ensure keyboard focus sits inside the game viewport (crucial inside iframes)
    focusGameCanvas();
    const rafFocus = requestAnimationFrame(() => focusGameCanvas());
    const tFocus = window.setTimeout(() => focusGameCanvas(), 75);

    // If after 1.8s in Play mode the canvas/window has no focus or no key was received yet, surface prompt
    const idleCheckTimer = window.setTimeout(() => {
      const hasFocus = document.hasFocus() && document.activeElement === canvasRef.current;
      if (!hasFocus) {
        setCanvasFocused(false);
        setNeedsFocusIdle(true);
      }
    }, 1200);

    const clearAll = () => {
      heldCodesRef.current.clear();
      inputRef.current = {
        left: false,
        right: false,
        up: false,
        down: false,
        jumpHeld: false,
        jumpJustPressed: false,
        actionJustPressed: false,
      };
      setCanvasFocused(false);
    };

    const onVisibility = () => {
      if (document.hidden) clearAll();
    };

    const onWindowFocus = () => {
      setCanvasFocused(document.activeElement === canvasRef.current);
    };

    window.addEventListener("keydown", handlePlayKeyDown, { capture: true });
    window.addEventListener("keyup", handlePlayKeyUp, { capture: true });
    document.addEventListener("keydown", handlePlayKeyDown, { capture: true });
    document.addEventListener("keyup", handlePlayKeyUp, { capture: true });
    window.addEventListener("blur", clearAll);
    window.addEventListener("focus", onWindowFocus);
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      clearAll();
      cancelAnimationFrame(rafFocus);
      clearTimeout(tFocus);
      clearTimeout(idleCheckTimer);
      if (controlsAutoDismissRef.current !== null) {
        window.clearTimeout(controlsAutoDismissRef.current);
        controlsAutoDismissRef.current = null;
      }
      window.removeEventListener("keydown", handlePlayKeyDown, { capture: true });
      window.removeEventListener("keyup", handlePlayKeyUp, { capture: true });
      document.removeEventListener("keydown", handlePlayKeyDown, { capture: true });
      document.removeEventListener("keyup", handlePlayKeyUp, { capture: true });
      window.removeEventListener("blur", clearAll);
      window.removeEventListener("focus", onWindowFocus);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [isPlaying, restartPlay, focusGameCanvas, handlePlayKeyDown, handlePlayKeyUp]);

  // Render loop: on-demand in Edit mode, continuous 60fps in Play mode
  useEffect(() => {
    let rafId = 0;
    let timerId = 0;
    let disposed = false;
    let lastTime = performance.now();
    let hudSyncAccum = 0;

    const drawScene = (now: number) => {
      const { project: proj, scene: sc, selectedId: selId, settings: st, toolMode: mode, autoTile: useAutoTile } =
        latestPropsRef.current;
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const rt = runtimeRef.current;
      const activeScene = isPlaying && rt ? (proj.scenes.find((s) => s.id === rt.sceneId) ?? sc) : sc;
      const bounds = getSceneWorldBounds2D(proj, activeScene);
      const curViewW = bounds.viewWidth;
      const curViewH = bounds.viewHeight;
      const curWorldW = bounds.worldWidth;
      const curWorldH = bounds.worldHeight;

      if (canvas.width !== curViewW) canvas.width = curViewW;
      if (canvas.height !== curViewH) canvas.height = curViewH;

      ctx.imageSmoothingEnabled = !activeScene.pixelArt2D;

      const maxCamX = Math.max(0, curWorldW - curViewW);
      const maxCamY = Math.max(0, curWorldH - curViewH);
      const activeCam = isPlaying ? cameraRef.current : editCameraRef.current;
      const camX = Math.max(0, Math.min(maxCamX, activeCam.x));
      const camY = Math.max(0, Math.min(maxCamY, activeCam.y));

      const playerActor = rt?.actors.find((a) => isPlayerControlled(a) && a.alive);
      if (isPlaying) {
        canvas.dataset.hasPlayer = playerActor ? "true" : "false";
        canvas.dataset.mode2d = proj.mode2d;
        canvas.dataset.playerX = playerActor ? String(Math.round(playerActor.x)) : "";
        canvas.dataset.playerY = playerActor ? String(Math.round(playerActor.y)) : "";
        canvas.dataset.playerSpeed = playerActor ? String(Math.round(playerActor.speed)) : "";
        canvas.dataset.cameraX = String(Math.round(camX));
        canvas.dataset.worldWidth = String(Math.round(curWorldW));
      } else {
        delete canvas.dataset.hasPlayer;
        delete canvas.dataset.playerX;
        delete canvas.dataset.playerY;
        delete canvas.dataset.playerSpeed;
        delete canvas.dataset.cameraX;
        delete canvas.dataset.worldWidth;
      }

      ctx.save();
      const elapsedSec = isPlaying && rt ? rt.elapsed : now / 1000;
      drawParallaxBackdrop2D(ctx, activeScene, curViewW, curViewH, camX, st.qualityPreset, elapsedSec);

      // Apply camera shake + world camera offset (-camX, -camY)
      if (isPlaying && rt && rt.shakeTrauma > 0) {
        const shake = rt.shakeTrauma * rt.shakeTrauma * 10;
        ctx.translate((Math.random() * 2 - 1) * shake, (Math.random() * 2 - 1) * shake);
      }
      ctx.translate(-Math.round(camX), -Math.round(camY));

      if (!isPlaying) {
        const gs = st.gridSize || 20;
        const gridStartX = Math.floor(camX / gs) * gs;
        const gridEndX = Math.min(curWorldW, camX + curViewW + gs);
        ctx.strokeStyle = "rgba(148,163,184,0.1)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let x = gridStartX; x <= gridEndX; x += gs) {
          ctx.moveTo(x, 0);
          ctx.lineTo(x, curWorldH);
        }
        for (let y = 0; y <= curWorldH; y += gs) {
          ctx.moveTo(gridStartX, y);
          ctx.lineTo(gridEndX, y);
        }
        ctx.stroke();

        if (mode === "tile") {
          const tileStartX = Math.floor(camX / 40) * 40;
          const tileEndX = Math.min(curWorldW, camX + curViewW + 40);
          ctx.strokeStyle = "rgba(245,158,11,0.24)";
          ctx.beginPath();
          for (let x = tileStartX; x <= tileEndX; x += 40) {
            ctx.moveTo(x, 0);
            ctx.lineTo(x, curWorldH);
          }
          for (let y = 0; y <= curWorldH; y += 40) {
            ctx.moveTo(tileStartX, y);
            ctx.lineTo(tileEndX, y);
          }
          ctx.stroke();
        }
      }

      const viewBounds = { camX, viewWidth: curViewW };
      drawTileLayer2D(ctx, activeScene.tiles, "background", 40, useAutoTile, viewBounds);
      drawTileLayer2D(ctx, activeScene.tiles, "ground", 40, useAutoTile, viewBounds);

      if (isPlaying && rt && st.qualityPreset !== "low") {
        if (playerActor && (Math.abs(playerActor.vx) > 40 || Math.abs(playerActor.vy) > 40)) {
          trailRef.current.push({
            x: playerActor.x,
            y: playerActor.y,
            color: playerActor.color,
            radius: Math.max(4, Math.min(12, playerActor.width * 0.22)),
            alpha: 0.35,
          });
        }
        for (const p of rt.projectiles) {
          trailRef.current.push({
            x: p.x,
            y: p.y,
            color: p.color,
            radius: 3.5,
            alpha: 0.45,
          });
        }
        if (trailRef.current.length > 50) {
          trailRef.current.splice(0, trailRef.current.length - 50);
        }
        for (let i = trailRef.current.length - 1; i >= 0; i--) {
          const tp = trailRef.current[i];
          tp.alpha *= 0.86;
          if (tp.alpha < 0.03) {
            trailRef.current.splice(i, 1);
            continue;
          }
          ctx.globalAlpha = tp.alpha;
          ctx.fillStyle = tp.color;
          ctx.beginPath();
          ctx.arc(tp.x, tp.y, tp.radius * tp.alpha * 2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }

      const list = isPlaying && rt ? rt.actors : activeScene.objects;
      const elapsed = isPlaying && rt ? rt.elapsed : now / 1000;
      const requestEditRedraw = !isPlaying ? () => requestAnimationFrame((ts) => drawScene(ts)) : undefined;
      for (const item of list) {
        const hw = (item.width * item.scaleX) / 2 + 40;
        if (item.x + hw < camX || item.x - hw > camX + curViewW) continue;
        drawActor2D(ctx, item, elapsed, st.colorBlindSafe, isPlaying, requestEditRedraw);
      }

      drawTileLayer2D(ctx, activeScene.tiles, "foreground", 40, useAutoTile, viewBounds);

      if (isPlaying && rt) {
        for (const p of rt.projectiles) {
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, 5, 0, Math.PI * 2);
          ctx.fill();
        }
        for (const pt of rt.particles) {
          ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
          ctx.fillStyle = pt.color;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
        for (const pop of rt.popups) {
          ctx.globalAlpha = Math.max(0, pop.life / 0.75);
          ctx.fillStyle = pop.color;
          ctx.font = "bold 15px Plus Jakarta Sans, sans-serif";
          ctx.textAlign = "center";
          ctx.fillText(pop.text, pop.x, pop.y);
        }
        ctx.globalAlpha = 1;
      }

      if (activeScene.lighting2DEnabled !== false && st.qualityPreset !== "low") {
        const visibleGlowList = list.filter((a) => a.x >= camX - 180 && a.x <= camX + curViewW + 180);
        draw2DGlowPass(ctx, visibleGlowList, isPlaying && rt ? rt.projectiles : [], st.qualityPreset, {
          scene: activeScene,
          camX,
          viewWidth: curViewW,
          viewHeight: curViewH,
        });
      }

      if (!isPlaying && selId) {
        const sel = activeScene.objects.find((o) => o.id === selId);
        if (sel && sel.visible !== false) {
          const w = sel.width * sel.scaleX;
          const h = sel.height * sel.scaleY;
          ctx.save();
          ctx.translate(sel.x, sel.y);
          if (sel.rotation) {
            ctx.rotate((sel.rotation * Math.PI) / 180);
          }
          ctx.strokeStyle = "#f59e0b";
          ctx.lineWidth = 2;
          ctx.setLineDash([5, 4]);
          ctx.strokeRect(-w / 2 - 4, -h / 2 - 4, w + 8, h + 8);
          ctx.setLineDash([]);

          if (now < focusFlashUntilRef.current) {
            const tPulse = 1 - (focusFlashUntilRef.current - now) / 550;
            ctx.strokeStyle = "rgba(56, 189, 248, 0.85)";
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.arc(0, 0, Math.max(w, h) * 0.75 + tPulse * 28, 0, Math.PI * 2);
            ctx.stroke();
          }

          ctx.fillStyle = "#38bdf8";
          ctx.fillRect(w / 2 + 1, h / 2 + 1, 10, 10);

          ctx.beginPath();
          ctx.moveTo(0, -h / 2 - 4);
          ctx.lineTo(0, -h / 2 - 22);
          ctx.strokeStyle = "#f59e0b";
          ctx.stroke();
          ctx.fillStyle = "#f59e0b";
          ctx.beginPath();
          ctx.arc(0, -h / 2 - 24, 6, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      ctx.restore();
      if (activeScene.postProcessing?.vignette !== false) {
        draw2DVignettePostPass(ctx, curViewW, curViewH, st.qualityPreset);
      }
    };

    if (!isPlaying) {
      const renderOnceOrFlash = (now: number) => {
        drawScene(now);
        if (now < focusFlashUntilRef.current) {
          rafId = requestAnimationFrame(renderOnceOrFlash);
        }
      };
      rafId = requestAnimationFrame(renderOnceOrFlash);
      return () => cancelAnimationFrame(rafId);
    }

    let fpsFrames = 0;
    let fpsWinStart = performance.now();
    let currentFps = 60;

    const playLoop = (now: number) => {
      if (disposed) return;
      if (document.hidden) {
        lastTime = performance.now();
        timerId = window.setTimeout(() => {
          if (!disposed) rafId = requestAnimationFrame(playLoop);
        }, 120);
        return;
      }
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      fpsFrames += 1;
      if (now - fpsWinStart >= 600) {
        currentFps = Math.max(1, Math.round((fpsFrames * 1000) / (now - fpsWinStart)));
        fpsFrames = 0;
        fpsWinStart = now;
      }
      const dt = Math.min(Math.max(rawDt, 0.001), 0.05);
      const { project: proj } = latestPropsRef.current;
      const rt = runtimeRef.current;

      if (rt) {
        stepSimulation(rt, inputRef.current, rawDt, proj);
        inputRef.current.jumpJustPressed = false;
        inputRef.current.actionJustPressed = false;

        // Smooth camera follow (or snap on scene switch / reset when fixed)
        if (rt.sceneId !== prevSceneIdRef.current) {
          snapCameraToPlayer(rt, proj);
        } else {
          const activeSc = proj.scenes.find((s) => s.id === rt.sceneId) ?? proj.scenes[0];
          const bounds = getSceneWorldBounds2D(proj, activeSc);
          const maxCamX = Math.max(0, bounds.worldWidth - bounds.viewWidth);
          const maxCamY = Math.max(0, bounds.worldHeight - bounds.viewHeight);
          if (proj.cameraMode === "fixed") {
            cameraRef.current = { x: 0, y: 0 };
          } else {
            const p = rt.actors.find((a) => a.alive && isPlayerControlled(a));
            if (p) {
              const targetX = Math.max(0, Math.min(maxCamX, p.x - bounds.viewWidth * 0.5));
              const targetY = Math.max(0, Math.min(maxCamY, p.y - bounds.viewHeight * 0.5));
              const alpha = 1 - Math.exp(-9 * dt);
              cameraRef.current.x = Math.max(
                0,
                Math.min(maxCamX, cameraRef.current.x + (targetX - cameraRef.current.x) * alpha),
              );
              cameraRef.current.y = Math.max(
                0,
                Math.min(maxCamY, cameraRef.current.y + (targetY - cameraRef.current.y) * alpha),
              );
            }
          }
          rt.cameraX = cameraRef.current.x;
          rt.cameraY = cameraRef.current.y;
          rt.worldWidth = bounds.worldWidth;
          rt.worldHeight = bounds.worldHeight;
        }

        for (const ev of rt.events) {
          if (ev.type === "sound" && ev.sound) {
            audioEngine.playPreset(ev.sound, proj.soundOverrides);
          }
        }

        hudSyncAccum += rawDt;
        const syncThreshold = showF3DebugRef.current ? 0.04 : 0.085;
        if (hudSyncAccum >= syncThreshold || rt.phase !== "playing" || rt.activeDialogue !== null || rt.events.length > 0) {
          hudSyncAccum = 0;
          document.body.dataset.state = rt.phase === "victory" ? "gameover" : rt.phase;
          setHudState({
            phase: rt.phase,
            sceneIndex: rt.sceneIndex,
            score: rt.score,
            bestScore: rt.bestScore,
            health: rt.health,
            maxHealth: rt.maxHealth,
            lives: rt.lives,
            timeRemaining: rt.timeRemaining,
            dialogue: rt.activeDialogue,
            statusMessage: rt.statusMessage,
            scriptError: rt.scriptError,
            debug: buildDebugSnapshot(rt, proj, currentFps),
          });
        }
      }

      drawScene(now);
      if (rawDt > 0.035) {
        timerId = window.setTimeout(() => {
          if (!disposed) rafId = requestAnimationFrame(playLoop);
        }, 16);
      } else {
        rafId = requestAnimationFrame(playLoop);
      }
    };

    rafId = requestAnimationFrame(playLoop);
    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      clearTimeout(timerId);
    };
  }, [isPlaying, scene, selectedId, focusTick, toolMode, autoTile, settings, viewWidth, viewHeight, worldWidth, worldHeight, editCamX, snapCameraToPlayer]);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    focusGameCanvas();
    if (isPlaying) return;
    const pos = clientToWorld(e.clientX, e.clientY);

    if (toolMode === "tile") {
      const col = Math.floor(pos.x / 40);
      const row = Math.floor(pos.y / 40);
      onToggleTile(col, row, tileErase || e.button === 2, tileColor, tileLayer, true);
      dragRef.current = {
        handle: "paint",
        objId: null,
        startX: pos.x,
        startY: pos.y,
        origX: 0,
        origY: 0,
        origScaleX: 1,
        origScaleY: 1,
        origRot: 0,
      };
      e.currentTarget.setPointerCapture(e.pointerId);
      return;
    }

    if (selectedId) {
      const sel = scene.objects.find((o) => o.id === selectedId);
      if (sel && sel.visible !== false) {
        const w = sel.width * sel.scaleX;
        const h = sel.height * sel.scaleY;
        const scaleDist = Math.hypot(pos.x - (sel.x + w / 2 + 6), pos.y - (sel.y + h / 2 + 6));
        const rotDist = Math.hypot(pos.x - sel.x, pos.y - (sel.y - h / 2 - 24));
        if (scaleDist <= 14) {
          dragRef.current = {
            handle: "scale",
            objId: sel.id,
            startX: pos.x,
            startY: pos.y,
            origX: sel.x,
            origY: sel.y,
            origScaleX: sel.scaleX,
            origScaleY: sel.scaleY,
            origRot: sel.rotation,
          };
          e.currentTarget.setPointerCapture(e.pointerId);
          return;
        }
        if (rotDist <= 14) {
          dragRef.current = {
            handle: "rotate",
            objId: sel.id,
            startX: pos.x,
            startY: pos.y,
            origX: sel.x,
            origY: sel.y,
            origScaleX: sel.scaleX,
            origScaleY: sel.scaleY,
            origRot: sel.rotation,
          };
          e.currentTarget.setPointerCapture(e.pointerId);
          return;
        }
      }
    }

    let hitObj: SceneObject | null = null;
    for (let i = scene.objects.length - 1; i >= 0; i--) {
      const o = scene.objects[i];
      if (o.visible === false) continue;
      const hw = (o.width * o.scaleX) / 2 + 4;
      const hh = (o.height * o.scaleY) / 2 + 4;
      if (Math.abs(pos.x - o.x) <= hw && Math.abs(pos.y - o.y) <= hh) {
        hitObj = o;
        break;
      }
    }

    if (hitObj) {
      onSelectObject(hitObj.id);
      const handle: DragHandle = toolMode === "rotate" ? "rotate" : toolMode === "scale" ? "scale" : "move";
      dragRef.current = {
        handle,
        objId: hitObj.id,
        startX: pos.x,
        startY: pos.y,
        origX: hitObj.x,
        origY: hitObj.y,
        origScaleX: hitObj.scaleX,
        origScaleY: hitObj.scaleY,
        origRot: hitObj.rotation,
      };
      e.currentTarget.setPointerCapture(e.pointerId);
    } else {
      onSelectObject(null);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (isPlaying || !dragRef.current.handle) return;
    const pos = clientToWorld(e.clientX, e.clientY);
    const d = dragRef.current;

    if (d.handle === "paint") {
      const col = Math.floor(pos.x / 40);
      const row = Math.floor(pos.y / 40);
      onToggleTile(col, row, tileErase || e.buttons === 2, tileColor, tileLayer, false);
      return;
    }

    if (!d.objId) return;
    if (d.handle === "move") {
      let nx = d.origX + (pos.x - d.startX);
      let ny = d.origY + (pos.y - d.startY);
      if (settings.snapToGrid) {
        const gs = settings.gridSize || 20;
        nx = Math.round(nx / gs) * gs;
        ny = Math.round(ny / gs) * gs;
      }
      onUpdateObject(d.objId, { x: Math.round(nx), y: Math.round(ny) }, false);
    } else if (d.handle === "scale") {
      const dx = pos.x - d.startX;
      const dy = pos.y - d.startY;
      const nsx = Math.max(0.3, Math.min(4, +(d.origScaleX + dx / 60).toFixed(2)));
      const nsy = Math.max(0.3, Math.min(4, +(d.origScaleY + dy / 60).toFixed(2)));
      onUpdateObject(d.objId, { scaleX: nsx, scaleY: nsy }, false);
    } else if (d.handle === "rotate") {
      const angle = (Math.atan2(pos.y - d.origY, pos.x - d.origX) * 180) / Math.PI + 90;
      onUpdateObject(d.objId, { rotation: Math.round(angle) }, false);
    }
  };

  const handlePointerUp = () => {
    if (dragRef.current.objId && dragRef.current.handle) {
      const obj = scene.objects.find((o) => o.id === dragRef.current.objId);
      if (obj) {
        onUpdateObject(
          obj.id,
          { x: obj.x, y: obj.y, scaleX: obj.scaleX, scaleY: obj.scaleY, rotation: obj.rotation },
          true,
        );
      }
    }
    dragRef.current.handle = null;
    dragRef.current.objId = null;
  };

  const handleDrop = (e: React.DragEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    if (isPlaying) return;
    const paletteId = e.dataTransfer.getData("application/sparkforge-asset");
    if (!paletteId) return;
    const pos = clientToWorld(e.clientX, e.clientY);
    onDropPaletteItem(paletteId, Math.round(pos.x), Math.round(pos.y), 0);
  };

  const hasControlledPlayer = Boolean(scenePlayer);
  const showClickForKeyboardPrompt =
    isPlaying &&
    hasControlledPlayer &&
    hudState.phase === "playing" &&
    !hasReceivedKey &&
    (!canvasFocused || needsFocusIdle);

  const controlsHintLines =
    project.mode2d === "topdown"
      ? [
          { keys: "WASD / Arrow Keys", action: "Move in 4 directions" },
          { keys: "E / Enter", action: "Action / Shoot" },
          { keys: "P", action: "Pause · R Restart" },
        ]
      : [
          { keys: "A / D or ← / →", action: project.mode2d === "runner" ? "Steer speed" : "Move left & right" },
          { keys: "Space / W / ↑", action: "Jump" },
          { keys: "E / Enter", action: "Action · P Pause · R Restart" },
        ];

  return (
    <div
      ref={containerRef}
      onPointerDown={(e) => {
        if (isPlaying && (e.target === e.currentTarget || e.target === canvasRef.current)) {
          focusGameCanvas();
        }
      }}
      className="relative w-full h-full flex items-center justify-center overflow-hidden"
    >
      <div
        className="relative rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 shadow-lg bg-slate-950"
        style={
          stageSize
            ? { width: stageSize.width, height: stageSize.height }
            : { width: "100%", height: "100%" }
        }
      >
        <canvas
          ref={canvasRef}
          tabIndex={0}
          data-testid="scene-canvas-2d"
          width={viewWidth}
          height={viewHeight}
          onFocus={() => {
            setCanvasFocused(true);
            setNeedsFocusIdle(false);
          }}
          onBlur={() => setCanvasFocused(false)}
          onKeyDown={(e) => handlePlayKeyDown(e.nativeEvent)}
          onKeyUp={(e) => handlePlayKeyUp(e.nativeEvent)}
          onWheel={(e) => {
            if (!isPlaying && worldWidth > viewWidth) {
              const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.shiftKey ? e.deltaY : 0;
              if (delta !== 0) {
                const nextX = Math.max(0, Math.min(worldWidth - viewWidth, editCameraRef.current.x + delta));
                editCameraRef.current.x = nextX;
                setEditCamX(Math.round(nextX));
              }
            }
          }}
          onContextMenu={(e) => e.preventDefault()}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onDragOver={(e) => e.preventDefault()}
          onDrop={handleDrop}
          className="block w-full h-full touch-none select-none cursor-crosshair outline-none"
          style={{
            imageRendering: scene.pixelArt2D ? "pixelated" : "auto",
          }}
        />

        {/* Edit-Mode Level Horizontal Scrollbar for wide worlds */}
        {!isPlaying && worldWidth > viewWidth && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute bottom-2 left-3 right-3 flex items-center gap-2 bg-slate-950/80 border border-slate-700/80 rounded-lg px-2.5 py-1 text-[11px] text-slate-300"
          >
            <span className="shrink-0 font-mono text-amber-400">World Scroll</span>
            <input
              type="range"
              min={0}
              max={Math.max(0, worldWidth - viewWidth)}
              value={editCamX}
              aria-label="Scroll level horizontally"
              onChange={(e) => {
                const nextX = Number(e.target.value);
                editCameraRef.current.x = nextX;
                setEditCamX(nextX);
              }}
              className="flex-1 accent-amber-500 h-1.5 cursor-pointer"
            />
            <span className="shrink-0 font-mono tabular-nums text-[10px] text-slate-400">
              {editCamX} / {worldWidth}px
            </span>
          </div>
        )}

        {/* Empty Scene Prompt */}
        {!isPlaying && scene.objects.length === 0 && scene.tiles.length === 0 && (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center p-6">
            <div className="bg-white/95 dark:bg-slate-900/95 border border-slate-200 dark:border-slate-700 rounded-xl px-6 py-4 shadow-lg">
              <p className="font-display font-semibold text-base text-slate-900 dark:text-slate-100">
                Drag something here to start
              </p>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                Drop a Hero, Platform, Coin, or Goal from the Asset Browser below.
              </p>
            </div>
          </div>
        )}

        {/* Play Mode HUD (drawn without camera offset) */}
        {isPlaying && (
          <div className="pointer-events-none absolute inset-0 flex flex-col justify-between p-3">
            <div className="flex items-start justify-between gap-4">
              <div className="flex flex-col items-start gap-2">
                <div className="flex flex-wrap items-center gap-3 bg-slate-950/90 text-white px-3.5 py-2 rounded-lg border border-slate-700/80 shadow-md">
                  {project.hud.showScore && (
                    <div className="flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-amber-400" />
                      <span className="text-xs uppercase tracking-wide text-slate-400">Score</span>
                      <span className="font-display font-bold text-lg tabular-nums" data-testid="hud-score">
                        {hudState.score}
                      </span>
                    </div>
                  )}
                  {project.hud.showHealth && (
                    <div className="flex items-center gap-1.5" data-testid="hud-health">
                      <span className="text-xs uppercase tracking-wide text-slate-400">HP</span>
                      <div className="flex items-center gap-1">
                        {Array.from({ length: hudState.maxHealth }).map((_, idx) => (
                          <Heart
                            key={idx}
                            className={`w-4 h-4 ${
                              idx < hudState.health ? "text-rose-500 fill-rose-500" : "text-slate-600"
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                  )}
                  {project.hud.showLives && (
                    <div className="text-xs font-medium text-slate-300 tabular-nums">Lives: {hudState.lives}</div>
                  )}
                  {project.hud.showTimer && project.hud.timerSeconds > 0 && (
                    <div className="text-xs font-semibold text-amber-300 tabular-nums">
                      Time: {Math.ceil(hudState.timeRemaining)}s
                    </div>
                  )}
                </div>

                {/* F3 Live Debug Overlay */}
                {showF3Debug && (
                  <div
                    data-testid="f3-debug-overlay"
                    className="bg-slate-950/90 border border-emerald-500/60 text-emerald-300 font-mono text-xs px-3 py-1.5 rounded-lg shadow-lg tabular-nums space-y-0.5"
                  >
                    <div>FPS: {hudState.debug.fps} · Actors: {hudState.debug.actorsCount} · Particles: {hudState.debug.particlesCount}</div>
                    <div>playerX: {hudState.debug.playerX} · cameraX: {hudState.debug.cameraX}</div>
                    <div>worldWidth: {hudState.debug.worldWidth}{hudState.debug.heapMb ? ` · Heap: ${hudState.debug.heapMb} MB` : ""}</div>
                  </div>
                )}
              </div>

              <div
                onPointerDown={(e) => e.stopPropagation()}
                className="pointer-events-auto flex items-center gap-1.5"
              >
                <button
                  type="button"
                  tabIndex={-1}
                  data-testid="toggle-controls-overlay-btn"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    setShowControlsOverlay((v) => !v);
                    focusGameCanvas();
                  }}
                  title="Show or hide keyboard controls guide"
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition-colors ${
                    showControlsOverlay
                      ? "bg-amber-500 text-slate-950 border-amber-400"
                      : "bg-slate-950/90 text-slate-100 border-slate-700 hover:bg-slate-800"
                  }`}
                >
                  <Keyboard className="w-3.5 h-3.5" />
                  {t("controlsToggleBtn")}
                </button>
                <button
                  type="button"
                  tabIndex={-1}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    togglePause();
                  }}
                  title={hudState.phase === "paused" ? "Resume game (P)" : "Pause game (P)"}
                  aria-label={hudState.phase === "paused" ? "Resume game" : "Pause game"}
                  className="p-2 rounded-lg bg-slate-950/90 text-slate-100 border border-slate-700 hover:bg-slate-800 transition-colors"
                >
                  {hudState.phase === "paused" ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
                </button>
                <button
                  type="button"
                  tabIndex={-1}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    restartPlay();
                  }}
                  title="Restart level (R)"
                  aria-label="Restart level"
                  className="p-2 rounded-lg bg-slate-950/90 text-slate-100 border border-slate-700 hover:bg-slate-800 transition-colors"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              </div>
            </div>

          {showClickForKeyboardPrompt && (
            <button
              type="button"
              tabIndex={-1}
              data-testid="click-to-focus-prompt"
              onPointerDown={(e) => e.stopPropagation()}
              onMouseDown={(e) => e.preventDefault()}
              onClick={(e) => {
                e.stopPropagation();
                focusGameCanvas();
              }}
              className="pointer-events-auto absolute top-14 left-1/2 -translate-x-1/2 z-10 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-sky-500 text-slate-950 font-bold text-xs shadow-xl hover:bg-sky-400 transition-colors"
            >
              <Keyboard className="w-4 h-4" />
              {t("clickGameKeyboard")}
            </button>
          )}

          {/* Center Alerts: No Player Warning / Zero Speed Warning */}
          <div className="flex flex-col items-center gap-2 my-auto">
            {!hasControlledPlayer && hudState.phase === "playing" && (
              <div
                data-testid="no-player-warning"
                onPointerDown={(e) => e.stopPropagation()}
                className="pointer-events-auto max-w-md w-full bg-slate-950/95 border border-amber-500/70 text-slate-100 rounded-xl p-4 shadow-2xl text-center space-y-2.5"
              >
                <div className="mx-auto w-9 h-9 rounded-lg bg-amber-500/20 flex items-center justify-center">
                  <AlertTriangle className="w-5 h-5 text-amber-400" />
                </div>
                <div className="font-display font-bold text-sm text-amber-300">{t("noPlayerTitle")}</div>
                <p className="text-xs text-slate-200 leading-relaxed">{t("noPlayerMessage")}</p>
                {onFixNoPlayer && (
                  <button
                    type="button"
                    tabIndex={-1}
                    data-testid="fix-no-player-btn"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onFixNoPlayer();
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-amber-500 text-slate-950 font-bold text-xs hover:bg-amber-400 transition-colors"
                  >
                    <Wrench className="w-3.5 h-3.5" />
                    {scene.objects.some((o) => o.visible !== false && o.kind !== "light")
                      ? t("fixPlayerBtn")
                      : t("addHeroBtn")}
                  </button>
                )}
              </div>
            )}

            {hasControlledPlayer && hudState.debug.hasPlayer && hudState.debug.speed <= 0 && hudState.phase === "playing" && (
              <div
                data-testid="zero-speed-warning"
                onPointerDown={(e) => e.stopPropagation()}
                className="pointer-events-auto bg-slate-950/95 border border-amber-500/70 text-amber-100 px-4 py-2.5 rounded-xl shadow-xl flex items-center gap-3 text-xs"
              >
                <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                <span>{t("speedZeroWarning")}</span>
                {onFixZeroSpeed && hudState.debug.playerId && (
                  <button
                    type="button"
                    tabIndex={-1}
                    data-testid="fix-speed-btn"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      const pid = hudState.debug.playerId!;
                      if (runtimeRef.current) {
                        const a = runtimeRef.current.actors.find((x) => x.id === pid);
                        if (a) a.speed = 240;
                      }
                      onFixZeroSpeed(pid);
                      setHudState((prev) => ({
                        ...prev,
                        debug: { ...prev.debug, speed: 240 },
                      }));
                      focusGameCanvas();
                    }}
                    className="px-2.5 py-1 rounded-md bg-amber-500 text-slate-950 font-bold hover:bg-amber-400 shrink-0"
                  >
                    {t("fixSpeedBtn")}
                  </button>
                )}
              </div>
            )}

            {hudState.scriptError && (
              <div
                onPointerDown={(e) => e.stopPropagation()}
                className="pointer-events-auto mx-auto bg-rose-950/95 border border-rose-500/60 text-rose-100 px-4 py-2 rounded-lg text-xs flex items-center gap-2"
              >
                <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0" />
                <span>Custom script paused: {hudState.scriptError}</span>
              </div>
            )}

            {hudState.dialogue && hudState.phase === "playing" && (
              <div
                onPointerDown={(e) => e.stopPropagation()}
                className="pointer-events-auto mx-auto max-w-xl w-full bg-slate-950/95 border border-amber-500/60 text-slate-100 rounded-xl p-4 shadow-2xl"
              >
                <div className="text-xs font-semibold text-amber-400">{hudState.dialogue.speaker}</div>
                <p className="text-sm mt-1 leading-relaxed">{hudState.dialogue.text}</p>
                <div className="mt-3 flex justify-end">
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      if (runtimeRef.current) {
                        runtimeRef.current.activeDialogue = null;
                        setHudState((p) => ({ ...p, dialogue: null }));
                      }
                      focusGameCanvas();
                    }}
                    className="px-3 py-1.5 rounded-md bg-amber-500 text-slate-950 text-xs font-bold hover:bg-amber-400"
                  >
                    Continue (Space)
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Bottom Strip: Controls Help Overlay + Pro Debug Panel + Touch Controls */}
          <div className="flex flex-col gap-2">
            <div className="flex items-end justify-between gap-2">
              {/* Pro Mode Live Debug Panel */}
              {settings.editorMode === "pro" ? (
                <div
                  data-testid="pro-debug-panel"
                  onPointerDown={(e) => e.stopPropagation()}
                  className="pointer-events-auto bg-slate-950/92 border border-slate-700 text-slate-200 rounded-lg px-3 py-2 text-[11px] font-mono shadow-lg space-y-1 min-w-[230px]"
                >
                  <div className="flex items-center justify-between gap-2 text-amber-400 font-semibold">
                    <span>{t("proDebugTitle")}</span>
                    <span className="uppercase text-[10px] px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300">
                      {hudState.debug.mode}
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    {(
                      [
                        ["L", hudState.debug.left],
                        ["R", hudState.debug.right],
                        ["U", hudState.debug.up],
                        ["D", hudState.debug.down],
                        ["JMP", hudState.debug.jump],
                        ["ACT", hudState.debug.action],
                      ] as const
                    ).map(([label, active]) => (
                      <span
                        key={label}
                        className={`px-1.5 py-0.5 rounded font-bold text-[10px] ${
                          active ? "bg-emerald-500 text-slate-950" : "bg-slate-800 text-slate-500"
                        }`}
                      >
                        {label}
                      </span>
                    ))}
                  </div>
                  <div className="grid grid-cols-2 gap-x-3 text-slate-300 tabular-nums">
                    <span>
                      Pos: {hudState.debug.hasPlayer ? `${hudState.debug.playerX}, ${hudState.debug.playerY}` : "None"}
                    </span>
                    <span>Speed: {hudState.debug.speed}</span>
                    <span>
                      Vel: {hudState.debug.vx}, {hudState.debug.vy}
                    </span>
                    <span>Ground: {hudState.debug.grounded ? "Yes" : "No"}</span>
                  </div>
                </div>
              ) : (
                <div />
              )}

              {/* Controls Help Overlay at start of every Play session */}
              {showControlsOverlay && hudState.phase === "playing" && (
                <div
                  data-testid="controls-help-overlay"
                  onPointerDown={(e) => e.stopPropagation()}
                  className="pointer-events-auto bg-slate-950/92 border border-slate-700 text-slate-100 rounded-xl px-3.5 py-2.5 shadow-xl max-w-xs"
                >
                  <div className="flex items-center justify-between gap-3 mb-1.5">
                    <div className="flex items-center gap-1.5 text-xs font-display font-bold text-amber-400">
                      <Gamepad2 className="w-3.5 h-3.5" />
                      {t("controlsOverlayTitle")} ({project.mode2d === "topdown" ? t("modeTopdown") : project.mode2d === "runner" ? t("modeRunner") : t("modePlatformer")})
                    </div>
                    <button
                      type="button"
                      tabIndex={-1}
                      aria-label="Hide Controls"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={(e) => {
                        e.currentTarget.blur();
                        setShowControlsOverlay(false);
                        focusGameCanvas();
                      }}
                      className="p-0.5 text-slate-400 hover:text-white"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="space-y-1 text-[11px]">
                    {controlsHintLines.map((line) => (
                      <div key={line.keys} className="flex items-center justify-between gap-3">
                        <kbd className="px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700 text-slate-200 font-mono text-[10px]">
                          {line.keys}
                        </kbd>
                        <span className="text-slate-300 text-right">{line.action}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {project.mobileControls && hudState.phase === "playing" && !hudState.dialogue && (
              <div className="flex items-end justify-between px-2 pb-1">
                <div className="pointer-events-auto flex items-center gap-2">
                  <button
                    type="button"
                    onPointerDown={() => { inputRef.current.left = true; }}
                    onPointerUp={() => { inputRef.current.left = false; }}
                    onPointerLeave={() => { inputRef.current.left = false; }}
                    className="w-12 h-12 rounded-xl bg-slate-900/85 border border-slate-600 text-white font-bold text-lg active:bg-amber-500 active:text-slate-950"
                  >
                    &larr;
                  </button>
                  {project.mode2d === "topdown" && (
                    <div className="flex flex-col gap-1.5">
                      <button
                        type="button"
                        onPointerDown={() => { inputRef.current.up = true; }}
                        onPointerUp={() => { inputRef.current.up = false; }}
                        onPointerLeave={() => { inputRef.current.up = false; }}
                        className="w-12 h-10 rounded-xl bg-slate-900/85 border border-slate-600 text-white font-bold"
                      >
                        &uarr;
                      </button>
                      <button
                        type="button"
                        onPointerDown={() => { inputRef.current.down = true; }}
                        onPointerUp={() => { inputRef.current.down = false; }}
                        onPointerLeave={() => { inputRef.current.down = false; }}
                        className="w-12 h-10 rounded-xl bg-slate-900/85 border border-slate-600 text-white font-bold"
                      >
                        &darr;
                      </button>
                    </div>
                  )}
                  <button
                    type="button"
                    onPointerDown={() => { inputRef.current.right = true; }}
                    onPointerUp={() => { inputRef.current.right = false; }}
                    onPointerLeave={() => { inputRef.current.right = false; }}
                    className="w-12 h-12 rounded-xl bg-slate-900/85 border border-slate-600 text-white font-bold text-lg active:bg-amber-500 active:text-slate-950"
                  >
                    &rarr;
                  </button>
                </div>
                <div className="pointer-events-auto flex items-center gap-2">
                  <button
                    type="button"
                    onPointerDown={() => { inputRef.current.actionJustPressed = true; }}
                    className="px-4 h-12 rounded-xl bg-sky-600/90 border border-sky-400 text-white font-bold text-sm"
                  >
                    Action
                  </button>
                  <button
                    type="button"
                    onPointerDown={() => {
                      inputRef.current.jumpJustPressed = true;
                      inputRef.current.jumpHeld = true;
                    }}
                    onPointerUp={() => { inputRef.current.jumpHeld = false; }}
                    className="px-4 h-12 rounded-xl bg-amber-500 border border-amber-300 text-slate-950 font-bold text-sm"
                  >
                    Jump
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Pause / Victory / Game Over Modal */}
      {isPlaying && hudState.phase !== "playing" && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className="absolute inset-0 bg-slate-950/80 flex items-center justify-center p-4 z-20"
        >
          <div className="bg-slate-900 border border-slate-700 rounded-2xl p-6 max-w-sm w-full text-center shadow-2xl">
            <div className="mx-auto w-12 h-12 rounded-xl bg-amber-500/15 flex items-center justify-center mb-3">
              <Trophy className={`w-6 h-6 ${hudState.phase === "victory" ? "text-emerald-400" : "text-amber-400"}`} />
            </div>
            <h3 className="font-display text-2xl font-bold text-white">
              {hudState.phase === "victory" ? "Level Complete!" : hudState.phase === "paused" ? "Game Paused" : "Game Over"}
            </h3>
            <p className="text-sm text-slate-300 mt-1">{hudState.statusMessage || "Ready for another run?"}</p>
            <div className="grid grid-cols-2 gap-3 my-4 text-left bg-slate-950/60 p-3 rounded-xl border border-slate-800">
              <div>
                <div className="text-xs text-slate-400">Score</div>
                <div className="font-display font-bold text-lg text-white tabular-nums">{hudState.score}</div>
              </div>
              <div>
                <div className="text-xs text-slate-400">Best</div>
                <div className="font-display font-bold text-lg text-amber-400 tabular-nums">{hudState.bestScore}</div>
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2">
              {hudState.phase === "paused" && (
                <button
                  type="button"
                  onClick={togglePause}
                  className="px-4 py-2 rounded-lg bg-emerald-500 text-slate-950 font-semibold text-sm hover:bg-emerald-400"
                >
                  Resume
                </button>
              )}
              {hudState.phase === "victory" && hudState.sceneIndex + 1 < project.scenes.length && (
                <button
                  type="button"
                  onClick={startNextLevel}
                  className="px-4 py-2 rounded-lg bg-emerald-500 text-slate-950 font-semibold text-sm hover:bg-emerald-400"
                >
                  Next Level
                </button>
              )}
              <button
                type="button"
                onClick={restartPlay}
                className="px-4 py-2 rounded-lg bg-amber-500 text-slate-950 font-semibold text-sm hover:bg-amber-400"
              >
                Play Again
              </button>
              <button
                type="button"
                onClick={onStopPlay}
                className="px-4 py-2 rounded-lg bg-slate-800 text-slate-200 font-semibold text-sm hover:bg-slate-700"
              >
                Back to Editor
              </button>
            </div>
          </div>
        </div>
      )}
      </div>
    </div>
  );
};
