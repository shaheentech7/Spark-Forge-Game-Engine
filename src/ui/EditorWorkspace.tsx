import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Bot,
  ChevronLeft,
  ChevronRight,
  Compass,
  Copy,
  Download,
  Eraser,
  Eye,
  EyeOff,
  Focus,
  Gamepad2,
  Grid,
  HelpCircle,
  History,
  Home,
  Keyboard,
  Layers,
  Magnet,
  Maximize2,
  Moon,
  Move,
  Paintbrush,
  Palette,
  PanelLeftOpen,
  PanelRightOpen,
  Play,
  Plus,
  Redo2,
  RotateCw,
  Save,
  Search,
  Settings,
  Share2,
  Sliders,
  Smartphone,
  Sparkles,
  Square,
  Sun,
  Timer,
  Trash2,
  Undo2,
  User as UserIcon,
  Volume2,
  Wand2,
} from "lucide-react";
import {
  BehaviorType,
  CameraMode,
  Character3DConfig,
  CharacterCostume,
  CharacterGlassesType,
  CharacterHatType,
  CharacterHeadShape,
  ColorGradePreset,
  ConsoleEntry,
  CustomCharacterRecord,
  EditorExperienceMode,
  EditorSettings,
  GameScene,
  GraphicsQuality,
  MaterialSurfaceKind,
  PostProcessingConfig,
  SceneObject,
  SparkProject,
  TileLayerId,
} from "../types/game";
import { ASSET_PALETTE, BEHAVIOR_PRESETS, uid } from "../templates/presets";
import { CharacterPreset } from "../characters/libraryData";
import { CharacterThumbnail } from "../characters/CharacterThumbnail";
import { CharacterEditorModal, CharacterEditorTarget } from "../characters/CharacterEditorModal";
import { CharacterImportDropzone } from "../characters/CharacterImportDropzone";
import { isPlayerControlled } from "../engine/simulation";
import { applyLightingPresetToScene, computeTimeOfDayAtmosphere, resetSceneLighting } from "../graphics/terrain";
import { SceneViewport2D, ToolMode2D } from "../editor/SceneViewport2D";
import { SceneViewport3D, ToolMode3D } from "../editor/SceneViewport3D";
import { BottomDockTab, BottomLogicDock } from "./BottomLogicDock";
import { LanguageSelector, useI18n } from "../i18n";
import { GuidedFirstGameOverlay } from "../guided/GuidedFirstGameOverlay";
import { HintBubble } from "../hints/HintBubble";
import { HintActionType, evaluateSceneHints } from "../hints/hintEngine";
import { VoiceControls } from "../voice/VoiceControls";
import { ParsedVoiceCommand, VOICE_TARGET_TO_PALETTE } from "../voice/voiceParser";
import { DownloadMenu } from "../download/DownloadMenu";
import { AiAssistMode, aiAssistScene } from "../ai/aiClient";

interface EditorWorkspaceProps {
  project: SparkProject;
  settings: EditorSettings;
  aiAvailable: boolean;
  isPlaying: boolean;
  canUndo: boolean;
  canRedo: boolean;
  tutorialStep: number | null;
  guidedStepIndex: number | null;
  guidedCompletedIds: Set<string>;
  idleSeconds: number;
  saveStatus: string;
  consoleLogs: ConsoleEntry[];
  onClearConsole: () => void;
  onLogConsole: (level: ConsoleEntry["level"], text: string) => void;
  onBackHome: () => void;
  onNew2D: () => void;
  onNew3D: () => void;
  onTogglePlay: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onManualSave: () => void;
  onUpdateProject: (updater: (prev: SparkProject) => SparkProject, recordHistory?: boolean) => void;
  onUpdateSettings: (patch: Partial<EditorSettings>) => void;
  onAddFromPalette: (paletteId: string, x?: number, y?: number, z?: number) => void;
  customCharacters?: CustomCharacterRecord[];
  onAddCharacterToScene?: (character: CharacterPreset | CustomCharacterRecord, x?: number, y?: number, z?: number) => void;
  onSaveCustomCharacter?: (record: CustomCharacterRecord) => Promise<void>;
  onDeleteCustomCharacter?: (characterId: string) => Promise<void>;
  onAiGenerateLevel: (prompt: string) => Promise<void>;
  onAiWriteStory: (theme: string) => Promise<void>;
  onDownloadGame: () => void;
  onDownloadedAsset: (kind: "html" | "json" | "zip", filename: string) => void;
  onImportProject: (project: SparkProject) => void;
  onOpenDesktopHelp: () => void;
  onNotify: (msg: string) => void;
  onOpenExport: () => void;
  onOpenCommunityShare?: () => void;
  onOpenFullAiBuilder?: () => void;
  onOpenProfile: () => void;
  onOpenSoundMaker: () => void;
  onOpenSettings: () => void;
  onOpenHelp: () => void;
  onOpenShortcuts: () => void;
  onOpenAiHelper: () => void;
  onOpenHistory: () => void;
  onRecordSnapshot: (label: string) => void;
  onGuidedStepChange: (nextIndex: number) => void;
  onGuidedSkip: () => void;
  onGuidedComplete: () => void;
  onMarkGuidedAction: (stepId: string) => void;
  onToggleTheme: () => void;
  onAutoLowerQuality?: (next: GraphicsQuality) => void;
  onSetTutorialStep: (step: number | null) => void;
  onCompleteWalkthrough?: () => void;
  profileName?: string;
  isCloudSignedIn?: boolean;
  favoriteAssetIds?: string[];
  recentAssetIds?: string[];
  onToggleFavoriteAsset?: (assetId: string) => void;
}

const COLOR_SWATCHES = [
  "#38bdf8", "#facc15", "#ef4444", "#10b981", "#f59e0b",
  "#a855f7", "#ec4899", "#334155", "#64748b", "#f8fafc",
];

const TUTORIAL_STEPS = [
  {
    title: "1. Drag or Click an Object",
    body: "Look at the Asset Browser at the bottom. Click or drag a Gold Coin, Patrol Slime, or Terrain Hills into the center scene!",
  },
  {
    title: "2. Move, Resize & Rotate",
    body: "Click any object in the scene or Hierarchy, then press W (Move), E (Rotate), or R (Scale) or drag its handles.",
  },
  {
    title: "3. Pick a One-Click Behavior",
    body: "In the Inspector panel on the right, try changing an object's Behavior (like Enemy Chase or Moving Platform).",
  },
  {
    title: "4. Check Your When / Then Rules",
    body: "Switch to the When / Then Logic tab at the bottom to edit rules like 'When player touches Coin -> Add 1 score'.",
  },
  {
    title: "5. Press Play!",
    body: "Click the green Play button in the top toolbar to test your game instantly with Arrow/WASD + Space!",
  },
];

const DEFAULT_POST_FX: PostProcessingConfig = {
  bloom: true,
  bloomStrength: 0.38,
  ao: false,
  ssao: false,
  dof: false,
  colorGrading: true,
  colorGradePreset: "cinematic",
  vignette: true,
  fxaa: true,
  volumetricRays: true,
  outlines: false,
};

export const EditorWorkspace: React.FC<EditorWorkspaceProps> = ({
  project,
  settings,
  aiAvailable,
  isPlaying,
  canUndo,
  canRedo,
  tutorialStep,
  guidedStepIndex,
  guidedCompletedIds,
  idleSeconds,
  saveStatus,
  consoleLogs,
  onClearConsole,
  onLogConsole,
  onBackHome,
  onNew2D,
  onNew3D,
  onTogglePlay,
  onUndo,
  onRedo,
  onManualSave,
  onUpdateProject,
  onUpdateSettings,
  onAddFromPalette,
  customCharacters = [],
  onAddCharacterToScene,
  onSaveCustomCharacter,
  onDeleteCustomCharacter,
  onAiGenerateLevel,
  onAiWriteStory,
  onDownloadGame,
  onDownloadedAsset,
  onImportProject,
  onOpenDesktopHelp,
  onNotify,
  onOpenExport,
  onOpenCommunityShare,
  onOpenFullAiBuilder,
  onOpenProfile,
  onOpenSoundMaker,
  onOpenSettings,
  onOpenHelp,
  onOpenShortcuts,
  onOpenAiHelper,
  onOpenHistory,
  onRecordSnapshot,
  onGuidedStepChange,
  onGuidedSkip,
  onGuidedComplete,
  onMarkGuidedAction,
  onToggleTheme,
  onAutoLowerQuality,
  onSetTutorialStep,
  onCompleteWalkthrough,
  profileName,
  isCloudSignedIn,
  favoriteAssetIds,
  recentAssetIds,
  onToggleFavoriteAsset,
}) => {
  const { t } = useI18n();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [focusTick, setFocusTick] = useState(0);
  const [focusCanvasTick, setFocusCanvasTick] = useState(0);
  const [frameAllTick, setFrameAllTick] = useState(0);
  const [leftTab, setLeftTab] = useState<"hierarchy" | "scenes">("hierarchy");
  const [rightTab, setRightTab] = useState<"object" | "game">("object");
  const [bottomTab, setBottomTab] = useState<BottomDockTab>("assets");
  const [hierarchySearch, setHierarchySearch] = useState("");
  const [tool2D, setTool2D] = useState<ToolMode2D>("move");
  const [tool3D, setTool3D] = useState<ToolMode3D>("translate");
  const [tileColor, setTileColor] = useState("#334155");
  const [tileErase, setTileErase] = useState(false);
  const [tileLayer, setTileLayer] = useState<TileLayerId>("ground");
  const [autoTile, setAutoTile] = useState(true);
  const [levelPrompt, setLevelPrompt] = useState("");
  const [levelLoading, setLevelLoading] = useState(false);
  const [assistLoading, setAssistLoading] = useState<AiAssistMode | null>(null);
  const [jamClock, setJamClock] = useState<string | null>(null);
  const [mobilePanel, setMobilePanel] = useState<"scene" | "hierarchy" | "inspector">("scene");
  const [openMenu, setOpenMenu] = useState<"file" | "edit" | "view" | "game" | "help" | null>(null);
  const [dismissedHints, setDismissedHints] = useState<string[]>([]);
  const [characterEditorTarget, setCharacterEditorTarget] = useState<CharacterEditorTarget | null>(null);
  const [showImportCharacterModal, setShowImportCharacterModal] = useState(false);

  // Resizable & dockable panel state
  const [leftWidth, setLeftWidth] = useState(256);
  const [rightWidth, setRightWidth] = useState(292);
  const [bottomHeight, setBottomHeight] = useState(232);
  const [leftDocked, setLeftDocked] = useState(true);
  const [rightDocked, setRightDocked] = useState(true);
  const [bottomCollapsed, setBottomCollapsed] = useState(false);

  const menuBarRef = useRef<HTMLDivElement | null>(null);

  const scene = useMemo(
    () => project.scenes.find((s) => s.id === project.activeSceneId) ?? project.scenes[0],
    [project.scenes, project.activeSceneId],
  );
  const selectedObject = useMemo(
    () => scene.objects.find((o) => o.id === selectedId) ?? null,
    [scene.objects, selectedId],
  );
  const showAi = aiAvailable && settings.aiEnabled;
  const editorMode: EditorExperienceMode = settings.editorMode ?? "beginner";
  const postFx: PostProcessingConfig = useMemo(
    () => ({ ...DEFAULT_POST_FX, ...(scene.postProcessing ?? {}) }),
    [scene.postProcessing],
  );

  useEffect(() => {
    setDismissedHints([]);
  }, [project.id]);

  // Auto-detect Guided First Game milestones
  useEffect(() => {
    if (guidedStepIndex === null) return;
    if (isPlaying) {
      if (guidedStepIndex === 0) onMarkGuidedAction("play_first");
      if (guidedStepIndex >= 3) onMarkGuidedAction("play_again");
    } else if (guidedCompletedIds.has("play_first")) {
      onMarkGuidedAction("move_collect");
    }
  }, [isPlaying, guidedStepIndex, guidedCompletedIds, onMarkGuidedAction]);

  useEffect(() => {
    if (guidedStepIndex === null) return;
    const enemyCount = scene.objects.filter((o) => o.kind === "enemy").length;
    if (enemyCount >= 2) {
      onMarkGuidedAction("add_enemy");
    }
  }, [scene.objects, guidedStepIndex, onMarkGuidedAction]);

  const activeHint =
    settings.hintsEnabled && guidedStepIndex === null && tutorialStep === null
      ? evaluateSceneHints({
          project,
          selectedObjectId: selectedId,
          isPlaying,
          idleSeconds,
          dismissedIds: dismissedHints,
        })
      : null;

  const resetLayout = () => {
    setLeftWidth(256);
    setRightWidth(292);
    setBottomHeight(232);
    setLeftDocked(true);
    setRightDocked(true);
    setBottomCollapsed(false);
    setOpenMenu(null);
  };

  // Close top menu dropdown when clicking outside
  useEffect(() => {
    if (!openMenu) return;
    const onDown = (e: MouseEvent) => {
      if (menuBarRef.current && !menuBarRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    window.addEventListener("mousedown", onDown);
    return () => window.removeEventListener("mousedown", onDown);
  }, [openMenu]);

  // Game Jam Countdown
  useEffect(() => {
    if (!settings.gameJamMode || !settings.gameJamEndsAt) {
      setJamClock(null);
      return;
    }
    const updateClock = () => {
      const rem = Math.max(0, Math.floor((settings.gameJamEndsAt! - Date.now()) / 1000));
      const m = Math.floor(rem / 60);
      const s = rem % 60;
      setJamClock(`${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`);
    };
    updateClock();
    const id = window.setInterval(updateClock, 1000);
    return () => window.clearInterval(id);
  }, [settings.gameJamMode, settings.gameJamEndsAt]);

  // Drag-resize helper for pro-engine dividers
  const startResize = (axis: "left" | "right" | "bottom", startEvent: React.PointerEvent) => {
    startEvent.preventDefault();
    const startX = startEvent.clientX;
    const startY = startEvent.clientY;
    const initLeft = leftWidth;
    const initRight = rightWidth;
    const initBottom = bottomHeight;

    const onMove = (e: PointerEvent) => {
      if (axis === "left") {
        setLeftWidth(Math.max(200, Math.min(380, initLeft + (e.clientX - startX))));
      } else if (axis === "right") {
        setRightWidth(Math.max(240, Math.min(420, initRight - (e.clientX - startX))));
      } else if (axis === "bottom") {
        setBottomHeight(Math.max(120, Math.min(360, initBottom - (e.clientY - startY))));
      }
    };
    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  const updateActiveScene = useCallback(
    (updater: (sc: GameScene) => GameScene, recordHistory = true) => {
      onUpdateProject(
        (prev) => ({
          ...prev,
          scenes: prev.scenes.map((sc) => (sc.id === scene.id ? updater(sc) : sc)),
        }),
        recordHistory,
      );
    },
    [onUpdateProject, scene.id],
  );

  const handleUpdateObject = useCallback(
    (id: string, patch: Partial<SceneObject>, recordHistory = true) => {
      const existing = scene.objects.find((o) => o.id === id);
      if (guidedStepIndex !== null && existing?.kind === "coin" && patch.color && patch.color !== "#facc15") {
        onMarkGuidedAction("edit_coin_color");
      }
      updateActiveScene(
        (sc) => ({
          ...sc,
          objects: sc.objects.map((o) => (o.id === id ? { ...o, ...patch } : o)),
        }),
        recordHistory,
      );
    },
    [scene.objects, guidedStepIndex, onMarkGuidedAction, updateActiveScene],
  );

  const deleteObject = (id: string) => {
    const target = scene.objects.find((o) => o.id === id);
    if (target) {
      onRecordSnapshot(`Before deleting "${target.name}"`);
    }
    updateActiveScene((sc) => ({
      ...sc,
      objects: sc.objects.filter((o) => o.id !== id),
    }));
    if (selectedId === id) setSelectedId(null);
    if (target) onLogConsole("info", `Deleted "${target.name}" from ${scene.name}.`);
  };

  const triggerPlayToggle = () => {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    onTogglePlay();
    setFocusCanvasTick((v) => v + 1);
  };

  const handleSetPlayerControlled = (targetId: string, enabled: boolean) => {
    const defaultSpeed = project.dimension === "2d" ? 240 : 7.5;
    const defaultJump = project.dimension === "2d" ? 500 : 9.5;
    updateActiveScene((sc) => ({
      ...sc,
      objects: sc.objects.map((o) => {
        if (o.id === targetId) {
          if (enabled) {
            return {
              ...o,
              controlledByPlayer: true,
              speed: o.speed > 0 ? o.speed : defaultSpeed,
              jumpForce: o.jumpForce > 0 ? o.jumpForce : defaultJump,
            };
          }
          return {
            ...o,
            controlledByPlayer: false,
            behavior: o.behavior === "player" ? "none" : o.behavior,
          };
        }
        if (enabled && isPlayerControlled(o)) {
          return {
            ...o,
            controlledByPlayer: false,
            behavior: o.behavior === "player" ? "none" : o.behavior,
          };
        }
        return o;
      }),
    }));
    if (enabled) {
      setFocusCanvasTick((v) => v + 1);
    }
  };

  const handleFixNoPlayer = () => {
    const visibleObjs = scene.objects.filter((o) => o.visible !== false && o.kind !== "light");
    const candidate =
      (selectedObject && selectedObject.visible !== false && selectedObject.kind !== "light"
        ? selectedObject
        : undefined) ??
      visibleObjs.find((o) => o.shape === "sprite_hero" || o.kind === "player") ??
      visibleObjs.find((o) => o.kind === "enemy" || o.kind === "prop");

    if (candidate) {
      handleSetPlayerControlled(candidate.id, true);
      setSelectedId(candidate.id);
      onLogConsole("info", `Turned on 'Controlled by player' for "${candidate.name}".`);
    } else {
      onAddFromPalette("hero", Math.round(project.resolution.width * 0.2), Math.round(project.resolution.height * 0.72), 0);
      onLogConsole("info", "Added a Hero Player to the scene.");
    }
    setFocusCanvasTick((v) => v + 1);
  };

  const handleFixZeroSpeed = (targetId: string) => {
    const fallbackSpeed = project.dimension === "2d" ? 240 : 7.5;
    handleUpdateObject(targetId, { speed: fallbackSpeed });
    setFocusCanvasTick((v) => v + 1);
    onLogConsole("info", `Updated player speed to ${fallbackSpeed}.`);
  };

  const handleHintAction = (actionType: HintActionType) => {
    switch (actionType) {
      case "add_player":
        onAddFromPalette("hero");
        break;
      case "add_goal":
        onAddFromPalette("goal");
        break;
      case "add_light":
        onAddFromPalette("point_light");
        break;
      case "open_inspector":
        setRightDocked(true);
        setRightTab("object");
        setMobilePanel("inspector");
        break;
      case "open_rules":
        setBottomCollapsed(false);
        setBottomTab("rules");
        break;
      case "press_play":
        if (!isPlaying) triggerPlayToggle();
        break;
    }
  };

  const handleVoiceCommand = (cmd: ParsedVoiceCommand) => {
    const findByTargetKind = (target?: string): SceneObject | null => {
      if (!target) return null;
      return (
        scene.objects.find(
          (o) =>
            o.kind === target ||
            (target === "rock" && o.shape === "rock") ||
            (target === "tree" && o.shape === "tree"),
        ) ?? null
      );
    };

    switch (cmd.type) {
      case "add": {
        const pal = VOICE_TARGET_TO_PALETTE[cmd.target];
        onAddFromPalette(project.dimension === "3d" ? pal.palette3d : pal.palette2d);
        break;
      }
      case "delete": {
        const target = selectedObject ?? findByTargetKind(cmd.target);
        if (target) deleteObject(target.id);
        break;
      }
      case "duplicate": {
        const target = selectedObject ?? findByTargetKind(cmd.target);
        if (target) duplicateObject(target);
        break;
      }
      case "scale": {
        const target = selectedObject ?? scene.objects[0];
        if (target) {
          const minVal = project.dimension === "3d" ? 0.3 : 12;
          handleUpdateObject(target.id, {
            width: Math.max(minVal, Number((target.width * cmd.factor).toFixed(2))),
            height: Math.max(minVal, Number((target.height * cmd.factor).toFixed(2))),
            depth:
              project.dimension === "3d"
                ? Math.max(minVal, Number((target.depth * cmd.factor).toFixed(2)))
                : target.depth,
          });
        }
        break;
      }
      case "color": {
        const target = selectedObject ?? scene.objects[0];
        if (target) handleUpdateObject(target.id, { color: cmd.colorHex });
        break;
      }
      case "move": {
        const target = selectedObject ?? scene.objects.find((o) => o.behavior === "player") ?? scene.objects[0];
        if (target) {
          const step = project.dimension === "3d" ? 1.5 : 28;
          if (cmd.direction === "left") handleUpdateObject(target.id, { x: target.x - step });
          if (cmd.direction === "right") handleUpdateObject(target.id, { x: target.x + step });
          if (cmd.direction === "up") {
            if (project.dimension === "3d") handleUpdateObject(target.id, { z: target.z - step });
            else handleUpdateObject(target.id, { y: target.y - step });
          }
          if (cmd.direction === "down") {
            if (project.dimension === "3d") handleUpdateObject(target.id, { z: target.z + step });
            else handleUpdateObject(target.id, { y: target.y + step });
          }
        }
        break;
      }
      case "play":
        if (!isPlaying) triggerPlayToggle();
        break;
      case "stop":
        if (isPlaying) triggerPlayToggle();
        break;
      case "undo":
        onUndo();
        break;
      case "save":
        onManualSave();
        onMarkGuidedAction("save_game");
        break;
    }
    onLogConsole("info", `Voice command applied: ${cmd.label}`);
  };

  const duplicateObject = (obj: SceneObject) => {
    const copy: SceneObject = {
      ...obj,
      id: `obj_${Math.random().toString(36).slice(2, 9)}`,
      name: `${obj.name} Copy`,
      x: obj.x + (project.dimension === "2d" ? 30 : 2),
    };
    updateActiveScene((sc) => ({ ...sc, objects: [...sc.objects, copy] }));
    setSelectedId(copy.id);
    onLogConsole("info", `Duplicated "${obj.name}".`);
  };

  // Comprehensive Editor Keyboard Shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isPlaying) return;
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

      const key = e.key.toLowerCase();
      if (e.key === "?") {
        e.preventDefault();
        onOpenShortcuts();
        return;
      }
      if ((e.metaKey || e.ctrlKey) && key === "s") {
        e.preventDefault();
        onManualSave();
        return;
      }
      if ((e.metaKey || e.ctrlKey) && key === "z") {
        e.preventDefault();
        if (e.shiftKey) onRedo();
        else onUndo();
        return;
      }
      if ((e.metaKey || e.ctrlKey) && key === "y") {
        e.preventDefault();
        onRedo();
        return;
      }
      if ((e.metaKey || e.ctrlKey) && key === "d" && selectedObject) {
        e.preventDefault();
        duplicateObject(selectedObject);
        return;
      }
      if ((e.key === "Delete" || e.key === "Backspace") && selectedId) {
        e.preventDefault();
        deleteObject(selectedId);
        return;
      }
      if (!e.metaKey && !e.ctrlKey && !e.altKey) {
        if (key === "w") {
          setTool2D("move");
          setTool3D("translate");
        } else if (key === "e") {
          setTool2D("rotate");
          setTool3D("rotate");
        } else if (key === "r") {
          setTool2D("scale");
          setTool3D("scale");
        } else if (key === "b" && project.dimension === "2d") {
          setTool2D("tile");
        } else if (key === "f") {
          if (selectedId) setFocusTick((t) => t + 1);
          else if (project.dimension === "3d") setFrameAllTick((t) => t + 1);
        } else if (e.key === "Escape") {
          setOpenMenu(null);
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isPlaying, selectedId, selectedObject, project.dimension, onUndo, onRedo, onManualSave, onOpenShortcuts]);

  const handleToggleTile = (
    col: number,
    row: number,
    erase: boolean,
    color: string,
    layer: TileLayerId = tileLayer,
    recordHistory = false,
  ) => {
    if (col < 0 || row < 0 || col >= 20 || row >= 13) return;
    updateActiveScene((sc) => {
      const filtered = sc.tiles.filter((t) => !(t.col === col && t.row === row && (t.layer ?? "ground") === layer));
      if (erase) return { ...sc, tiles: filtered };
      return {
        ...sc,
        tiles: [...filtered, { col, row, color, solid: layer === "ground", layer }],
      };
    }, recordHistory);
  };

  const addBlankScene = () => {
    const newId = `scene_${Math.random().toString(36).slice(2, 8)}`;
    onUpdateProject((prev) => ({
      ...prev,
      activeSceneId: newId,
      scenes: [
        ...prev.scenes,
        {
          ...scene,
          id: newId,
          name: `Level ${prev.scenes.length + 1}`,
          objects: scene.objects
            .filter((o) => o.behavior === "player" || o.behavior === "goal")
            .map((o) => ({
              ...o,
              id: `obj_${Math.random().toString(36).slice(2, 8)}`,
            })),
          tiles: [],
          dialogues: [],
        },
      ],
    }));
    onLogConsole("info", `Created Level ${project.scenes.length + 1}.`);
  };

  const handleAiLevelSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!levelPrompt.trim() || levelLoading) return;
    setLevelLoading(true);
    try {
      await onAiGenerateLevel(levelPrompt.trim());
      setLevelPrompt("");
    } finally {
      setLevelLoading(false);
    }
  };

  const handleQuickAiAssist = async (mode: AiAssistMode) => {
    if (assistLoading) return;
    setAssistLoading(mode);
    try {
      const latestErr =
        consoleLogs.find((c) => c.level === "error")?.text ??
        consoleLogs.find((c) => c.level === "warn")?.text ??
        "";
      const summary = `${project.dimension.toUpperCase()} scene "${scene.name}" (${project.mode2d}) with ${scene.objects.length} objects and ${scene.rules.length} rules.`;
      const res = await aiAssistScene({
        mode,
        dimension: project.dimension,
        sceneSummary: summary,
        errorText: latestErr,
      });
      if (res.suggestedObjects.length > 0) {
        updateActiveScene(
          (sc) => ({ ...sc, objects: [...sc.objects, ...res.suggestedObjects] }),
          true,
        );
      }
      onLogConsole("info", `AI Assistant: ${res.advice}`);
      onNotify(
        res.suggestedObjects.length > 0
          ? `AI added ${res.suggestedObjects.length} object(s)! See Console for notes.`
          : "AI Assistant notes added to Console!",
      );
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "AI Assistant failed.";
      onLogConsole("warn", msg);
      onNotify(msg);
    } finally {
      setAssistLoading(null);
    }
  };

  const paletteItems = useMemo(
    () => ASSET_PALETTE.filter((item) => item.dimension === "both" || item.dimension === project.dimension),
    [project.dimension],
  );

  const visibleHierarchyObjects = useMemo(() => {
    if (!hierarchySearch.trim()) return scene.objects;
    const q = hierarchySearch.trim().toLowerCase();
    return scene.objects.filter(
      (o) => o.name.toLowerCase().includes(q) || o.kind.toLowerCase().includes(q),
    );
  }, [scene.objects, hierarchySearch]);

  const activeMaterial = selectedObject?.material ?? {
    metalness: 0.15,
    roughness: 0.48,
    emissive: "#000000",
    emissiveIntensity: 0,
    clearcoat: 0,
  };

  const menuBtnClass = (m: typeof openMenu) =>
    `px-2.5 py-1 rounded text-xs font-medium transition-colors ${
      openMenu === m
        ? "bg-amber-500/20 text-amber-600 dark:text-amber-400"
        : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
    }`;

  const menuItemClass =
    "w-full flex items-center justify-between gap-4 px-3 py-1.5 text-left text-xs hover:bg-amber-500/15 hover:text-amber-600 dark:hover:text-amber-400 rounded-md";

  return (
    <div className="h-screen flex flex-col bg-slate-100 dark:bg-[#0B0E14] text-slate-900 dark:text-slate-100 overflow-hidden select-none">
      {/* 1. Pro-Engine Top Menu Bar */}
      <div
        ref={menuBarRef}
        className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0E131D] px-3 py-1 flex items-center justify-between gap-3 shrink-0 z-30"
      >
        <div className="flex items-center gap-1 min-w-0">
          <button
            type="button"
            onClick={onBackHome}
            title="Return to SparkForge Home"
            aria-label="Back to Home"
            className="inline-flex items-center gap-1.5 px-2 py-1 rounded text-xs font-display font-bold text-amber-600 dark:text-amber-400 hover:bg-slate-200/70 dark:hover:bg-slate-800 shrink-0"
          >
            <Home className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">SparkForge</span>
          </button>

          {/* Menu Dropdown Triggers */}
          <div className="relative hidden sm:flex items-center gap-0.5 ml-1">
            {(["file", "edit", "view", "game", "help"] as const).map((m) => (
              <div key={m} className="relative">
                <button
                  type="button"
                  onClick={() => setOpenMenu((cur) => (cur === m ? null : m))}
                  className={menuBtnClass(m)}
                >
                  {m[0].toUpperCase() + m.slice(1)}
                </button>
                {openMenu === m && (
                  <div className="absolute left-0 top-full mt-1 w-56 rounded-xl bg-white dark:bg-[#141A26] border border-slate-200 dark:border-slate-700 shadow-2xl p-1.5 z-50">
                    {m === "file" && (
                      <>
                        <button type="button" className={menuItemClass} onClick={() => { setOpenMenu(null); onNew2D(); }}>
                          <span>New 2D Game</span>
                        </button>
                        <button type="button" className={menuItemClass} onClick={() => { setOpenMenu(null); onNew3D(); }}>
                          <span>New 3D World</span>
                        </button>
                        <div className="my-1 border-t border-slate-200 dark:border-slate-800" />
                        <button type="button" className={menuItemClass} onClick={() => { setOpenMenu(null); onManualSave(); }}>
                          <span>Save Project</span>
                          <kbd className="text-[10px] text-slate-400">Ctrl+S</kbd>
                        </button>
                        {onOpenFullAiBuilder && (
                          <button type="button" className={menuItemClass} onClick={() => { setOpenMenu(null); onOpenFullAiBuilder(); }}>
                            <span>Make FULL Game with AI...</span>
                          </button>
                        )}
                        {onOpenCommunityShare && (
                          <button type="button" className={menuItemClass} onClick={() => { setOpenMenu(null); onOpenCommunityShare(); }}>
                            <span>Publish to Community...</span>
                          </button>
                        )}
                        <button type="button" className={menuItemClass} onClick={() => { setOpenMenu(null); onOpenExport(); }}>
                          <span>Export HTML / Share...</span>
                        </button>
                        <div className="my-1 border-t border-slate-200 dark:border-slate-800" />
                        <button type="button" className={menuItemClass} onClick={() => { setOpenMenu(null); onBackHome(); }}>
                          <span>Back to Home Screen</span>
                        </button>
                      </>
                    )}
                    {m === "edit" && (
                      <>
                        <button type="button" disabled={!canUndo} className={`${menuItemClass} disabled:opacity-40`} onClick={() => { setOpenMenu(null); onUndo(); }}>
                          <span>Undo</span>
                          <kbd className="text-[10px] text-slate-400">Ctrl+Z</kbd>
                        </button>
                        <button type="button" disabled={!canRedo} className={`${menuItemClass} disabled:opacity-40`} onClick={() => { setOpenMenu(null); onRedo(); }}>
                          <span>{t("redo")}</span>
                          <kbd className="text-[10px] text-slate-400">Ctrl+Y</kbd>
                        </button>
                        <button type="button" className={menuItemClass} onClick={() => { setOpenMenu(null); onOpenHistory(); }}>
                          <span>{t("historyTitle")}</span>
                        </button>
                        <div className="my-1 border-t border-slate-200 dark:border-slate-800" />
                        <button type="button" disabled={!selectedObject} className={`${menuItemClass} disabled:opacity-40`} onClick={() => { setOpenMenu(null); if (selectedObject) duplicateObject(selectedObject); }}>
                          <span>Duplicate Selected</span>
                          <kbd className="text-[10px] text-slate-400">Ctrl+D</kbd>
                        </button>
                        <button type="button" disabled={!selectedId} className={`${menuItemClass} disabled:opacity-40`} onClick={() => { setOpenMenu(null); setFocusTick((t) => t + 1); }}>
                          <span>Focus Selected</span>
                          <kbd className="text-[10px] text-slate-400">F</kbd>
                        </button>
                        <button type="button" disabled={!selectedId} className={`${menuItemClass} text-rose-500 disabled:opacity-40`} onClick={() => { setOpenMenu(null); if (selectedId) deleteObject(selectedId); }}>
                          <span>Delete Selected</span>
                          <kbd className="text-[10px] text-slate-400">Del</kbd>
                        </button>
                      </>
                    )}
                    {m === "view" && (
                      <>
                        <button
                          type="button"
                          className={menuItemClass}
                          onClick={() => {
                            setOpenMenu(null);
                            onUpdateSettings({ editorMode: editorMode === "beginner" ? "pro" : "beginner" });
                          }}
                        >
                          <span>Switch to {editorMode === "beginner" ? t("proMode") : t("beginnerMode")}</span>
                        </button>
                        <button type="button" className={menuItemClass} onClick={() => { setOpenMenu(null); setLeftDocked((v) => !v); }}>
                          <span>{leftDocked ? "Hide Hierarchy Panel" : "Show Hierarchy Panel"}</span>
                        </button>
                        <button type="button" className={menuItemClass} onClick={() => { setOpenMenu(null); setRightDocked((v) => !v); }}>
                          <span>{rightDocked ? "Hide Inspector Panel" : "Show Inspector Panel"}</span>
                        </button>
                        <button type="button" className={menuItemClass} onClick={() => { setOpenMenu(null); setBottomCollapsed((v) => !v); }}>
                          <span>{bottomCollapsed ? "Expand Bottom Dock" : "Collapse Bottom Dock"}</span>
                        </button>
                        <button type="button" className={menuItemClass} onClick={resetLayout}>
                          <span>Reset Panel Layout</span>
                        </button>
                        <div className="my-1 border-t border-slate-200 dark:border-slate-800" />
                        <button type="button" className={menuItemClass} onClick={() => { setOpenMenu(null); onToggleTheme(); }}>
                          <span>Toggle {settings.theme === "dark" ? "Light" : "Dark"} Theme</span>
                        </button>
                      </>
                    )}
                    {m === "game" && (
                      <>
                        <button type="button" className={menuItemClass} onClick={() => { setOpenMenu(null); triggerPlayToggle(); }}>
                          <span>{isPlaying ? "Stop Game" : "Play Game"}</span>
                        </button>
                        <button type="button" className={menuItemClass} onClick={() => { setOpenMenu(null); onOpenSoundMaker(); }}>
                          <span>Open Sound Maker</span>
                        </button>
                        <button type="button" className={menuItemClass} onClick={() => { setOpenMenu(null); onOpenSettings(); }}>
                          <span>Engine & Accessibility Settings</span>
                        </button>
                      </>
                    )}
                    {m === "help" && (
                      <>
                        <button type="button" className={menuItemClass} onClick={() => { setOpenMenu(null); onOpenShortcuts(); }}>
                          <span>Keyboard Shortcuts</span>
                          <kbd className="text-[10px] text-slate-400">?</kbd>
                        </button>
                        <button type="button" className={menuItemClass} onClick={() => { setOpenMenu(null); onSetTutorialStep(tutorialStep === null ? 0 : null); }}>
                          <span>5-Minute Walkthrough</span>
                        </button>
                        <button type="button" className={menuItemClass} onClick={() => { setOpenMenu(null); onOpenHelp(); }}>
                          <span>How SparkForge Works</span>
                        </button>
                        <button type="button" className={menuItemClass} onClick={() => { setOpenMenu(null); onOpenDesktopHelp(); }}>
                          <span>{t("desktopHelpOption")}</span>
                        </button>
                      </>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Center Project Title + Save Status */}
        <div className="hidden md:flex items-center gap-2 min-w-0">
          <input
            type="text"
            value={project.title}
            onChange={(e) => onUpdateProject((p) => ({ ...p, title: e.target.value }), false)}
            aria-label="Game Title"
            title="Click to rename your game"
            className="font-display font-bold text-xs md:text-sm bg-transparent border border-transparent hover:border-slate-300 dark:hover:border-slate-700 focus:border-amber-500 rounded px-2 py-0.5 min-w-[110px] max-w-[200px] truncate text-center focus:outline-none"
          />
          <span className="text-[11px] text-slate-500 dark:text-slate-400 whitespace-nowrap">
            {project.dimension.toUpperCase()} · {saveStatus}
          </span>
        </div>

        {/* Language Selector + Beginner Mode / Pro Mode Toggle */}
        <div className="flex items-center gap-2 shrink-0">
          <LanguageSelector compact />
          <div
            role="group"
            aria-label="Editor Mode"
            className="inline-flex items-center p-0.5 rounded-lg bg-slate-200/80 dark:bg-slate-800 border border-slate-300/60 dark:border-slate-700"
          >
            <button
              type="button"
              data-testid="mode-beginner-btn"
              onClick={() => onUpdateSettings({ editorMode: "beginner" })}
              title="Beginner Mode: Clean layout with simple, friendly controls"
              className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors ${
                editorMode === "beginner"
                  ? "bg-white dark:bg-slate-950 text-amber-600 dark:text-amber-400 shadow-sm"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              {t("beginnerMode")}
            </button>
            <button
              type="button"
              data-testid="mode-pro-btn"
              onClick={() => onUpdateSettings({ editorMode: "pro" })}
              title="Pro Mode: Unlocks PBR materials, post-processing, lighting controls, tile layers, and JS hooks"
              className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors ${
                editorMode === "pro"
                  ? "bg-white dark:bg-slate-950 text-amber-600 dark:text-amber-400 shadow-sm"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              {t("proMode")}
            </button>
          </div>
        </div>
      </div>

      {/* 2. Engine Action Toolbar */}
      <header className="border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111621] px-3 py-1.5 flex items-center justify-between gap-2 shrink-0 overflow-x-auto">
        {/* Left Tools: Undo/Redo + Transform Tools + Snap/Focus */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onUndo}
            disabled={!canUndo || isPlaying}
            title="Undo (Ctrl+Z)"
            aria-label="Undo"
            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onRedo}
            disabled={!canRedo || isPlaying}
            title="Redo (Ctrl+Y)"
            aria-label="Redo"
            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40"
          >
            <Redo2 className="w-4 h-4" />
          </button>

          <div className="h-5 w-px bg-slate-200 dark:bg-slate-800 mx-0.5" />

          <div className="flex items-center gap-0.5 bg-slate-100 dark:bg-[#161C29] p-0.5 rounded-lg border border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => { setTool2D("move"); setTool3D("translate"); }}
              title="Move Tool (W)"
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-semibold ${
                (project.dimension === "2d" ? tool2D === "move" : tool3D === "translate")
                  ? "bg-amber-500 text-slate-950"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              <Move className="w-3.5 h-3.5" />
              <span className="hidden xl:inline">Move</span>
            </button>
            <button
              type="button"
              onClick={() => { setTool2D("rotate"); setTool3D("rotate"); }}
              title="Rotate Tool (E)"
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-semibold ${
                (project.dimension === "2d" ? tool2D === "rotate" : tool3D === "rotate")
                  ? "bg-amber-500 text-slate-950"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              <RotateCw className="w-3.5 h-3.5" />
              <span className="hidden xl:inline">Rotate</span>
            </button>
            <button
              type="button"
              onClick={() => { setTool2D("scale"); setTool3D("scale"); }}
              title="Scale Tool (R)"
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-semibold ${
                (project.dimension === "2d" ? tool2D === "scale" : tool3D === "scale")
                  ? "bg-amber-500 text-slate-950"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              <Maximize2 className="w-3.5 h-3.5" />
              <span className="hidden xl:inline">Scale</span>
            </button>
            {project.dimension === "2d" && (
              <button
                type="button"
                onClick={() => setTool2D("tile")}
                title="Tilemap Painter (B)"
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-semibold ${
                  tool2D === "tile"
                    ? "bg-amber-500 text-slate-950"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                <Paintbrush className="w-3.5 h-3.5" />
                <span className="hidden xl:inline">Tiles</span>
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => onUpdateSettings({ snapToGrid: !settings.snapToGrid })}
            title={settings.snapToGrid ? "Snap to Grid: On" : "Snap to Grid: Off"}
            aria-label="Toggle Grid Snap"
            className={`p-1.5 rounded-lg border text-xs ${
              settings.snapToGrid
                ? "bg-amber-500/15 border-amber-500/60 text-amber-500"
                : "border-slate-200 dark:border-slate-700 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            }`}
          >
            <Magnet className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => setFocusTick((t) => t + 1)}
            disabled={!selectedId || isPlaying}
            title="Focus Camera on Selected Object (F)"
            aria-label="Focus Selected"
            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40"
          >
            <Focus className="w-4 h-4" />
          </button>

          {project.dimension === "3d" && (
            <button
              type="button"
              onClick={() => setFrameAllTick((t) => t + 1)}
              disabled={isPlaying}
              title="Frame All 3D Objects in Scene (F)"
              aria-label="Frame All"
              className="hidden sm:inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40"
            >
              Frame All
            </button>
          )}
        </div>

        {/* Center Primary Transport: Play / Stop + Save + Export */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            data-testid="play-stop-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              triggerPlayToggle();
            }}
            title={isPlaying ? "Stop testing and return to Scene Editor" : "Play your game immediately"}
            className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-lg font-display font-bold text-sm transition-colors whitespace-nowrap shrink-0 shadow-sm ${
              isPlaying
                ? "bg-rose-500 text-white hover:bg-rose-400"
                : "bg-emerald-500 text-slate-950 hover:bg-emerald-400"
            }`}
          >
            {isPlaying ? <Square className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current" />}
            {isPlaying ? t("stop") : t("play")}
          </button>

          <button
            type="button"
            data-testid="save-project-btn"
            onClick={() => {
              onManualSave();
              onMarkGuidedAction("save_game");
            }}
            title="Save project (Ctrl+S)"
            aria-label={t("save")}
            className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            <Save className="w-3.5 h-3.5" />
            {t("save")}
          </button>
          <button
            type="button"
            data-testid="history-btn"
            onClick={onOpenHistory}
            title={t("historyTitle")}
            aria-label={t("historyBtn")}
            className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            <History className="w-3.5 h-3.5 text-sky-500" />
            <span className="hidden xl:inline">{t("historyBtn")}</span>
          </button>
          <DownloadMenu
            project={project}
            authorName={profileName || "SparkForge Creator"}
            onImportProject={onImportProject}
            onDownloaded={onDownloadedAsset}
            onNotify={onNotify}
            buttonVariant="toolbar"
            testId="editor-download-menu-btn"
          />
          <button
            type="button"
            data-testid="export-btn"
            onClick={onOpenExport}
            title="Export playable HTML file or shareable link"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-amber-500 text-slate-950 text-xs font-semibold hover:bg-amber-400 whitespace-nowrap"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{t("exportLabel")}</span>
          </button>
          {onOpenCommunityShare && (
            <button
              type="button"
              data-testid="publish-community-btn"
              onClick={onOpenCommunityShare}
              title="Publish playable game to the SparkForge Community"
              className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-gradient-to-r from-[#22d3ee] to-[#a855f7] text-slate-950 text-xs font-bold hover:brightness-110 whitespace-nowrap"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Publish</span>
            </button>
          )}
        </div>

        {/* Right Utility Actions */}
        <div className="flex items-center gap-1.5 shrink-0">
          <VoiceControls disabled={isPlaying} onExecuteCommand={handleVoiceCommand} />

          {jamClock && (
            <div
              title="Game Jam Countdown Timer"
              className="hidden md:flex items-center gap-1 px-2 py-1 rounded-lg bg-amber-500/15 text-amber-500 text-xs font-mono font-semibold tabular-nums"
            >
              <Timer className="w-3.5 h-3.5" />
              {jamClock}
            </div>
          )}

          {editorMode === "pro" && (
            <select
              value={settings.qualityPreset}
              onChange={(e) => onUpdateSettings({ qualityPreset: e.target.value as GraphicsQuality })}
              title="Graphics Quality Preset (Low runs faster on older laptops)"
              aria-label="Graphics Quality"
              className="hidden md:block px-2 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-medium"
            >
              <option value="low">Quality: Low</option>
              <option value="medium">Quality: Medium</option>
              <option value="high">Quality: High</option>
              <option value="ultra">Quality: Ultra</option>
            </select>
          )}

          <button
            type="button"
            onClick={onOpenSoundMaker}
            title="Sound Maker (Web Audio Synth)"
            aria-label="Sound Maker"
            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <Volume2 className="w-4 h-4" />
          </button>

          {showAi && (
            <button
              type="button"
              onClick={onOpenAiHelper}
              title="Ask AI Helper a question"
              className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-500/15 border border-amber-500/50 text-amber-500 text-xs font-semibold"
            >
              <Bot className="w-3.5 h-3.5" />
              AI Helper
            </button>
          )}

          <button
            type="button"
            onClick={() => onSetTutorialStep(tutorialStep === null ? 0 : null)}
            title="5-Minute Interactive Walkthrough"
            aria-label="5-Minute Tutorial"
            className={`hidden md:inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-xs font-semibold border ${
              tutorialStep !== null
                ? "bg-sky-500 text-slate-950 border-sky-500"
                : "border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
            }`}
          >
            <Compass className="w-3.5 h-3.5" />
            Tutorial
          </button>

          <button
            type="button"
            onClick={onOpenShortcuts}
            title="Keyboard Shortcuts Cheat Sheet (?)"
            aria-label="Keyboard Shortcuts"
            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <Keyboard className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onOpenHelp}
            title="Help Guide"
            aria-label="Help"
            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <HelpCircle className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            title="Engine & Accessibility Settings"
            aria-label="Settings"
            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <Settings className="w-4 h-4" />
          </button>

          <button
            type="button"
            data-testid="editor-profile-btn"
            onClick={onOpenProfile}
            title={isCloudSignedIn ? `Profile (${profileName || "Signed In"})` : "Creator Profile & Tutorial Progress"}
            aria-label="Profile"
            className={`p-1.5 rounded-lg border ${
              isCloudSignedIn
                ? "border-emerald-500/50 text-emerald-500 hover:bg-emerald-500/10"
                : "border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
            }`}
          >
            <UserIcon className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            title="Toggle Light / Dark Theme"
            aria-label="Toggle theme"
            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            {settings.theme === "dark" ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Narrow Screen Panel Switcher */}
      <div className="lg:hidden flex border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111621] px-3 py-1.5 gap-2">
        {(
          [
            ["scene", "Scene"],
            ["hierarchy", "Hierarchy"],
            ["inspector", "Inspector"],
          ] as const
        ).map(([tabId, label]) => (
          <button
            key={tabId}
            type="button"
            onClick={() => setMobilePanel(tabId)}
            className={`flex-1 py-1 rounded-lg text-xs font-semibold ${
              mobilePanel === tabId ? "bg-amber-500 text-slate-950" : "text-slate-500"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* 3. Main Pro-Engine Resizable 3-Column Body */}
      <div className="flex-1 flex min-h-0 overflow-hidden relative">
        {/* Restore Left Hierarchy Strip when undocked */}
        {!leftDocked && (
          <div className="hidden lg:flex flex-col items-center py-2 px-1 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111621]">
            <button
              type="button"
              onClick={() => setLeftDocked(true)}
              title="Dock Hierarchy Panel"
              aria-label="Show Hierarchy Panel"
              className="p-1.5 rounded-lg text-slate-500 hover:text-amber-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <PanelLeftOpen className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Left Panel: Hierarchy & Levels */}
        {leftDocked && (
          <aside
            data-testid="hierarchy-panel"
            style={{ width: undefined }}
            className={`${
              mobilePanel === "hierarchy" ? "flex w-full" : "hidden lg:flex"
            } border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111621] flex-col shrink-0`}
          >
            <style>{`@media (min-width: 1024px) { [data-testid="hierarchy-panel"] { width: ${leftWidth}px; } }`}</style>

            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 p-1.5 gap-1">
              <div className="flex flex-1 gap-1">
                <button
                  type="button"
                  onClick={() => setLeftTab("hierarchy")}
                  title="View all objects in the current scene"
                  className={`flex-1 py-1 rounded-lg text-xs font-semibold ${
                    leftTab === "hierarchy"
                      ? "bg-slate-100 dark:bg-slate-800 text-slate-950 dark:text-white"
                      : "text-slate-500"
                  }`}
                >
                  Hierarchy ({scene.objects.length})
                </button>
                <button
                  type="button"
                  onClick={() => setLeftTab("scenes")}
                  title="Manage multiple levels or generate new levels"
                  className={`flex-1 py-1 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1 ${
                    leftTab === "scenes"
                      ? "bg-slate-100 dark:bg-slate-800 text-slate-950 dark:text-white"
                      : "text-slate-500"
                  }`}
                >
                  <Layers className="w-3.5 h-3.5" />
                  Levels ({project.scenes.length})
                </button>
              </div>
              <button
                type="button"
                onClick={() => setLeftDocked(false)}
                title="Hide Hierarchy panel"
                aria-label="Hide Hierarchy panel"
                className="hidden lg:inline-flex p-1 rounded text-slate-400 hover:text-slate-700 dark:hover:text-white"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-2.5 space-y-2.5">
              {leftTab === "hierarchy" ? (
                <>
                  {editorMode === "pro" && (
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        value={hierarchySearch}
                        onChange={(e) => setHierarchySearch(e.target.value)}
                        placeholder="Filter hierarchy..."
                        aria-label="Filter hierarchy"
                        className="w-full pl-8 pr-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs focus:outline-none focus:border-amber-500"
                      />
                    </div>
                  )}

                  {scene.objects.length === 0 ? (
                    <div className="py-8 px-3 text-center rounded-xl border border-dashed border-slate-200 dark:border-slate-800 text-xs text-slate-500 space-y-1.5">
                      <p className="font-semibold text-slate-700 dark:text-slate-300">Scene is empty</p>
                      <p>Drag or click any object from the Asset Browser at the bottom to place it here.</p>
                    </div>
                  ) : visibleHierarchyObjects.length === 0 ? (
                    <div className="py-6 text-center text-xs text-slate-500">
                      No objects match &ldquo;{hierarchySearch}&rdquo;.
                    </div>
                  ) : (
                    <div className="space-y-1">
                      {visibleHierarchyObjects.map((o) => {
                        const isVisible = o.visible !== false;
                        return (
                          <div
                            key={o.id}
                            className={`group flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-xs transition-colors ${
                              selectedId === o.id
                                ? "bg-amber-500/15 text-amber-600 dark:text-amber-400 font-semibold"
                                : "hover:bg-slate-100 dark:hover:bg-slate-800/70"
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => handleUpdateObject(o.id, { visible: !isVisible })}
                              title={isVisible ? "Hide object in Scene" : "Show object in Scene"}
                              aria-label={isVisible ? `Hide ${o.name}` : `Show ${o.name}`}
                              className="p-0.5 text-slate-400 hover:text-slate-700 dark:hover:text-white shrink-0"
                            >
                              {isVisible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5 opacity-60" />}
                            </button>
                            <button
                              type="button"
                              onClick={() => setSelectedId(o.id)}
                              className={`flex-1 flex items-center justify-between gap-2 min-w-0 text-left ${
                                !isVisible ? "opacity-50 line-through" : ""
                              }`}
                            >
                              <span className="flex items-center gap-2 truncate">
                                <span
                                  className="w-2.5 h-2.5 rounded-sm shrink-0 border border-black/15"
                                  style={{ backgroundColor: o.color }}
                                />
                                <span className="truncate">{o.name}</span>
                                {isPlayerControlled(o) && (
                                  <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-500 text-[10px] font-bold shrink-0">
                                    Player
                                  </span>
                                )}
                              </span>
                              <span className="text-[11px] text-slate-400 shrink-0">{o.kind}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteObject(o.id)}
                              title={`Delete ${o.name}`}
                              aria-label={`Delete ${o.name}`}
                              className="opacity-0 group-hover:opacity-100 focus:opacity-100 p-0.5 text-slate-400 hover:text-rose-500 transition-opacity shrink-0"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </>
              ) : (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-500">Scenes / Levels</span>
                    <button
                      type="button"
                      onClick={addBlankScene}
                      title="Create a new empty level"
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-amber-500 text-slate-950 text-xs font-semibold"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      New Level
                    </button>
                  </div>

                  <div className="space-y-1.5">
                    {project.scenes.map((sc, idx) => (
                      <div
                        key={sc.id}
                        className={`flex items-center justify-between p-2 rounded-lg border text-xs ${
                          sc.id === scene.id
                            ? "bg-amber-500/10 border-amber-500/50 font-semibold"
                            : "bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800"
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => onUpdateProject((p) => ({ ...p, activeSceneId: sc.id }), false)}
                          className="flex-1 text-left truncate"
                        >
                          {idx + 1}. {sc.name}
                        </button>
                        {project.scenes.length > 1 && (
                          <button
                            type="button"
                            onClick={() => {
                              onRecordSnapshot(`Before deleting "${sc.name}"`);
                              onUpdateProject((p) => {
                                const remaining = p.scenes.filter((x) => x.id !== sc.id);
                                return {
                                  ...p,
                                  scenes: remaining,
                                  activeSceneId: remaining[0].id,
                                };
                              });
                            }}
                            title={`Delete ${sc.name}`}
                            aria-label={`Delete ${sc.name}`}
                            className="p-1 text-slate-400 hover:text-rose-500"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>

                  {showAi && (
                    <div className="space-y-2.5">
                      <form
                        onSubmit={handleAiLevelSubmit}
                        className="p-3 rounded-xl bg-slate-50 dark:bg-[#171E2C] border border-slate-200 dark:border-slate-700 space-y-2"
                      >
                        <div className="flex items-center gap-1.5 text-xs font-semibold">
                          <Wand2 className="w-3.5 h-3.5 text-amber-500" />
                          AI Level Maker
                        </div>
                        <input
                          type="text"
                          value={levelPrompt}
                          onChange={(e) => setLevelPrompt(e.target.value)}
                          placeholder="e.g. 'Lava bridge with 3 coins'"
                          className="w-full px-2.5 py-1.5 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
                        />
                        <button
                          type="submit"
                          disabled={levelLoading || !levelPrompt.trim()}
                          className="w-full py-1.5 rounded-lg bg-amber-500 text-slate-950 font-semibold text-xs disabled:opacity-50"
                        >
                          {levelLoading ? "Generating..." : "Generate New Level"}
                        </button>
                      </form>

                      <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#171E2C] border border-slate-200 dark:border-slate-700 space-y-2">
                        <div className="flex items-center gap-1.5 text-xs font-semibold">
                          <Bot className="w-3.5 h-3.5 text-cyan-500" />
                          AI Game Assistant
                        </div>
                        <div className="grid grid-cols-2 gap-1.5">
                          {(
                            [
                              ["improve_level", "Improve Level"],
                              ["add_enemies", "Add Enemies"],
                              ["suggest_assets", "Suggest Assets"],
                              ["explain_error", "Explain Error"],
                            ] as const
                          ).map(([mode, label]) => (
                            <button
                              key={mode}
                              type="button"
                              disabled={assistLoading !== null}
                              onClick={() => void handleQuickAiAssist(mode)}
                              className="px-2 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-cyan-500 text-[11px] font-medium disabled:opacity-50"
                            >
                              {assistLoading === mode ? "..." : label}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </aside>
        )}

        {/* Left Drag Resizer */}
        {leftDocked && (
          <div
            role="separator"
            aria-orientation="vertical"
            title="Drag to resize Hierarchy panel"
            onPointerDown={(e) => startResize("left", e)}
            className="hidden lg:block w-1 cursor-col-resize hover:bg-amber-500/60 active:bg-amber-500 transition-colors shrink-0"
          />
        )}

        {/* Center Scene Workspace */}
        <main
          className={`${
            mobilePanel === "scene" ? "flex" : "hidden lg:flex"
          } flex-1 flex-col min-w-0 p-2.5 gap-2 overflow-hidden bg-slate-100 dark:bg-[#0B0E14]`}
        >
          {/* Scene Context Strip (Active 2D Mode Switch, Safety Floor, Camera, Touch Controls) */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2 py-1 rounded-md bg-white dark:bg-[#141A26] border border-slate-200 dark:border-slate-800 font-semibold text-slate-700 dark:text-slate-200">
                Scene: {scene.name}
              </span>

              {project.dimension === "2d" && (
                <div
                  role="group"
                  aria-label="2D Game Mode"
                  data-testid="play-mode-switch"
                  className="inline-flex items-center p-0.5 rounded-lg bg-white dark:bg-[#141A26] border border-slate-200 dark:border-slate-800 shadow-xs"
                >
                  {(
                    [
                      ["platformer", t("modePlatformer"), "Left/Right move · Space/Up jump"],
                      ["topdown", t("modeTopdown"), "WASD / Arrows move in 4 directions"],
                      ["runner", t("modeRunner"), "Auto-run forward · Space/Up jump"],
                    ] as const
                  ).map(([modeId, label, tip]) => (
                    <button
                      key={modeId}
                      type="button"
                      tabIndex={-1}
                      data-testid={`play-mode-${modeId}`}
                      title={tip}
                      onClick={(e) => {
                        e.currentTarget.blur();
                        onUpdateProject((p) => ({ ...p, mode2d: modeId }), false);
                        if (isPlaying) setFocusCanvasTick((v) => v + 1);
                      }}
                      className={`px-2.5 py-1 rounded-md font-semibold transition-colors ${
                        project.mode2d === modeId
                          ? "bg-amber-500 text-slate-950 shadow-xs"
                          : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              )}

              {project.dimension === "2d" && project.mode2d !== "topdown" && (
                <button
                  type="button"
                  tabIndex={-1}
                  data-testid="safety-floor-toggle"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onUpdateProject((p) => ({ ...p, safetyFloor: p.safetyFloor === false }), false);
                    if (isPlaying) setFocusCanvasTick((v) => v + 1);
                  }}
                  title="Prevents the player from falling forever if there is no ground under them"
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border font-medium transition-colors ${
                    project.safetyFloor !== false
                      ? "bg-emerald-500/15 border-emerald-500/50 text-emerald-600 dark:text-emerald-400"
                      : "bg-white dark:bg-[#141A26] border-slate-200 dark:border-slate-800 text-slate-500"
                  }`}
                >
                  <span
                    className={`w-2 h-2 rounded-full ${
                      project.safetyFloor !== false ? "bg-emerald-500" : "bg-slate-400"
                    }`}
                  />
                  {t("safetyFloorLabel")}
                </button>
              )}

              {project.dimension === "2d" && tool2D === "tile" && (
                <div className="flex flex-wrap items-center gap-1.5 bg-white dark:bg-[#141A26] px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-800">
                  <input
                    type="color"
                    value={tileColor}
                    onChange={(e) => { setTileColor(e.target.value); setTileErase(false); }}
                    title="Tile paint color"
                    aria-label="Tile color"
                    className="w-5 h-5 rounded cursor-pointer"
                  />
                  <button
                    type="button"
                    onClick={() => setTileErase((v) => !v)}
                    title="Toggle Tile Eraser"
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded font-medium ${
                      tileErase ? "bg-rose-500 text-white" : "bg-slate-100 dark:bg-slate-800"
                    }`}
                  >
                    <Eraser className="w-3 h-3" />
                    {tileErase ? "Erasing" : "Eraser"}
                  </button>
                  {editorMode === "pro" && (
                    <>
                      <select
                        value={tileLayer}
                        onChange={(e) => setTileLayer(e.target.value as TileLayerId)}
                        title="Select Tilemap Layer (only Ground tiles block the player)"
                        aria-label="Tile Layer"
                        className="px-2 py-0.5 rounded bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                      >
                        <option value="background">Layer: Background</option>
                        <option value="ground">Layer: Ground (Solid)</option>
                        <option value="foreground">Layer: Foreground</option>
                      </select>
                      <label className="inline-flex items-center gap-1 cursor-pointer" title="Smoothly round exposed tile corners">
                        <input
                          type="checkbox"
                          checked={autoTile}
                          onChange={(e) => setAutoTile(e.target.checked)}
                          className="accent-amber-500"
                        />
                        <span>Auto-Tile</span>
                      </label>
                    </>
                  )}
                </div>
              )}
            </div>

            <div className="flex items-center gap-2">
              <select
                value={project.cameraMode}
                onChange={(e) => onUpdateProject((p) => ({ ...p, cameraMode: e.target.value as CameraMode }))}
                title="Choose how the camera follows the player"
                aria-label="Camera mode"
                className="px-2.5 py-1 rounded-lg bg-white dark:bg-[#141A26] border border-slate-200 dark:border-slate-800"
              >
                <option value="follow">Camera: Follow Player</option>
                <option value="fixed">Camera: Fixed</option>
                {project.dimension === "3d" && (
                  <>
                    <option value="third-person">Camera: Third-Person</option>
                    <option value="first-person">Camera: First-Person</option>
                  </>
                )}
              </select>

              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onUpdateProject((p) => ({ ...p, mobileControls: !p.mobileControls }));
                  if (isPlaying) setFocusCanvasTick((v) => v + 1);
                }}
                title="Enable on-screen touch joystick & buttons during Play"
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border ${
                  project.mobileControls
                    ? "bg-sky-500/15 border-sky-500 text-sky-500 font-semibold"
                    : "bg-white dark:bg-[#141A26] border-slate-200 dark:border-slate-800 text-slate-500"
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Touch Controls</span>
              </button>
            </div>
          </div>

          {/* Guided First Game (60 seconds) Overlay */}
          {guidedStepIndex !== null && (
            <GuidedFirstGameOverlay
              stepIndex={guidedStepIndex}
              completedStepIds={guidedCompletedIds}
              onStepChange={onGuidedStepChange}
              onSkip={onGuidedSkip}
              onComplete={onGuidedComplete}
            />
          )}

          {/* Rule-Based Beginner Hint Bubble */}
          {activeHint && (
            <HintBubble
              hint={activeHint}
              onAction={handleHintAction}
              onDismiss={(id) => setDismissedHints((prev) => [...prev, id])}
              onTurnOffHints={() => onUpdateSettings({ hintsEnabled: false })}
            />
          )}

          {/* Interactive 5-Minute Walkthrough Banner */}
          {tutorialStep !== null && (
            <div className="bg-sky-500/10 border border-sky-500/40 rounded-xl px-4 py-2 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-xs font-bold text-sky-500">
                  5-Minute Walkthrough ({tutorialStep + 1} / {TUTORIAL_STEPS.length})
                </div>
                <div className="text-sm font-semibold">{TUTORIAL_STEPS[tutorialStep].title}</div>
                <p className="text-xs text-slate-600 dark:text-slate-300">{TUTORIAL_STEPS[tutorialStep].body}</p>
              </div>
              <div className="flex items-center gap-2">
                {tutorialStep > 0 && (
                  <button
                    type="button"
                    onClick={() => onSetTutorialStep(tutorialStep - 1)}
                    className="px-3 py-1 rounded-md border border-slate-300 dark:border-slate-700 text-xs font-semibold"
                  >
                    Back
                  </button>
                )}
                {tutorialStep < TUTORIAL_STEPS.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => onSetTutorialStep(tutorialStep + 1)}
                    className="px-3 py-1 rounded-md bg-sky-500 text-slate-950 text-xs font-bold"
                  >
                    Next Step
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      onCompleteWalkthrough?.();
                      onSetTutorialStep(null);
                      if (!isPlaying) triggerPlayToggle();
                    }}
                    className="px-3 py-1 rounded-md bg-emerald-500 text-slate-950 text-xs font-bold"
                  >
                    Play Now!
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Scene Canvas */}
          <div className="flex-1 min-h-0">
            {project.dimension === "2d" ? (
              <SceneViewport2D
                project={project}
                scene={scene}
                isPlaying={isPlaying}
                selectedId={selectedId}
                focusTick={focusTick}
                focusCanvasTick={focusCanvasTick}
                toolMode={tool2D}
                tileColor={tileColor}
                tileErase={tileErase}
                tileLayer={tileLayer}
                autoTile={autoTile}
                settings={settings}
                onSelectObject={setSelectedId}
                onUpdateObject={handleUpdateObject}
                onToggleTile={handleToggleTile}
                onDropPaletteItem={onAddFromPalette}
                onFixNoPlayer={handleFixNoPlayer}
                onFixZeroSpeed={handleFixZeroSpeed}
                onStopPlay={triggerPlayToggle}
              />
            ) : (
              <SceneViewport3D
                project={project}
                scene={scene}
                isPlaying={isPlaying}
                selectedId={selectedId}
                focusTick={focusTick}
                frameAllTick={frameAllTick}
                toolMode={tool3D}
                settings={settings}
                onSelectObject={setSelectedId}
                onUpdateObject={handleUpdateObject}
                onDropPaletteItem={onAddFromPalette}
                onAutoLowerQuality={(nextQ) => {
                  onUpdateSettings({ qualityPreset: nextQ });
                  onLogConsole("warn", `Frame rate dropped — lowered 3D quality to ${nextQ.toUpperCase()} for smoother speed.`);
                  onAutoLowerQuality?.(nextQ);
                }}
                onStopPlay={onTogglePlay}
              />
            )}
          </div>
        </main>

        {/* Right Drag Resizer */}
        {rightDocked && (
          <div
            role="separator"
            aria-orientation="vertical"
            title="Drag to resize Inspector panel"
            onPointerDown={(e) => startResize("right", e)}
            className="hidden lg:block w-1 cursor-col-resize hover:bg-amber-500/60 active:bg-amber-500 transition-colors shrink-0"
          />
        )}

        {/* Right Panel: Inspector & World/Graphics Settings */}
        {rightDocked && (
          <aside
            data-testid="inspector-panel"
            className={`${
              mobilePanel === "inspector" ? "flex w-full" : "hidden lg:flex"
            } border-l border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111621] flex-col shrink-0`}
          >
            <style>{`@media (min-width: 1024px) { [data-testid="inspector-panel"] { width: ${rightWidth}px; } }`}</style>

            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 p-1.5 gap-1">
              <button
                type="button"
                onClick={() => setRightDocked(false)}
                title="Hide Inspector panel"
                aria-label="Hide Inspector panel"
                className="hidden lg:inline-flex p-1 rounded text-slate-400 hover:text-slate-700 dark:hover:text-white"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <div className="flex flex-1 gap-1">
                <button
                  type="button"
                  onClick={() => setRightTab("object")}
                  title="Inspect and edit the selected object"
                  className={`flex-1 py-1 rounded-lg text-xs font-semibold ${
                    rightTab === "object"
                      ? "bg-slate-100 dark:bg-slate-800 text-slate-950 dark:text-white"
                      : "text-slate-500"
                  }`}
                >
                  Inspector
                </button>
                <button
                  type="button"
                  onClick={() => setRightTab("game")}
                  title="Configure HUD, Day/Night lighting, fog, and graphics"
                  className={`flex-1 py-1 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1 ${
                    rightTab === "game"
                      ? "bg-slate-100 dark:bg-slate-800 text-slate-950 dark:text-white"
                      : "text-slate-500"
                  }`}
                >
                  <Gamepad2 className="w-3.5 h-3.5" />
                  World & FX
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-3.5 space-y-4 text-xs">
              {rightTab === "object" ? (
                selectedObject ? (
                  <>
                    <div className="flex items-center justify-between gap-2">
                      <input
                        type="text"
                        value={selectedObject.name}
                        onChange={(e) => handleUpdateObject(selectedObject.id, { name: e.target.value })}
                        aria-label="Object Name"
                        className="font-display font-bold text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 flex-1 min-w-0"
                      />
                      <button
                        type="button"
                        onClick={() => duplicateObject(selectedObject)}
                        title="Duplicate object (Ctrl+D)"
                        aria-label="Duplicate object"
                        className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteObject(selectedObject.id)}
                        title="Delete object (Del)"
                        aria-label="Delete object"
                        className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-rose-500 hover:bg-rose-500/10"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {/* Controlled By Player Switch (works on any object) */}
                    <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 space-y-1">
                      <label className="flex items-center justify-between gap-2 cursor-pointer">
                        <span className="font-semibold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                          <Gamepad2 className="w-3.5 h-3.5 text-emerald-500" />
                          {t("controlledByPlayer")}
                        </span>
                        <input
                          type="checkbox"
                          data-testid="controlled-by-player-toggle"
                          checked={isPlayerControlled(selectedObject)}
                          onChange={(e) => handleSetPlayerControlled(selectedObject.id, e.target.checked)}
                          className="w-4 h-4 accent-emerald-500 cursor-pointer"
                        />
                      </label>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                        {t("controlledByPlayerHint")}
                      </p>
                    </div>

                    {/* One-Click Behavior Preset */}
                    {selectedObject.kind !== "light" && (
                      <label className="block space-y-1">
                        <span className="font-semibold text-slate-500">One-Click Behavior</span>
                        <select
                          value={selectedObject.behavior}
                          onChange={(e) => {
                            const b = e.target.value as BehaviorType;
                            const kindMap: Record<BehaviorType, SceneObject["kind"]> = {
                              none: selectedObject.kind === "terrain" || selectedObject.kind === "water" ? selectedObject.kind : "prop",
                              player: "player",
                              enemy_patrol: "enemy",
                              enemy_chase: "enemy",
                              collectible: "coin",
                              platform: selectedObject.kind === "terrain" ? "terrain" : "platform",
                              obstacle: "obstacle",
                              goal: "goal",
                              mover: "mover",
                              shooter: "shooter",
                            };
                            if (b === "player") {
                              handleUpdateObject(selectedObject.id, {
                                behavior: b,
                                kind: kindMap[b],
                                controlledByPlayer: true,
                                speed: selectedObject.speed > 0 ? selectedObject.speed : (project.dimension === "2d" ? 240 : 7.5),
                              });
                            } else {
                              handleUpdateObject(selectedObject.id, {
                                behavior: b,
                                kind: kindMap[b],
                                controlledByPlayer: false,
                              });
                            }
                          }}
                          className="w-full px-2.5 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-medium"
                        >
                          {BEHAVIOR_PRESETS.map((bp) => (
                            <option key={bp.behavior} value={bp.behavior}>
                              {bp.label}
                            </option>
                          ))}
                        </select>
                      </label>
                    )}

                    {/* Color Swatches */}
                    <div className="space-y-1.5">
                      <span className="font-semibold text-slate-500 flex items-center gap-1">
                        <Palette className="w-3.5 h-3.5" />
                        Color
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {COLOR_SWATCHES.map((c) => (
                          <button
                            key={c}
                            type="button"
                            onClick={() => handleUpdateObject(selectedObject.id, { color: c })}
                            aria-label={`Set color ${c}`}
                            className={`w-6 h-6 rounded-md border ${
                              selectedObject.color === c ? "ring-2 ring-amber-500 border-white" : "border-black/20"
                            }`}
                            style={{ backgroundColor: c }}
                          />
                        ))}
                        <input
                          type="color"
                          value={selectedObject.color}
                          onChange={(e) => handleUpdateObject(selectedObject.id, { color: e.target.value })}
                          aria-label="Custom color"
                          className="w-6 h-6 rounded cursor-pointer"
                        />
                      </div>
                    </div>

                    {/* Costumes & Paint Editor Section (2D / Multi-Costume) */}
                    {(selectedObject.costumes?.length ||
                      (project.dimension === "2d" && selectedObject.kind !== "light" && selectedObject.kind !== "platform")) && (
                      <div
                        data-testid="inspector-costumes-panel"
                        className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                            <Paintbrush className="w-3.5 h-3.5 text-amber-500" />
                            Costumes ({selectedObject.costumes?.length ?? 1})
                          </span>
                          <button
                            type="button"
                            data-testid="open-costume-editor-btn"
                            onClick={() =>
                              setCharacterEditorTarget({
                                mode: "scene-object",
                                objectId: selectedObject.id,
                                characterId: selectedObject.characterId,
                                name: selectedObject.name,
                                color: selectedObject.color,
                                costumes: selectedObject.costumes?.length
                                  ? selectedObject.costumes
                                  : [{ id: "costume1", name: "costume1", kind: "svg" }],
                                activeCostumeIndex: selectedObject.activeCostumeIndex ?? 0,
                                character3D: selectedObject.character3D,
                              })
                            }
                            className="px-2 py-1 rounded-md bg-amber-500 text-slate-950 font-bold text-[11px] hover:bg-amber-400"
                          >
                            Edit Costumes
                          </button>
                        </div>
                        {selectedObject.costumes && selectedObject.costumes.length > 0 && (
                          <div className="flex flex-wrap gap-1.5">
                            {selectedObject.costumes.map((cos, idx) => {
                              const isActive = (selectedObject.activeCostumeIndex ?? 0) === idx;
                              return (
                                <button
                                  key={cos.id + idx}
                                  type="button"
                                  data-testid={`inspector-costume-btn-${idx}`}
                                  onClick={() =>
                                    handleUpdateObject(selectedObject.id, { activeCostumeIndex: idx })
                                  }
                                  className={`flex items-center gap-1.5 px-2 py-1 rounded-lg border text-[11px] font-semibold transition-colors ${
                                    isActive
                                      ? "bg-amber-500/20 border-amber-500 text-amber-400"
                                      : "bg-slate-800/60 border-slate-700 text-slate-300 hover:border-slate-500"
                                  }`}
                                >
                                  <CharacterThumbnail
                                    costume={cos}
                                    name={cos.name}
                                    color={selectedObject.color}
                                    size={22}
                                  />
                                  <span>{cos.name}</span>
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}

                    {/* 3D Character Customizer */}
                    {project.dimension === "3d" &&
                      (selectedObject.character3D ||
                        selectedObject.shape === "sprite_hero" ||
                        selectedObject.shape === "sprite_slime" ||
                        selectedObject.kind === "player" ||
                        selectedObject.kind === "enemy") && (() => {
                        const cfg: Character3DConfig = selectedObject.character3D ?? {
                          archetype: selectedObject.shape === "sprite_slime" ? "slime" : "humanoid",
                          bodyColor: selectedObject.color,
                          accentColor: "#f59e0b",
                          headShape: "cube",
                          size: 1,
                          hat: "none",
                          glasses: "none",
                          cape: selectedObject.shape === "sprite_hero",
                          capeColor: "#f59e0b",
                        };
                        const updateChar3D = (patch: Partial<Character3DConfig>, extraObj?: Partial<SceneObject>) => {
                          handleUpdateObject(selectedObject.id, {
                            ...extraObj,
                            character3D: { ...cfg, ...patch },
                          });
                        };
                        return (
                          <div
                            data-testid="customizer-3d-panel"
                            className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 space-y-2.5"
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-semibold text-amber-500 flex items-center gap-1.5">
                                <Sparkles className="w-3.5 h-3.5" />
                                3D Character Customizer
                              </span>
                              {cfg.importedFormat && (
                                <span className="text-[10px] px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-300 font-bold uppercase">
                                  {cfg.importedFormat}
                                </span>
                              )}
                            </div>

                            <label className="block space-y-1">
                              <span className="text-slate-500">Character Name</span>
                              <input
                                type="text"
                                data-testid="customizer-3d-rename"
                                value={selectedObject.name}
                                onChange={(e) => handleUpdateObject(selectedObject.id, { name: e.target.value })}
                                className="w-full px-2 py-1 rounded bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700"
                              />
                            </label>

                            <div className="flex items-center justify-between gap-2">
                              <span className="text-slate-500">Body Color</span>
                              <input
                                type="color"
                                data-testid="customizer-3d-body-color"
                                aria-label="3D Body Color"
                                value={cfg.bodyColor || selectedObject.color}
                                onChange={(e) =>
                                  updateChar3D({ bodyColor: e.target.value }, { color: e.target.value })
                                }
                                className="w-8 h-6 rounded cursor-pointer"
                              />
                            </div>

                            <label className="block space-y-1">
                              <span className="text-slate-500">Head Shape</span>
                              <select
                                data-testid="customizer-3d-head-shape"
                                value={cfg.headShape}
                                onChange={(e) =>
                                  updateChar3D({ headShape: e.target.value as CharacterHeadShape })
                                }
                                className="w-full px-2 py-1 rounded bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700"
                              >
                                <option value="cube">Cube</option>
                                <option value="sphere">Sphere</option>
                                <option value="capsule">Capsule</option>
                                <option value="robot">Robot Antenna</option>
                                <option value="horned">Horned</option>
                              </select>
                            </label>

                            <label className="block space-y-1">
                              <div className="flex justify-between">
                                <span className="text-slate-500">Character Size</span>
                                <span className="tabular-nums font-medium">{(cfg.size ?? 1).toFixed(2)}x</span>
                              </div>
                              <input
                                type="range"
                                data-testid="customizer-3d-size"
                                min={0.5}
                                max={2.0}
                                step={0.05}
                                value={cfg.size ?? 1}
                                onChange={(e) => updateChar3D({ size: Number(e.target.value) })}
                                className="w-full accent-amber-500"
                              />
                            </label>

                            <div className="grid grid-cols-2 gap-2">
                              <label className="space-y-1">
                                <span className="text-slate-500">Hat</span>
                                <select
                                  data-testid="customizer-3d-hat"
                                  value={cfg.hat}
                                  onChange={(e) =>
                                    updateChar3D({ hat: e.target.value as CharacterHatType })
                                  }
                                  className="w-full px-1.5 py-1 rounded bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700"
                                >
                                  <option value="none">None</option>
                                  <option value="cap">Cap</option>
                                  <option value="crown">Crown</option>
                                  <option value="wizard">Wizard</option>
                                  <option value="helmet">Helmet</option>
                                </select>
                              </label>
                              <label className="space-y-1">
                                <span className="text-slate-500">Glasses</span>
                                <select
                                  data-testid="customizer-3d-glasses"
                                  value={cfg.glasses}
                                  onChange={(e) =>
                                    updateChar3D({ glasses: e.target.value as CharacterGlassesType })
                                  }
                                  className="w-full px-1.5 py-1 rounded bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700"
                                >
                                  <option value="none">None</option>
                                  <option value="shades">Shades</option>
                                  <option value="round">Round</option>
                                  <option value="visor">Visor</option>
                                </select>
                              </label>
                            </div>

                            <div className="flex items-center justify-between gap-2 pt-0.5">
                              <label className="flex items-center gap-2 cursor-pointer">
                                <input
                                  type="checkbox"
                                  data-testid="customizer-3d-cape"
                                  checked={cfg.cape}
                                  onChange={(e) => updateChar3D({ cape: e.target.checked })}
                                  className="accent-amber-500"
                                />
                                <span>Hero Cape</span>
                              </label>
                              {cfg.cape && (
                                <input
                                  type="color"
                                  aria-label="Cape Color"
                                  value={cfg.capeColor || cfg.accentColor || "#dc2626"}
                                  onChange={(e) => updateChar3D({ capeColor: e.target.value })}
                                  className="w-7 h-5 rounded cursor-pointer"
                                />
                              )}
                            </div>
                          </div>
                        );
                      })()}

                    {/* Position & Transform */}
                    <div className="grid grid-cols-2 gap-2">
                      <label className="space-y-1">
                        <span className="text-slate-500">X</span>
                        <input
                          type="number"
                          value={selectedObject.x}
                          onChange={(e) => handleUpdateObject(selectedObject.id, { x: Number(e.target.value) })}
                          className="w-full px-2 py-1.5 rounded bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 tabular-nums"
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="text-slate-500">Y</span>
                        <input
                          type="number"
                          value={selectedObject.y}
                          onChange={(e) => handleUpdateObject(selectedObject.id, { y: Number(e.target.value) })}
                          className="w-full px-2 py-1.5 rounded bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 tabular-nums"
                        />
                      </label>
                      {project.dimension === "3d" && (
                        <label className="space-y-1">
                          <span className="text-slate-500">Z</span>
                          <input
                            type="number"
                            value={selectedObject.z}
                            onChange={(e) => handleUpdateObject(selectedObject.id, { z: Number(e.target.value) })}
                            className="w-full px-2 py-1.5 rounded bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 tabular-nums"
                          />
                        </label>
                      )}
                      <label className="space-y-1">
                        <span className="text-slate-500">Rotation (°)</span>
                        <input
                          type="number"
                          value={selectedObject.rotation}
                          onChange={(e) => handleUpdateObject(selectedObject.id, { rotation: Number(e.target.value) })}
                          className="w-full px-2 py-1.5 rounded bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 tabular-nums"
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="text-slate-500">Width</span>
                        <input
                          type="number"
                          step={project.dimension === "3d" ? 0.2 : 4}
                          value={selectedObject.width}
                          onChange={(e) =>
                            handleUpdateObject(selectedObject.id, { width: Math.max(0.4, Number(e.target.value)) })
                          }
                          className="w-full px-2 py-1.5 rounded bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 tabular-nums"
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="text-slate-500">Height</span>
                        <input
                          type="number"
                          step={project.dimension === "3d" ? 0.2 : 4}
                          value={selectedObject.height}
                          onChange={(e) =>
                            handleUpdateObject(selectedObject.id, { height: Math.max(0.2, Number(e.target.value)) })
                          }
                          className="w-full px-2 py-1.5 rounded bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 tabular-nums"
                        />
                      </label>
                      {project.dimension === "3d" && (
                        <label className="space-y-1">
                          <span className="text-slate-500">Depth</span>
                          <input
                            type="number"
                            step={0.2}
                            value={selectedObject.depth}
                            onChange={(e) =>
                              handleUpdateObject(selectedObject.id, { depth: Math.max(0.2, Number(e.target.value)) })
                            }
                            className="w-full px-2 py-1.5 rounded bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 tabular-nums"
                          />
                        </label>
                      )}
                    </div>

                    {/* Behavior Parameters */}
                    {selectedObject.kind !== "light" && (
                      <div className="grid grid-cols-2 gap-2">
                        <label className="space-y-1">
                          <span className="text-slate-500">Speed</span>
                          <input
                            type="number"
                            aria-label="Object Speed"
                            value={selectedObject.speed}
                            onChange={(e) => handleUpdateObject(selectedObject.id, { speed: Math.max(0, Number(e.target.value)) })}
                            className="w-full px-2 py-1.5 rounded bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 tabular-nums"
                          />
                        </label>
                        <label className="space-y-1">
                          <span className="text-slate-500">
                            {isPlayerControlled(selectedObject) ? "Jump Force" : "Jump / Range"}
                          </span>
                          <input
                            type="number"
                            value={
                              isPlayerControlled(selectedObject)
                                ? selectedObject.jumpForce
                                : selectedObject.patrolRange
                            }
                            onChange={(e) =>
                              handleUpdateObject(
                                selectedObject.id,
                                isPlayerControlled(selectedObject)
                                  ? { jumpForce: Number(e.target.value) }
                                  : { patrolRange: Number(e.target.value) },
                              )
                            }
                            className="w-full px-2 py-1.5 rounded bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 tabular-nums"
                          />
                        </label>
                        {isPlayerControlled(selectedObject) && selectedObject.speed <= 0 && (
                          <div className="col-span-2 p-2 rounded-lg bg-amber-500/15 border border-amber-500/40 text-amber-700 dark:text-amber-300 flex items-center justify-between gap-2">
                            <span className="text-[11px]">{t("speedZeroWarning")}</span>
                            <button
                              type="button"
                              data-testid="inspector-fix-speed-btn"
                              onClick={() => handleFixZeroSpeed(selectedObject.id)}
                              className="px-2 py-1 rounded bg-amber-500 text-slate-950 font-bold text-[11px] shrink-0 hover:bg-amber-400"
                            >
                              {t("fixSpeedBtn")}
                            </button>
                          </div>
                        )}
                        <label className="space-y-1 col-span-2">
                          <span className="text-slate-500">Animation Style</span>
                          <select
                            value={selectedObject.animStyle}
                            onChange={(e) =>
                              handleUpdateObject(selectedObject.id, {
                                animStyle: e.target.value as SceneObject["animStyle"],
                              })
                            }
                            className="w-full px-2 py-1.5 rounded bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                          >
                            <option value="none">None</option>
                            <option value="bob">Gentle Floating Bob</option>
                            <option value="spin">Continuous Spin</option>
                          </select>
                        </label>
                      </div>
                    )}

                    {/* Light Settings */}
                    {selectedObject.kind === "light" && (
                      <div className="space-y-2.5 pt-2 border-t border-slate-200 dark:border-slate-800">
                        <div className="font-semibold text-amber-500 flex items-center gap-1.5">
                          <Sparkles className="w-3.5 h-3.5" />
                          Light Source Settings
                        </div>
                        <label className="block space-y-1">
                          <div className="flex justify-between">
                            <span className="text-slate-500">Intensity</span>
                            <span className="tabular-nums">{(selectedObject.light?.intensity ?? 3.5).toFixed(1)}</span>
                          </div>
                          <input
                            type="range"
                            min={0.5}
                            max={10}
                            step={0.5}
                            value={selectedObject.light?.intensity ?? 3.5}
                            onChange={(e) =>
                              handleUpdateObject(selectedObject.id, {
                                light: {
                                  lightType:
                                    selectedObject.shape === "light_spot"
                                      ? "spot"
                                      : selectedObject.shape === "light_sun"
                                        ? "directional"
                                        : "point",
                                  distance: selectedObject.light?.distance ?? 18,
                                  angle: selectedObject.light?.angle ?? 42,
                                  intensity: Number(e.target.value),
                                },
                              })
                            }
                            className="w-full accent-amber-500"
                          />
                        </label>
                        <label className="block space-y-1">
                          <div className="flex justify-between">
                            <span className="text-slate-500">Range</span>
                            <span className="tabular-nums">{selectedObject.light?.distance ?? 18}</span>
                          </div>
                          <input
                            type="range"
                            min={4}
                            max={40}
                            step={1}
                            value={selectedObject.light?.distance ?? 18}
                            onChange={(e) =>
                              handleUpdateObject(selectedObject.id, {
                                light: {
                                  lightType:
                                    selectedObject.shape === "light_spot"
                                      ? "spot"
                                      : selectedObject.shape === "light_sun"
                                        ? "directional"
                                        : "point",
                                  intensity: selectedObject.light?.intensity ?? 3.5,
                                  angle: selectedObject.light?.angle ?? 42,
                                  distance: Number(e.target.value),
                                },
                              })
                            }
                            className="w-full accent-amber-500"
                          />
                        </label>
                        {selectedObject.shape === "light_spot" && (
                          <label className="block space-y-1">
                            <div className="flex justify-between">
                              <span className="text-slate-500">Spot Angle</span>
                              <span className="tabular-nums">{selectedObject.light?.angle ?? 42}°</span>
                            </div>
                            <input
                              type="range"
                              min={15}
                              max={75}
                              step={3}
                              value={selectedObject.light?.angle ?? 42}
                              onChange={(e) =>
                                handleUpdateObject(selectedObject.id, {
                                  light: {
                                    lightType: "spot",
                                    intensity: selectedObject.light?.intensity ?? 3.5,
                                    distance: selectedObject.light?.distance ?? 18,
                                    angle: Number(e.target.value),
                                  },
                                })
                              }
                              className="w-full accent-amber-500"
                            />
                          </label>
                        )}
                      </div>
                    )}

                    {/* Pro Mode: PBR Material & Advanced Transform */}
                    {editorMode === "pro" && (
                      <div
                        data-testid="pro-material-panel"
                        className="space-y-3 pt-2 border-t border-slate-200 dark:border-slate-800"
                      >
                        <div className="font-semibold text-amber-500 flex items-center gap-1.5">
                          <Sliders className="w-3.5 h-3.5" />
                          Pro Material & Transform
                        </div>

                        {project.dimension === "3d" && (
                          <div className="grid grid-cols-3 gap-1.5">
                            <label className="space-y-1">
                              <span className="text-slate-500">Scale X</span>
                              <input
                                type="number"
                                step={0.1}
                                value={selectedObject.scaleX}
                                onChange={(e) =>
                                  handleUpdateObject(selectedObject.id, { scaleX: Math.max(0.1, Number(e.target.value)) })
                                }
                                className="w-full px-1.5 py-1 rounded bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 tabular-nums"
                              />
                            </label>
                            <label className="space-y-1">
                              <span className="text-slate-500">Scale Y</span>
                              <input
                                type="number"
                                step={0.1}
                                value={selectedObject.scaleY}
                                onChange={(e) =>
                                  handleUpdateObject(selectedObject.id, { scaleY: Math.max(0.1, Number(e.target.value)) })
                                }
                                className="w-full px-1.5 py-1 rounded bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 tabular-nums"
                              />
                            </label>
                            <label className="space-y-1">
                              <span className="text-slate-500">Scale Z</span>
                              <input
                                type="number"
                                step={0.1}
                                value={selectedObject.scaleZ}
                                onChange={(e) =>
                                  handleUpdateObject(selectedObject.id, { scaleZ: Math.max(0.1, Number(e.target.value)) })
                                }
                                className="w-full px-1.5 py-1 rounded bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 tabular-nums"
                              />
                            </label>
                          </div>
                        )}

                        <label className="block space-y-1">
                          <div className="flex justify-between">
                            <span className="text-slate-500">Metalness</span>
                            <span className="tabular-nums">{activeMaterial.metalness.toFixed(2)}</span>
                          </div>
                          <input
                            type="range"
                            min={0}
                            max={1}
                            step={0.05}
                            value={activeMaterial.metalness}
                            onChange={(e) =>
                              handleUpdateObject(selectedObject.id, {
                                material: { ...activeMaterial, metalness: Number(e.target.value) },
                              })
                            }
                            className="w-full accent-amber-500"
                          />
                        </label>

                        <label className="block space-y-1">
                          <div className="flex justify-between">
                            <span className="text-slate-500">Roughness</span>
                            <span className="tabular-nums">{activeMaterial.roughness.toFixed(2)}</span>
                          </div>
                          <input
                            type="range"
                            min={0.04}
                            max={1}
                            step={0.04}
                            value={activeMaterial.roughness}
                            onChange={(e) =>
                              handleUpdateObject(selectedObject.id, {
                                material: { ...activeMaterial, roughness: Number(e.target.value) },
                              })
                            }
                            className="w-full accent-amber-500"
                          />
                        </label>

                        <div className="flex items-center justify-between gap-2">
                          <span className="text-slate-500">Emissive Glow</span>
                          <div className="flex items-center gap-2">
                            <input
                              type="color"
                              value={activeMaterial.emissive || "#000000"}
                              onChange={(e) =>
                                handleUpdateObject(selectedObject.id, {
                                  material: { ...activeMaterial, emissive: e.target.value },
                                })
                              }
                              aria-label="Emissive color"
                              className="w-6 h-6 rounded cursor-pointer"
                            />
                            <input
                              type="number"
                              min={0}
                              max={3}
                              step={0.1}
                              value={activeMaterial.emissiveIntensity}
                              onChange={(e) =>
                                handleUpdateObject(selectedObject.id, {
                                  material: { ...activeMaterial, emissiveIntensity: Number(e.target.value) },
                                })
                              }
                              aria-label="Emissive intensity"
                              className="w-16 px-2 py-1 rounded bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 tabular-nums"
                            />
                          </div>
                        </div>

                        {project.dimension === "3d" && (
                          <>
                            <label className="block space-y-1">
                              <span className="text-slate-500">PBR Surface Texture</span>
                              <select
                                value={selectedObject.surfaceKind ?? ""}
                                onChange={(e) =>
                                  handleUpdateObject(selectedObject.id, {
                                    surfaceKind: (e.target.value || undefined) as MaterialSurfaceKind | undefined,
                                  })
                                }
                                className="w-full px-2 py-1.5 rounded bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                              >
                                <option value="">Auto-detect</option>
                                <option value="grass">Grass</option>
                                <option value="stone">Stone</option>
                                <option value="wood">Wood</option>
                                <option value="metal">Metal</option>
                                <option value="sand">Sand</option>
                                <option value="snow">Snow</option>
                                <option value="lava">Lava</option>
                              </select>
                            </label>
                            <label className="flex items-center justify-between">
                              <span className="text-slate-500">Cast Shadow</span>
                              <input
                                type="checkbox"
                                checked={selectedObject.castShadow !== false}
                                onChange={(e) =>
                                  handleUpdateObject(selectedObject.id, { castShadow: e.target.checked })
                                }
                                className="accent-amber-500"
                              />
                            </label>
                          </>
                        )}
                      </div>
                    )}
                  </>
                ) : (
                  <div className="text-center py-8 px-3 text-slate-500 space-y-2 rounded-xl border border-dashed border-slate-200 dark:border-slate-800">
                    <Grid className="w-7 h-7 mx-auto opacity-50" />
                    <p className="font-semibold text-slate-700 dark:text-slate-300">No object selected</p>
                    <p>Select any object in the Hierarchy or Scene to inspect and edit its properties.</p>
                  </div>
                )
              ) : (
                /* World & Graphics Tab */
                <div className="space-y-4">
                  {project.dimension === "2d" && (
                    <div className="space-y-2">
                      <label className="block space-y-1">
                        <span className="font-semibold text-slate-500">2D Physics Style</span>
                        <select
                          value={project.mode2d}
                          onChange={(e) =>
                            onUpdateProject((p) => ({ ...p, mode2d: e.target.value as SparkProject["mode2d"] }))
                          }
                          className="w-full px-2.5 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                        >
                          <option value="platformer">Platformer (Gravity & Jumping)</option>
                          <option value="topdown">Top-down Adventure (4-way)</option>
                          <option value="runner">Endless Runner (Auto-Sprint)</option>
                        </select>
                      </label>
                      <label className="flex items-center justify-between">
                        <span>{t("safetyFloorLabel")}</span>
                        <input
                          type="checkbox"
                          checked={project.safetyFloor !== false}
                          onChange={(e) =>
                            onUpdateProject((p) => ({ ...p, safetyFloor: e.target.checked }))
                          }
                          className="accent-amber-500"
                        />
                      </label>
                    </div>
                  )}

                  <div className="space-y-2">
                    <div className="font-semibold text-slate-500">HUD Display</div>
                    {(
                      [
                        ["showScore", "Show Score Counter"],
                        ["showHealth", "Show Health Hearts"],
                        ["showLives", "Show Lives"],
                        ["showTimer", "Show Countdown Timer"],
                      ] as const
                    ).map(([key, label]) => (
                      <label key={key} className="flex items-center justify-between">
                        <span>{label}</span>
                        <input
                          type="checkbox"
                          checked={project.hud[key]}
                          onChange={(e) =>
                            onUpdateProject((p) => ({
                              ...p,
                              hud: { ...p.hud, [key]: e.target.checked },
                            }))
                          }
                          className="accent-amber-500"
                        />
                      </label>
                    ))}
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <label className="space-y-1">
                      <span className="text-slate-500">Start Health</span>
                      <input
                        type="number"
                        min={1}
                        max={10}
                        value={project.hud.startHealth}
                        onChange={(e) =>
                          onUpdateProject((p) => ({
                            ...p,
                            hud: { ...p.hud, startHealth: Math.max(1, Number(e.target.value)) },
                          }))
                        }
                        className="w-full px-2 py-1.5 rounded bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 tabular-nums"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-slate-500">Timer (sec)</span>
                      <input
                        type="number"
                        min={10}
                        max={600}
                        value={project.hud.timerSeconds}
                        onChange={(e) =>
                          onUpdateProject((p) => ({
                            ...p,
                            hud: { ...p.hud, timerSeconds: Math.max(10, Number(e.target.value)) },
                          }))
                        }
                        className="w-full px-2 py-1.5 rounded bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 tabular-nums"
                      />
                    </label>
                  </div>

                  <div className="space-y-2.5 pt-2 border-t border-slate-200 dark:border-slate-800">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-slate-500">
                        {project.dimension === "3d" ? "Lighting" : "World Atmosphere"}
                      </span>
                      {project.dimension === "3d" && (
                        <button
                          type="button"
                          data-testid="reset-lighting-btn"
                          onClick={() => updateActiveScene((sc) => resetSceneLighting(sc, false))}
                          className="px-2 py-0.5 rounded border border-slate-300 dark:border-slate-700 text-[11px] font-semibold hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                          Reset lighting
                        </button>
                      )}
                    </div>

                    <label className="flex items-center justify-between">
                      <span>Background / Sky</span>
                      <input
                        type="color"
                        value={project.dimension === "3d" ? scene.skyColor : scene.backgroundColor}
                        onChange={(e) =>
                          updateActiveScene((sc) =>
                            project.dimension === "3d"
                              ? { ...sc, skyColor: e.target.value, fogColor: e.target.value }
                              : { ...sc, backgroundColor: e.target.value },
                          )
                        }
                        className="w-8 h-6 rounded cursor-pointer"
                      />
                    </label>

                    {project.dimension === "3d" && (
                      <div data-testid="lighting-panel" className="space-y-2.5">
                        <label className="block space-y-1">
                          <span className="text-slate-500">Lighting Preset</span>
                          <select
                            aria-label="Lighting Preset"
                            value={scene.lightingPreset}
                            onChange={(e) => {
                              const preset = e.target.value as GameScene["lightingPreset"];
                              updateActiveScene((sc) => applyLightingPresetToScene(sc, preset));
                            }}
                            className="w-full px-2 py-1.5 rounded bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                          >
                            <option value="daylight">Day</option>
                            <option value="sunset">Sunset</option>
                            <option value="moonlight">Night</option>
                            <option value="cloudy">Cloudy</option>
                            <option value="studio">Studio</option>
                          </select>
                        </label>

                        <label className="block space-y-1">
                          <div className="flex justify-between">
                            <span className="text-slate-500">Day / Night Time</span>
                            <span className="tabular-nums font-medium">
                              {Math.floor(scene.timeOfDay ?? 13.5)}:00
                            </span>
                          </div>
                          <input
                            type="range"
                            min={0}
                            max={24}
                            step={0.5}
                            aria-label="Day Night Time"
                            value={scene.timeOfDay ?? 13.5}
                            onChange={(e) => {
                              const tod = Number(e.target.value);
                              const atm = computeTimeOfDayAtmosphere(tod);
                              const nextPreset: GameScene["lightingPreset"] = atm.isNight
                                ? "moonlight"
                                : (tod >= 16 && tod <= 19.2) || (tod >= 5.2 && tod <= 7.5)
                                  ? "sunset"
                                  : "daylight";
                              updateActiveScene(
                                (sc) => ({
                                  ...sc,
                                  timeOfDay: tod,
                                  lightingPreset: nextPreset,
                                  skyColor: atm.isNight ? atm.skyTop : atm.skyHorizon,
                                  fogColor: atm.fogColor,
                                  sunIntensity: Number(atm.sunIntensity.toFixed(2)),
                                  ambientIntensity: Number(atm.hemiIntensity.toFixed(2)),
                                }),
                                false,
                              );
                            }}
                            className="w-full accent-amber-500"
                          />
                        </label>

                        <label className="block space-y-1">
                          <div className="flex justify-between">
                            <span className="text-slate-500">Sun Brightness</span>
                            <span className="tabular-nums font-medium">
                              {(scene.sunIntensity ?? 1.35).toFixed(2)}
                            </span>
                          </div>
                          <input
                            type="range"
                            min={0.2}
                            max={2.2}
                            step={0.05}
                            aria-label="Sun Brightness"
                            value={scene.sunIntensity ?? 1.35}
                            onChange={(e) =>
                              updateActiveScene((sc) => ({ ...sc, sunIntensity: Number(e.target.value) }), false)
                            }
                            className="w-full accent-amber-500"
                          />
                        </label>

                        <label className="block space-y-1">
                          <div className="flex justify-between">
                            <span className="text-slate-500">Sky Brightness</span>
                            <span className="tabular-nums font-medium">
                              {(scene.skyBrightness ?? 1.0).toFixed(2)}
                            </span>
                          </div>
                          <input
                            type="range"
                            min={0.4}
                            max={1.5}
                            step={0.05}
                            aria-label="Sky Brightness"
                            value={scene.skyBrightness ?? 1.0}
                            onChange={(e) =>
                              updateActiveScene((sc) => ({ ...sc, skyBrightness: Number(e.target.value) }), false)
                            }
                            className="w-full accent-amber-500"
                          />
                        </label>

                        <label className="block space-y-1">
                          <div className="flex justify-between">
                            <span className="text-slate-500">Exposure</span>
                            <span className="tabular-nums font-medium">
                              {(scene.exposure ?? 0.88).toFixed(2)}
                            </span>
                          </div>
                          <input
                            type="range"
                            min={0.4}
                            max={1.4}
                            step={0.02}
                            aria-label="Exposure"
                            value={scene.exposure ?? 0.88}
                            onChange={(e) =>
                              updateActiveScene((sc) => ({ ...sc, exposure: Number(e.target.value) }), false)
                            }
                            className="w-full accent-amber-500"
                          />
                        </label>

                        <label className="flex items-center justify-between">
                          <span>Horizon Fog</span>
                          <input
                            type="checkbox"
                            checked={scene.fogEnabled}
                            onChange={(e) => updateActiveScene((sc) => ({ ...sc, fogEnabled: e.target.checked }))}
                            className="accent-amber-500"
                          />
                        </label>

                        <label className="block space-y-1">
                          <div className="flex justify-between">
                            <span className="text-slate-500">Fog Amount</span>
                            <span className="tabular-nums font-medium">
                              {((scene.fogEnabled ? scene.fogDensity : 0) ?? 0).toFixed(3)}
                            </span>
                          </div>
                          <input
                            type="range"
                            min={0.002}
                            max={0.04}
                            step={0.002}
                            aria-label="Fog Amount"
                            value={scene.fogDensity ?? 0.012}
                            onChange={(e) =>
                              updateActiveScene(
                                (sc) => ({ ...sc, fogEnabled: true, fogDensity: Number(e.target.value) }),
                                false,
                              )
                            }
                            className="w-full accent-amber-500"
                          />
                        </label>

                        <label className="block space-y-1">
                          <div className="flex justify-between">
                            <span className="text-slate-500">Shadow Softness</span>
                            <span className="tabular-nums font-medium">
                              {(scene.shadowSoftness ?? 2.5).toFixed(1)}
                            </span>
                          </div>
                          <input
                            type="range"
                            min={0.5}
                            max={6}
                            step={0.5}
                            aria-label="Shadow Softness"
                            value={scene.shadowSoftness ?? 2.5}
                            onChange={(e) =>
                              updateActiveScene((sc) => ({ ...sc, shadowSoftness: Number(e.target.value) }), false)
                            }
                            className="w-full accent-amber-500"
                          />
                        </label>
                      </div>
                    )}

                    <label className="flex items-center justify-between">
                      <span>Camera Shake on Hit</span>
                      <input
                        type="checkbox"
                        checked={project.cameraShake}
                        onChange={(e) => onUpdateProject((p) => ({ ...p, cameraShake: e.target.checked }))}
                        className="accent-amber-500"
                      />
                    </label>
                  </div>

                  {/* Pro Mode Graphics & Post-Processing Controls */}
                  {editorMode === "pro" && (
                    <div
                      data-testid="pro-graphics-panel"
                      className="space-y-3 pt-2 border-t border-slate-200 dark:border-slate-800"
                    >
                      <div className="font-semibold text-amber-500 flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5" />
                        Pro Graphics & Post-FX
                      </div>

                      {project.dimension === "3d" ? (
                        <>
                          <div className="space-y-1.5">
                            <div className="text-slate-500 font-semibold">3D Post-Processing</div>
                            {(
                              [
                                ["bloom", "HDR Bloom Glow"],
                                ["ssao", "SSAO Contact Shadows"],
                                ["dof", "Subtle Depth of Field"],
                                ["volumetricRays", "Volumetric Sun Shafts"],
                                ["ao", "Ambient Occlusion Boost"],
                                ["colorGrading", "ACES Filmic LUT"],
                                ["vignette", "Cinema Vignette"],
                                ["fxaa", "FXAA Anti-Aliasing"],
                                ["outlines", "Character Cartoon Outlines"],
                              ] as const
                            ).map(([k, label]) => (
                              <label key={k} className="flex items-center justify-between">
                                <span>{label}</span>
                                <input
                                  type="checkbox"
                                  checked={Boolean(postFx[k])}
                                  onChange={(e) =>
                                    updateActiveScene((sc) => ({
                                      ...sc,
                                      postProcessing: { ...postFx, [k]: e.target.checked },
                                    }))
                                  }
                                  className="accent-amber-500"
                                />
                              </label>
                            ))}

                            <label className="block space-y-1 pt-1">
                              <span className="text-slate-500">Color Grade LUT Preset</span>
                              <select
                                aria-label="Color Grade Preset"
                                value={postFx.colorGradePreset ?? "cinematic"}
                                onChange={(e) =>
                                  updateActiveScene((sc) => ({
                                    ...sc,
                                    postProcessing: {
                                      ...postFx,
                                      colorGradePreset: e.target.value as ColorGradePreset,
                                    },
                                  }))
                                }
                                className="w-full px-2 py-1.5 rounded bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                              >
                                <option value="cinematic">Cinematic (Balanced Filmic)</option>
                                <option value="vivid">Vivid (Rich &amp; Bright)</option>
                                <option value="moody">Moody (Cool Contrast)</option>
                                <option value="retro">Retro (Warm Nostalgic)</option>
                              </select>
                            </label>

                            {postFx.bloom && (
                              <label className="block space-y-1 pt-1">
                                <div className="flex justify-between">
                                  <span className="text-slate-500">Bloom Strength</span>
                                  <span className="tabular-nums">{postFx.bloomStrength.toFixed(2)}</span>
                                </div>
                                <input
                                  type="range"
                                  min={0.05}
                                  max={1.2}
                                  step={0.05}
                                  value={postFx.bloomStrength}
                                  onChange={(e) =>
                                    updateActiveScene((sc) => ({
                                      ...sc,
                                      postProcessing: { ...postFx, bloomStrength: Number(e.target.value) },
                                    }))
                                  }
                                  className="w-full accent-amber-500"
                                />
                              </label>
                            )}
                          </div>
                        </>
                      ) : (
                        <div className="space-y-1.5">
                          <div className="text-slate-500 font-semibold">2D Render Pipeline</div>
                          <label className="flex items-center justify-between">
                            <span>Parallax Backgrounds</span>
                            <input
                              type="checkbox"
                              checked={scene.parallaxEnabled !== false}
                              onChange={(e) =>
                                updateActiveScene((sc) => ({ ...sc, parallaxEnabled: e.target.checked }))
                              }
                              className="accent-amber-500"
                            />
                          </label>
                          <label className="flex items-center justify-between">
                            <span>2D Glow & Lighting</span>
                            <input
                              type="checkbox"
                              checked={scene.lighting2DEnabled !== false}
                              onChange={(e) =>
                                updateActiveScene((sc) => ({ ...sc, lighting2DEnabled: e.target.checked }))
                              }
                              className="accent-amber-500"
                            />
                          </label>
                          <label className="flex items-center justify-between">
                            <span>Pixel-Perfect Crisp Sprites</span>
                            <input
                              type="checkbox"
                              checked={!!scene.pixelArt2D}
                              onChange={(e) =>
                                updateActiveScene((sc) => ({ ...sc, pixelArt2D: e.target.checked }))
                              }
                              className="accent-amber-500"
                            />
                          </label>
                        </div>
                      )}

                      {/* Performance & Engine Tuning */}
                      <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                        <div className="text-slate-500 font-semibold">Performance Tuning</div>
                        <label className="block space-y-1">
                          <div className="flex justify-between">
                            <span className="text-slate-500">Resolution Scale</span>
                            <span className="tabular-nums">{Math.round((settings.resolutionScale ?? 1) * 100)}%</span>
                          </div>
                          <input
                            type="range"
                            min={0.6}
                            max={1}
                            step={0.05}
                            aria-label="Resolution Scale"
                            value={settings.resolutionScale ?? 1}
                            onChange={(e) => onUpdateSettings({ resolutionScale: Number(e.target.value) })}
                            className="w-full accent-amber-500"
                          />
                        </label>
                        <label className="flex items-center justify-between">
                          <span>Shadows</span>
                          <input
                            type="checkbox"
                            checked={settings.shadowsEnabled !== false}
                            onChange={(e) => onUpdateSettings({ shadowsEnabled: e.target.checked })}
                            className="accent-amber-500"
                          />
                        </label>
                        <label className="flex items-center justify-between">
                          <span>Particles &amp; Weather</span>
                          <input
                            type="checkbox"
                            checked={settings.particlesEnabled !== false}
                            onChange={(e) => onUpdateSettings({ particlesEnabled: e.target.checked })}
                            className="accent-amber-500"
                          />
                        </label>
                        <label className="flex items-center justify-between">
                          <span>FPS Cap</span>
                          <select
                            value={settings.fpsCap ?? 60}
                            onChange={(e) =>
                              onUpdateSettings({ fpsCap: Number(e.target.value) as 30 | 60 | 120 })
                            }
                            className="px-2 py-1 rounded bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                          >
                            <option value={30}>30 FPS</option>
                            <option value={60}>60 FPS</option>
                            <option value={120}>120 FPS</option>
                          </select>
                        </label>
                        <label className="flex items-center justify-between">
                          <span>Auto-Lower Quality if Slow</span>
                          <input
                            type="checkbox"
                            checked={settings.autoDowngradeFps !== false}
                            onChange={(e) => onUpdateSettings({ autoDowngradeFps: e.target.checked })}
                            className="accent-amber-500"
                          />
                        </label>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </aside>
        )}

        {/* Restore Right Inspector Strip when undocked */}
        {!rightDocked && (
          <div className="hidden lg:flex flex-col items-center py-2 px-1 border-l border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111621]">
            <button
              type="button"
              onClick={() => setRightDocked(true)}
              title="Dock Inspector Panel"
              aria-label="Show Inspector Panel"
              className="p-1.5 rounded-lg text-slate-500 hover:text-amber-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <PanelRightOpen className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {/* Bottom Drag Resizer */}
      {!bottomCollapsed && (
        <div
          role="separator"
          aria-orientation="horizontal"
          title="Drag to resize bottom dock"
          onPointerDown={(e) => startResize("bottom", e)}
          className="h-1 cursor-row-resize hover:bg-amber-500/60 active:bg-amber-500 transition-colors shrink-0"
        />
      )}

      {/* 4. Bottom Dock: Asset Browser, Characters, When/Then Logic, Story, Console, JS Script */}
      <BottomLogicDock
        scene={scene}
        paletteItems={paletteItems}
        customCharacters={customCharacters}
        editorMode={editorMode}
        isPlaying={isPlaying}
        aiAvailable={aiAvailable}
        aiEnabled={settings.aiEnabled}
        consoleLogs={consoleLogs}
        height={bottomHeight}
        collapsed={bottomCollapsed}
        activeTab={bottomTab}
        activeMusicTrack={project.musicTrack ?? "happy_quest"}
        activeBackdropTheme={scene.backdropTheme ?? "default"}
        favoriteAssetIds={favoriteAssetIds}
        recentAssetIds={recentAssetIds}
        onToggleFavoriteAsset={onToggleFavoriteAsset}
        onTabChange={setBottomTab}
        onToggleCollapse={() => setBottomCollapsed((c) => !c)}
        onAddFromPalette={(id) => onAddFromPalette(id)}
        onAddCharacterToScene={(char) => onAddCharacterToScene?.(char)}
        onOpenCreateCharacter={() =>
          setCharacterEditorTarget({
            mode: "new",
            name: "My New Hero",
            color: "#38bdf8",
            costumes: [{ id: "costume1", name: "costume1", kind: "svg" }],
            activeCostumeIndex: 0,
          })
        }
        onOpenImportCharacter={() => setShowImportCharacterModal(true)}
        onEditCustomCharacter={(char) =>
          setCharacterEditorTarget({
            mode: "my-character",
            characterId: char.id,
            name: char.name,
            color: char.color,
            costumes: char.costumes,
            activeCostumeIndex: 0,
            character3D: char.character3D,
          })
        }
        onDeleteCustomCharacter={(id) => void onDeleteCustomCharacter?.(id)}
        onClearConsole={onClearConsole}
        onUpdateRules={(rules) => updateActiveScene((sc) => ({ ...sc, rules }))}
        onUpdateDialogues={(dialogues) => updateActiveScene((sc) => ({ ...sc, dialogues }))}
        onUpdateScript={(customScript) => updateActiveScene((sc) => ({ ...sc, customScript }), false)}
        onAiWriteStory={onAiWriteStory}
      />

      {/* Costume / Character Paint Editor Modal */}
      {characterEditorTarget && (
        <CharacterEditorModal
          target={characterEditorTarget}
          onClose={() => setCharacterEditorTarget(null)}
          onApplyToObject={(objectId, nextName, nextCostumes, nextIdx) => {
            handleUpdateObject(objectId, {
              name: nextName,
              costumes: nextCostumes,
              activeCostumeIndex: nextIdx,
            });
          }}
          onSaveToMyCharacters={async (record) => {
            await onSaveCustomCharacter?.(record);
          }}
          onAddNewToScene={(record) => {
            onAddCharacterToScene?.(record);
          }}
        />
      )}

      {/* Import 2D Sprite / 3D Model Modal */}
      {showImportCharacterModal && (
        <CharacterImportDropzone
          onClose={() => setShowImportCharacterModal(false)}
          onImported={(charRecord, addToScene) => {
            if (addToScene) onAddCharacterToScene?.(charRecord);
            onNotify(`Imported "${charRecord.name}" to My Characters`);
          }}
        />
      )}
    </div>
  );
};
