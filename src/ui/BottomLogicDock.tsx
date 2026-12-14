import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Bookmark,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Clock,
  Code2,
  FolderOpen,
  LayoutGrid,
  Layers,
  List as ListIcon,
  MessageSquare,
  Paintbrush,
  PanelLeft,
  Plus,
  Search,
  Sparkles,
  Star,
  Terminal,
  Trash2,
  Upload,
  Users,
  Volume2,
  Wand2,
  X,
  Zap,
} from "lucide-react";
import {
  AssetGenre,
  AssetTheme,
  AssetUsedFor,
  BackdropThemeId,
  CharacterCategory,
  ConsoleEntry,
  CustomCharacterRecord,
  DialogueNode,
  EditorExperienceMode,
  GameScene,
  MusicLoopId,
  ParticleStyle,
  SoundPresetId,
  ThenAction,
  WhenThenRule,
  WhenTrigger,
} from "../types/game";
import { PaletteItem, uid } from "../templates/presets";
import {
  ASSET_CATEGORIES,
  AssetCategoryId,
  EXPANDED_ASSET_CATALOG,
  ExpandedAssetItem,
} from "../assets/assetCatalog";
import {
  ASSET_COLLECTIONS,
  AssetSortMode,
  SmartSearchOptions,
  buildSubCategoryTree,
  getContextSuggestions,
  getSimilarAndCompanionAssets,
  smartSearchAssets,
} from "../assets/assetSmartSearch";
import type { WorkerSearchResponse } from "../assets/assetSearchWorker";
import { AssetThumbnail } from "../assets/AssetThumbnail";
import {
  loadAssetFavorites,
  loadAssetRecents,
  recordRecentId,
  saveAssetFavorites,
  saveAssetRecents,
  toggleFavoriteId,
} from "../assets/assetPrefsStore";
import { audioEngine } from "../engine/audio";
import {
  CHARACTER_CATEGORIES,
  CHARACTER_LIBRARY,
  CharacterPreset,
} from "../characters/libraryData";
import { CharacterThumbnail } from "../characters/CharacterThumbnail";

export type BottomDockTab = "assets" | "characters" | "rules" | "story" | "console" | "advanced";

interface BottomLogicDockProps {
  scene: GameScene;
  paletteItems: PaletteItem[];
  customCharacters?: CustomCharacterRecord[];
  editorMode: EditorExperienceMode;
  isPlaying: boolean;
  aiAvailable: boolean;
  aiEnabled: boolean;
  consoleLogs: ConsoleEntry[];
  height?: number;
  collapsed?: boolean;
  activeTab?: BottomDockTab;
  activeMusicTrack?: MusicLoopId;
  activeBackdropTheme?: BackdropThemeId;
  favoriteAssetIds?: string[];
  recentAssetIds?: string[];
  onToggleFavoriteAsset?: (assetId: string) => void;
  onTabChange?: (tab: BottomDockTab) => void;
  onToggleCollapse?: () => void;
  onAddFromPalette: (paletteId: string) => void;
  onAddCharacterToScene?: (character: CharacterPreset | CustomCharacterRecord) => void;
  onOpenCreateCharacter?: () => void;
  onOpenImportCharacter?: () => void;
  onEditCustomCharacter?: (character: CustomCharacterRecord) => void;
  onDeleteCustomCharacter?: (characterId: string) => void;
  onClearConsole: () => void;
  onUpdateRules: (rules: WhenThenRule[]) => void;
  onUpdateDialogues: (dialogues: DialogueNode[]) => void;
  onUpdateScript: (script: string) => void;
  onAiWriteStory: (theme: string) => Promise<void>;
}

const WHEN_OPTIONS: Array<{ value: WhenTrigger; label: string }> = [
  { value: "key_space", label: "Player presses Space" },
  { value: "key_e", label: "Player presses E" },
  { value: "touch_coin", label: "Player touches Coin" },
  { value: "touch_enemy", label: "Player touches Enemy" },
  { value: "touch_obstacle", label: "Player touches Obstacle" },
  { value: "touch_goal", label: "Player touches Goal" },
  { value: "health_zero", label: "Health reaches 0" },
  { value: "timer_zero", label: "Timer reaches 0" },
  { value: "score_target", label: "Score reaches target" },
  { value: "every_2s", label: "Every 2 seconds" },
];

const THEN_OPTIONS: Array<{ value: ThenAction; label: string }> = [
  { value: "jump", label: "Jump" },
  { value: "add_score_remove", label: "Add 1 score & remove Coin" },
  { value: "take_damage", label: "Lose 1 health" },
  { value: "heal", label: "Restore 1 health" },
  { value: "shoot", label: "Shoot projectile" },
  { value: "next_scene", label: "Go to next level / Win" },
  { value: "win_game", label: "Show Victory screen" },
  { value: "game_over", label: "Show Game Over" },
  { value: "show_dialogue", label: "Show dialogue box" },
  { value: "switch_costume", label: "Switch costume to..." },
  { value: "play_sound", label: "Play sound only" },
  { value: "spawn_particles", label: "Burst particles only" },
];

export const BottomLogicDock: React.FC<BottomLogicDockProps> = ({
  scene,
  paletteItems,
  customCharacters = [],
  editorMode,
  isPlaying,
  aiAvailable,
  aiEnabled,
  consoleLogs,
  height = 196,
  collapsed: controlledCollapsed,
  activeTab: controlledTab,
  activeMusicTrack,
  activeBackdropTheme,
  favoriteAssetIds: controlledFavorites,
  recentAssetIds: controlledRecents,
  onToggleFavoriteAsset,
  onTabChange,
  onToggleCollapse,
  onAddFromPalette,
  onAddCharacterToScene,
  onOpenCreateCharacter,
  onOpenImportCharacter,
  onEditCustomCharacter,
  onDeleteCustomCharacter,
  onClearConsole,
  onUpdateRules,
  onUpdateDialogues,
  onUpdateScript,
  onAiWriteStory,
}) => {
  const [internalCollapsed, setInternalCollapsed] = useState(false);
  const [internalTab, setInternalTab] = useState<BottomDockTab>("assets");
  const [assetQuery, setAssetQuery] = useState("");
  const [assetCategory, setAssetCategory] = useState<"all" | "favorites" | "recent" | "action_pack" | AssetCategoryId>("all");
  const [assetSubCategory, setAssetSubCategory] = useState<string | null>(null);
  const [assetCollectionId, setAssetCollectionId] = useState<string | null>(null);
  const [dimensionFilter, setDimensionFilter] = useState<"all" | "2d" | "3d">("all");
  const [themeFilter, setThemeFilter] = useState<"all" | AssetTheme>("all");
  const [genreFilter, setGenreFilter] = useState<"all" | AssetGenre>("all");
  const [usedForFilter, setUsedForFilter] = useState<"all" | AssetUsedFor>("all");
  const [sortBy, setSortBy] = useState<AssetSortMode>("popular");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [thumbSize, setThumbSize] = useState<number>(40);
  const [showSidebarTree, setShowSidebarTree] = useState<boolean>(true);
  const [expandedCatTree, setExpandedCatTree] = useState<AssetCategoryId | null>("characters_enemies");
  const [inspectAsset, setInspectAsset] = useState<ExpandedAssetItem | null>(null);
  const [assetVisibleLimit, setAssetVisibleLimit] = useState<number>(48);
  const [internalFavorites, setInternalFavorites] = useState<string[]>(() => loadAssetFavorites());
  const [internalRecents, setInternalRecents] = useState<string[]>(() => loadAssetRecents());
  const [charQuery, setCharQuery] = useState("");
  const [charCategory, setCharCategory] = useState<"all" | CharacterCategory | "my">("all");
  const [logFilter, setLogFilter] = useState<"all" | "info" | "warn" | "error">("all");
  const [storyTheme, setStoryTheme] = useState("");
  const [storyLoading, setStoryLoading] = useState(false);
  const [workerFilteredIds, setWorkerFilteredIds] = useState<string[] | null>(null);
  const searchWorkerRef = useRef<Worker | null>(null);
  const searchReqIdRef = useRef(0);

  const collapsed = controlledCollapsed ?? internalCollapsed;
  const tab = controlledTab ?? internalTab;
  const favoriteIds = controlledFavorites ?? internalFavorites;
  const recentIds = controlledRecents ?? internalRecents;

  const setTab = (next: BottomDockTab) => {
    if (onTabChange) onTabChange(next);
    else setInternalTab(next);
    if (collapsed && onToggleCollapse) onToggleCollapse();
    else if (collapsed) setInternalCollapsed(false);
  };

  const toggleCollapse = () => {
    if (onToggleCollapse) onToggleCollapse();
    else setInternalCollapsed((c) => !c);
  };

  const showAi = aiAvailable && aiEnabled;

  const visibleCatalog = useMemo<ExpandedAssetItem[]>(() => {
    const allowedIds = new Set(paletteItems.map((p) => p.id));
    if (allowedIds.size === 0) return EXPANDED_ASSET_CATALOG;
    return EXPANDED_ASSET_CATALOG.filter((entry) => allowedIds.has(entry.id));
  }, [paletteItems]);

  const catalogById = useMemo(
    () => new Map(visibleCatalog.map((item) => [item.id, item])),
    [visibleCatalog],
  );

  const subCategoryTree = useMemo(() => buildSubCategoryTree(visibleCatalog), [visibleCatalog]);

  const favoriteSet = useMemo(() => new Set(favoriteIds), [favoriteIds]);
  const visibleFavoritesCount = useMemo(
    () => visibleCatalog.filter((item) => favoriteSet.has(item.id)).length,
    [visibleCatalog, favoriteSet],
  );
  const visibleRecentsCount = useMemo(() => {
    const visIds = new Set(visibleCatalog.map((item) => item.id));
    return recentIds.filter((id) => visIds.has(id)).length;
  }, [visibleCatalog, recentIds]);

  const actionPackCount = useMemo(
    () => visibleCatalog.filter((item) => Boolean(item.isActionPack)).length,
    [visibleCatalog],
  );

  const searchOptions: SmartSearchOptions = useMemo(
    () => ({
      category: assetCategory,
      subCategory: assetSubCategory,
      query: assetQuery,
      dimensionFilter,
      themeFilter,
      genreFilter,
      usedForFilter,
      collectionId: assetCollectionId,
      sortBy,
      favoriteIds,
      recentIds,
    }),
    [
      assetCategory,
      assetSubCategory,
      assetQuery,
      dimensionFilter,
      themeFilter,
      genreFilter,
      usedForFilter,
      assetCollectionId,
      sortBy,
      favoriteIds,
      recentIds,
    ],
  );

  // Offload natural-language smart search to Web Worker when available, with sync fallback
  useEffect(() => {
    if (typeof Worker === "undefined") {
      setWorkerFilteredIds(null);
      return;
    }
    try {
      const worker = new Worker(new URL("../assets/assetSearchWorker.ts", import.meta.url), {
        type: "module",
      });
      worker.onmessage = (ev: MessageEvent<WorkerSearchResponse>) => {
        if (ev.data.requestId === searchReqIdRef.current) {
          setWorkerFilteredIds(ev.data.matchedIds);
        }
      };
      searchWorkerRef.current = worker;
      return () => {
        worker.terminate();
        searchWorkerRef.current = null;
      };
    } catch {
      searchWorkerRef.current = null;
    }
  }, []);

  useEffect(() => {
    const worker = searchWorkerRef.current;
    if (!worker) {
      setWorkerFilteredIds(null);
      return;
    }
    const reqId = ++searchReqIdRef.current;
    worker.postMessage({
      requestId: reqId,
      allowedIds: visibleCatalog.map((v) => v.id),
      options: searchOptions,
    });
  }, [visibleCatalog, searchOptions]);

  const syncFilteredAssets = useMemo(
    () => smartSearchAssets(visibleCatalog, searchOptions),
    [visibleCatalog, searchOptions],
  );

  const filteredAssets = useMemo(() => {
    if (!workerFilteredIds) return syncFilteredAssets;
    const mapped = workerFilteredIds
      .map((id) => catalogById.get(id))
      .filter((x): x is ExpandedAssetItem => Boolean(x));
    return mapped.length === 0 && syncFilteredAssets.length > 0 ? syncFilteredAssets : mapped;
  }, [workerFilteredIds, catalogById, syncFilteredAssets]);

  const contextSuggestions = useMemo(
    () => getContextSuggestions(scene.objects, visibleCatalog),
    [scene.objects, visibleCatalog],
  );

  const inspectRelations = useMemo(
    () => (inspectAsset ? getSimilarAndCompanionAssets(inspectAsset, visibleCatalog) : null),
    [inspectAsset, visibleCatalog],
  );

  const renderedAssets = useMemo(
    () => filteredAssets.slice(0, assetVisibleLimit),
    [filteredAssets, assetVisibleLimit],
  );

  const handleToggleFavorite = (assetId: string) => {
    if (onToggleFavoriteAsset) {
      onToggleFavoriteAsset(assetId);
    } else {
      setInternalFavorites((prev) => saveAssetFavorites(toggleFavoriteId(prev, assetId)));
    }
  };

  const handlePickAsset = (item: ExpandedAssetItem) => {
    if (!controlledRecents) {
      setInternalRecents((prev) => saveAssetRecents(recordRecentId(prev, item.id)));
    }
    onAddFromPalette(item.id);
  };

  const handlePreviewAudio = (item: ExpandedAssetItem) => {
    if (item.actionType === "sound" && item.soundPreset) {
      audioEngine.playPreset(item.soundPreset);
    } else if (item.actionType === "music" && item.musicTrack) {
      audioEngine.previewMusicLoop(item.musicTrack, 2400);
    }
  };

  const filteredLogs = consoleLogs.filter((entry) => {
    if (logFilter === "all") return true;
    if (logFilter === "info") return entry.level === "info" || entry.level === "tip";
    return entry.level === logFilter;
  });

  const addRule = () => {
    const newRule: WhenThenRule = {
      id: uid("rule"),
      enabled: true,
      when: "key_e",
      then: "shoot",
      sound: "shoot",
      particles: "sparkles",
    };
    onUpdateRules([...scene.rules, newRule]);
  };

  const updateRule = (id: string, patch: Partial<WhenThenRule>) => {
    onUpdateRules(scene.rules.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  };

  const removeRule = (id: string) => {
    onUpdateRules(scene.rules.filter((r) => r.id !== id));
  };

  const addDialogue = () => {
    const d: DialogueNode = {
      id: uid("dlg"),
      speaker: "Guide",
      text: "Welcome! Collect the coins and reach the green flag.",
      trigger: "on_start",
    };
    onUpdateDialogues([...scene.dialogues, d]);
  };

  const handleStoryAi = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!storyTheme.trim() || storyLoading) return;
    setStoryLoading(true);
    try {
      await onAiWriteStory(storyTheme.trim());
      setStoryTheme("");
    } finally {
      setStoryLoading(false);
    }
  };

  const tabClass = (t: BottomDockTab) =>
    `inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
      tab === t && !collapsed
        ? "bg-amber-500/15 text-amber-600 dark:text-amber-400"
        : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
    }`;

  return (
    <section
      data-testid="bottom-dock"
      className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111621] flex flex-col shrink-0"
    >
      {/* Header Strip */}
      <div className="flex items-center justify-between px-3 py-1.5 border-b border-slate-200 dark:border-slate-800 gap-2 overflow-x-auto">
        <div className="flex items-center gap-1">
          <button
            type="button"
            title="Browse characters, world props, and lights to drag into your scene"
            onClick={() => setTab("assets")}
            className={tabClass("assets")}
          >
            <FolderOpen className="w-3.5 h-3.5" />
            Asset Browser ({visibleCatalog.length})
          </button>
          <button
            type="button"
            data-testid="characters-tab-btn"
            title="Browse 35+ original 2D/3D characters, paint costumes, or import sprites & 3D models"
            onClick={() => setTab("characters")}
            className={tabClass("characters")}
          >
            <Users className="w-3.5 h-3.5" />
            Characters ({CHARACTER_LIBRARY.length + customCharacters.length})
          </button>
          <button
            type="button"
            title="Visual When / Then game rules (no coding required)"
            onClick={() => setTab("rules")}
            className={tabClass("rules")}
          >
            <Zap className="w-3.5 h-3.5" />
            When / Then Logic ({scene.rules.length})
          </button>
          <button
            type="button"
            title="Create opening cutscenes and character dialogue"
            onClick={() => setTab("story")}
            className={tabClass("story")}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            Story ({scene.dialogues.length})
          </button>
          <button
            type="button"
            title="View build logs, runtime messages, and helpful tips"
            onClick={() => setTab("console")}
            className={tabClass("console")}
          >
            <Terminal className="w-3.5 h-3.5" />
            Console ({consoleLogs.length})
          </button>
          {editorMode === "pro" && (
            <button
              type="button"
              title="Pro Mode: Optional JavaScript frame hook"
              onClick={() => setTab("advanced")}
              className={tabClass("advanced")}
            >
              <Code2 className="w-3.5 h-3.5" />
              Script (JS)
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {tab === "rules" && !collapsed && (
            <button
              type="button"
              data-testid="add-rule-btn"
              onClick={addRule}
              title="Add a new When / Then behavior rule"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-amber-500 text-slate-950 text-xs font-semibold hover:bg-amber-400"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Rule
            </button>
          )}
          {tab === "story" && !collapsed && (
            <button
              type="button"
              onClick={addDialogue}
              title="Add a new dialogue message"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-amber-500 text-slate-950 text-xs font-semibold hover:bg-amber-400"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Dialogue
            </button>
          )}
          {tab === "console" && !collapsed && consoleLogs.length > 0 && (
            <button
              type="button"
              onClick={onClearConsole}
              title="Clear all console messages"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Clear
            </button>
          )}
          <button
            type="button"
            onClick={toggleCollapse}
            title={collapsed ? "Expand bottom dock" : "Collapse bottom dock"}
            aria-label={collapsed ? "Expand bottom dock" : "Collapse bottom dock"}
            className="p-1.5 rounded-md text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            {collapsed ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Panel Body */}
      {!collapsed && (
        <div
          className="overflow-y-auto px-4 py-2.5"
          style={{ height: `${height}px` }}
        >
          {tab === "assets" && (
            <div data-testid="asset-browser-panel" className="space-y-2">
              {/* Top Bar: Category Tabs + Smart "What do you want to make?" Search */}
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2">
                <div
                  className="flex items-center gap-1 overflow-x-auto min-w-0 flex-1 pb-0.5"
                  role="tablist"
                  aria-label="Asset categories"
                >
                  <button
                    type="button"
                    onClick={() => setShowSidebarTree((v) => !v)}
                    title={showSidebarTree ? "Hide sub-category sidebar" : "Show sub-category sidebar"}
                    className={`hidden md:inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium shrink-0 ${
                      showSidebarTree
                        ? "bg-slate-200 dark:bg-slate-700 text-slate-900 dark:text-white"
                        : "bg-slate-100 dark:bg-slate-800 text-slate-500"
                    }`}
                  >
                    <PanelLeft className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    data-testid="asset-cat-all"
                    onClick={() => {
                      setAssetCategory("all");
                      setAssetSubCategory(null);
                      setAssetCollectionId(null);
                      setAssetVisibleLimit(48);
                    }}
                    title="Show all assets"
                    className={`px-2 py-1 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                      assetCategory === "all" && !assetSubCategory && !assetCollectionId
                        ? "bg-amber-500 text-slate-950 font-semibold"
                        : "bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                    }`}
                  >
                    All ({visibleCatalog.length})
                  </button>
                  <button
                    type="button"
                    data-testid="asset-cat-action_pack"
                    onClick={() => {
                      setAssetCategory("action_pack");
                      setAssetSubCategory(null);
                      setAssetCollectionId(null);
                      setAssetVisibleLimit(48);
                    }}
                    title="Filter Retro Pixel-Art Action Pack assets"
                    className={`px-2 py-1 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                      assetCategory === "action_pack"
                        ? "bg-orange-500 text-slate-950 font-semibold"
                        : "bg-orange-500/10 text-orange-600 dark:text-orange-400 border border-orange-500/30 hover:bg-orange-500/20"
                    }`}
                  >
                    Action Pack ({actionPackCount})
                  </button>
                  <button
                    type="button"
                    data-testid="asset-cat-favorites"
                    onClick={() => {
                      setAssetCategory("favorites");
                      setAssetSubCategory(null);
                      setAssetCollectionId(null);
                      setAssetVisibleLimit(48);
                    }}
                    title="Show starred favorite assets"
                    className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                      assetCategory === "favorites"
                        ? "bg-amber-500 text-slate-950 font-semibold"
                        : "bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                    }`}
                  >
                    <Star className="w-3 h-3" />
                    Favorites ({visibleFavoritesCount})
                  </button>
                  <button
                    type="button"
                    data-testid="asset-cat-recent"
                    onClick={() => {
                      setAssetCategory("recent");
                      setAssetSubCategory(null);
                      setAssetCollectionId(null);
                      setAssetVisibleLimit(48);
                    }}
                    title="Show recently added or used assets"
                    className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                      assetCategory === "recent"
                        ? "bg-amber-500 text-slate-950 font-semibold"
                        : "bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                    }`}
                  >
                    <Clock className="w-3 h-3" />
                    Recent ({visibleRecentsCount})
                  </button>
                  {ASSET_CATEGORIES.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      data-testid={`asset-cat-${cat.id}`}
                      onClick={() => {
                        setAssetCategory(cat.id);
                        setExpandedCatTree(cat.id);
                        setAssetSubCategory(null);
                        setAssetCollectionId(null);
                        setAssetVisibleLimit(48);
                      }}
                      title={`Filter assets: ${cat.label}`}
                      className={`px-2 py-1 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                        assetCategory === cat.id && !assetSubCategory
                          ? "bg-amber-500 text-slate-950 font-semibold"
                          : "bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                      }`}
                    >
                      {cat.shortLabel}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums hidden xl:inline">
                    {renderedAssets.length}/{filteredAssets.length}
                  </span>
                  <div className="relative w-full sm:w-64">
                    <Search className="w-3.5 h-3.5 text-amber-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      data-testid="asset-search-input"
                      value={assetQuery}
                      onChange={(e) => {
                        setAssetQuery(e.target.value);
                        setAssetVisibleLimit(48);
                      }}
                      placeholder="What do you want to make? (e.g. castle, boss)"
                      aria-label="Search assets"
                      className="w-full pl-8 pr-7 py-1 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs focus:outline-none focus:border-amber-500"
                    />
                    {assetQuery && (
                      <button
                        type="button"
                        aria-label="Clear asset search"
                        onClick={() => setAssetQuery("")}
                        className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Smart Filter Controls + Starter Collections + Layout Toggles */}
              <div className="flex flex-wrap items-center justify-between gap-1.5 text-[11px] pb-1 border-b border-slate-200/70 dark:border-slate-800/80">
                <div className="flex flex-wrap items-center gap-1.5">
                  <select
                    aria-label="Filter by Theme"
                    value={themeFilter}
                    onChange={(e) => {
                      setThemeFilter(e.target.value as "all" | AssetTheme);
                      setAssetVisibleLimit(48);
                    }}
                    className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                  >
                    <option value="all">Theme: All</option>
                    <option value="medieval">Medieval</option>
                    <option value="fantasy">Fantasy</option>
                    <option value="scifi">Sci-Fi</option>
                    <option value="nature">Nature</option>
                    <option value="desert">Desert</option>
                    <option value="snow">Snow</option>
                    <option value="dungeon">Dungeon</option>
                    <option value="urban">Urban</option>
                    <option value="retro">Retro</option>
                  </select>
                  <select
                    aria-label="Filter by Genre"
                    value={genreFilter}
                    onChange={(e) => {
                      setGenreFilter(e.target.value as "all" | AssetGenre);
                      setAssetVisibleLimit(48);
                    }}
                    className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                  >
                    <option value="all">Genre: All</option>
                    <option value="platformer">Platformer</option>
                    <option value="action">Action</option>
                    <option value="rpg">RPG</option>
                    <option value="racing">Racing</option>
                    <option value="puzzle">Puzzle</option>
                    <option value="scifi">Sci-Fi</option>
                  </select>
                  <select
                    aria-label="Filter by Use"
                    value={usedForFilter}
                    onChange={(e) => {
                      setUsedForFilter(e.target.value as "all" | AssetUsedFor);
                      setAssetVisibleLimit(48);
                    }}
                    className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                  >
                    <option value="all">Use: All</option>
                    <option value="player">Players</option>
                    <option value="enemy">Enemies &amp; Bosses</option>
                    <option value="environment">World &amp; Props</option>
                    <option value="collectible">Collectibles</option>
                    <option value="fx">Lights &amp; FX</option>
                    <option value="audio">Audio</option>
                    <option value="ui">HUD</option>
                  </select>
                  <select
                    aria-label="Filter by Dimension"
                    value={dimensionFilter}
                    onChange={(e) => {
                      setDimensionFilter(e.target.value as "all" | "2d" | "3d");
                      setAssetVisibleLimit(48);
                    }}
                    className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                  >
                    <option value="all">2D + 3D</option>
                    <option value="2d">2D</option>
                    <option value="3d">3D</option>
                  </select>
                  <select
                    aria-label="Sort Assets"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as AssetSortMode)}
                    className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                  >
                    <option value="popular">Sort: Popular</option>
                    <option value="newest">Sort: Newest</option>
                    <option value="az">Sort: A-Z</option>
                  </select>

                  {/* Starter Collections strip */}
                  <div className="flex items-center gap-1 ml-1 overflow-x-auto">
                    <span className="text-slate-400 font-semibold">Kits:</span>
                    {ASSET_COLLECTIONS.map((col) => (
                      <button
                        key={col.id}
                        type="button"
                        title={col.subtitle}
                        onClick={() => {
                          setAssetCollectionId((cur) => (cur === col.id ? null : col.id));
                          setAssetCategory("all");
                          setAssetSubCategory(null);
                          setAssetVisibleLimit(48);
                        }}
                        className={`px-2 py-0.5 rounded border whitespace-nowrap transition-colors ${
                          assetCollectionId === col.id
                            ? "bg-amber-500 text-slate-950 border-amber-500 font-bold"
                            : "bg-slate-100/80 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-amber-500/60"
                        }`}
                      >
                        {col.title}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Right View & Size controls */}
                <div className="flex items-center gap-1.5 shrink-0">
                  <label className="hidden sm:inline-flex items-center gap-1 text-slate-400" title="Thumbnail Size">
                    <span>Size</span>
                    <input
                      type="range"
                      min={30}
                      max={56}
                      step={4}
                      value={thumbSize}
                      onChange={(e) => setThumbSize(Number(e.target.value))}
                      className="w-16 accent-amber-500"
                    />
                  </label>
                  <div className="inline-flex rounded bg-slate-100 dark:bg-slate-800 p-0.5">
                    <button
                      type="button"
                      onClick={() => setViewMode("grid")}
                      aria-label="Grid View"
                      className={`p-1 rounded ${
                        viewMode === "grid" ? "bg-amber-500 text-slate-950" : "text-slate-400"
                      }`}
                    >
                      <LayoutGrid className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode("list")}
                      aria-label="List View"
                      className={`p-1 rounded ${
                        viewMode === "list" ? "bg-amber-500 text-slate-950" : "text-slate-400"
                      }`}
                    >
                      <ListIcon className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Context Suggestions Ribbon */}
              {contextSuggestions.length > 0 && !assetQuery && assetCategory === "all" && !assetCollectionId && !assetSubCategory && (
                <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 text-[11px]">
                  <span className="inline-flex items-center gap-1 text-amber-500 font-semibold shrink-0">
                    <Sparkles className="w-3 h-3" />
                    Suggested for scene:
                  </span>
                  {contextSuggestions.map((sug) => (
                    <button
                      key={`sug-${sug.id}`}
                      type="button"
                      onClick={() => handlePickAsset(sug)}
                      disabled={isPlaying}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-500/10 border border-amber-500/30 hover:bg-amber-500/20 text-slate-700 dark:text-slate-200 whitespace-nowrap shrink-0"
                    >
                      <Plus className="w-2.5 h-2.5 text-amber-500" />
                      {sug.label}
                    </button>
                  ))}
                </div>
              )}

              {/* Split Body: Collapsible Category/Sub-Category Tree + Grid/List + Optional Similar Drawer */}
              <div className="flex gap-2.5 items-start">
                {showSidebarTree && (
                  <aside
                    data-testid="asset-sidebar-tree"
                    className="hidden md:flex flex-col w-48 shrink-0 rounded-xl bg-slate-50 dark:bg-[#0D121B] border border-slate-200 dark:border-slate-800 p-1.5 space-y-0.5 max-h-60 overflow-y-auto text-[11px]"
                  >
                    {ASSET_CATEGORIES.map((cat) => {
                      const subs = subCategoryTree[cat.id] ?? [];
                      const isExpanded = expandedCatTree === cat.id || assetCategory === cat.id;
                      return (
                        <div key={`tree-${cat.id}`}>
                          <button
                            type="button"
                            onClick={() => {
                              setExpandedCatTree((cur) => (cur === cat.id ? null : cat.id));
                              setAssetCategory(cat.id);
                              setAssetSubCategory(null);
                              setAssetCollectionId(null);
                              setAssetVisibleLimit(48);
                            }}
                            className={`w-full flex items-center justify-between px-2 py-1 rounded text-left font-semibold ${
                              assetCategory === cat.id && !assetSubCategory
                                ? "bg-amber-500/20 text-amber-500"
                                : "text-slate-700 dark:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-800/70"
                            }`}
                          >
                            <span className="truncate">{cat.shortLabel}</span>
                            <ChevronRight
                              className={`w-3 h-3 shrink-0 transition-transform ${
                                isExpanded ? "rotate-90" : ""
                              }`}
                            />
                          </button>
                          {isExpanded && subs.length > 0 && (
                            <div className="pl-2.5 space-y-0.5 mt-0.5">
                              {subs.map((s) => (
                                <button
                                  key={`sub-${cat.id}-${s.name}`}
                                  type="button"
                                  onClick={() => {
                                    setAssetCategory(cat.id);
                                    setAssetSubCategory(s.name);
                                    setAssetCollectionId(null);
                                    setAssetVisibleLimit(48);
                                  }}
                                  className={`w-full flex items-center justify-between px-1.5 py-0.5 rounded text-left ${
                                    assetSubCategory === s.name && assetCategory === cat.id
                                      ? "bg-amber-500 text-slate-950 font-bold"
                                      : "text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                                  }`}
                                >
                                  <span className="truncate">{s.name}</span>
                                  <span className="text-[10px] opacity-75 tabular-nums">{s.count}</span>
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </aside>
                )}

                <div className="flex-1 min-w-0">
                  {filteredAssets.length === 0 ? (
                    <div className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
                      {assetCategory === "favorites"
                        ? "No favorite assets yet. Click the star icon on any asset card to pin it here."
                        : assetCategory === "recent"
                          ? "No recently used assets yet. Click or drag an asset into your scene to see it here."
                          : "No matching assets found. Try clearing your search filter or switching categories."}
                    </div>
                  ) : (
                    <>
                      <div
                        role="list"
                        data-testid="asset-grid"
                        className={
                          viewMode === "list"
                            ? "grid grid-cols-1 md:grid-cols-2 gap-1.5"
                            : "grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-2"
                        }
                      >
                        {renderedAssets.map((item) => {
                          const isFav = favoriteSet.has(item.id);
                          const isActiveMusic =
                            item.actionType === "music" &&
                            (activeMusicTrack ?? "happy_quest") === item.musicTrack;
                          const isActiveBackdrop =
                            item.actionType === "backdrop" &&
                            (activeBackdropTheme ?? "default") === item.backdropTheme;
                          const isActivePreset = isActiveMusic || isActiveBackdrop;

                          return (
                            <div
                              key={item.id}
                              role="listitem"
                              data-testid={`asset-card-${item.id}`}
                              draggable={!isPlaying}
                              onDragStart={(e) => {
                                e.dataTransfer.setData("application/sparkforge-asset", item.id);
                                e.dataTransfer.effectAllowed = "copy";
                              }}
                              className={`rounded-xl bg-slate-50 dark:bg-[#171E2C] border transition-all duration-150 hover:-translate-y-0.5 hover:shadow-md flex items-stretch gap-1 p-1.5 ${
                                isActivePreset
                                  ? "border-amber-500 ring-1 ring-amber-500/40"
                                  : "border-slate-200 dark:border-slate-800 hover:border-amber-500/80"
                              } ${isPlaying ? "opacity-60" : ""}`}
                            >
                              <button
                                type="button"
                                data-testid={`add-asset-${item.id}`}
                                onClick={() => handlePickAsset(item)}
                                disabled={isPlaying}
                                title={`${item.label} — ${item.description} (${item.tags.join(", ")}). Click or drag into scene.`}
                                className="flex-1 min-w-0 flex items-center gap-2 text-left rounded-lg px-1 py-0.5 hover:bg-slate-200/50 dark:hover:bg-slate-800/60 disabled:pointer-events-none"
                              >
                                <div className="transition-transform duration-150 hover:scale-110 shrink-0">
                                  <AssetThumbnail item={item} size={viewMode === "list" ? 32 : thumbSize} />
                                </div>
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center gap-1.5">
                                    <span className="text-xs font-semibold truncate">{item.label}</span>
                                    {isActivePreset && (
                                      <span className="text-[10px] font-bold text-amber-500 shrink-0">Active</span>
                                    )}
                                  </div>
                                  <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                                    {item.description}
                                  </div>
                                  {viewMode === "grid" && (
                                    <div className="text-[10px] text-slate-400 dark:text-slate-500 truncate mt-0.5">
                                      {item.subCategory ? `${item.subCategory} · ` : ""}
                                      {item.tags.slice(0, 2).join(" · ")}
                                    </div>
                                  )}
                                </div>
                              </button>

                              <div className="flex flex-col items-center justify-between gap-0.5 shrink-0">
                                <button
                                  type="button"
                                  data-testid={`fav-asset-${item.id}`}
                                  onClick={() => handleToggleFavorite(item.id)}
                                  title={isFav ? "Remove from Favorites" : "Add to Favorites"}
                                  aria-label={isFav ? `Remove ${item.label} from favorites` : `Add ${item.label} to favorites`}
                                  aria-pressed={isFav}
                                  className={`p-1 rounded-md transition-colors ${
                                    isFav
                                      ? "text-amber-400 hover:bg-amber-500/15"
                                      : "text-slate-400 hover:text-amber-400 hover:bg-slate-200/60 dark:hover:bg-slate-800"
                                  }`}
                                >
                                  <Star className={`w-3.5 h-3.5 ${isFav ? "fill-amber-400" : ""}`} />
                                </button>

                                {(item.actionType === "sound" || item.actionType === "music") ? (
                                  <button
                                    type="button"
                                    data-testid={`preview-audio-${item.id}`}
                                    onClick={() => handlePreviewAudio(item)}
                                    title={`Preview ${item.label}`}
                                    aria-label={`Preview ${item.label}`}
                                    className="p-1 rounded-md text-slate-400 hover:text-amber-400 hover:bg-slate-200/60 dark:hover:bg-slate-800"
                                  >
                                    <Volume2 className="w-3.5 h-3.5" />
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => setInspectAsset((cur) => (cur?.id === item.id ? null : item))}
                                    title={`Similar & paired assets for ${item.label}`}
                                    aria-label={`Similar assets for ${item.label}`}
                                    className={`p-1 rounded-md transition-colors ${
                                      inspectAsset?.id === item.id
                                        ? "text-sky-400 bg-sky-500/15"
                                        : "text-slate-400 hover:text-sky-400 hover:bg-slate-200/60 dark:hover:bg-slate-800"
                                    }`}
                                  >
                                    <Layers className="w-3 h-3" />
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                      {renderedAssets.length < filteredAssets.length && (
                        <div className="pt-2 flex justify-center">
                          <button
                            type="button"
                            data-testid="load-more-assets-btn"
                            onClick={() => setAssetVisibleLimit((n) => n + 48)}
                            className="px-3.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-amber-500 hover:text-slate-950 text-xs font-semibold transition-colors"
                          >
                            Load more assets ({filteredAssets.length - renderedAssets.length} remaining)
                          </button>
                        </div>
                      )}
                    </>
                  )}
                </div>

                {/* Similar & Used With Drawer */}
                {inspectAsset && inspectRelations && (
                  <aside
                    data-testid="asset-similar-drawer"
                    className="hidden lg:flex flex-col w-60 shrink-0 rounded-xl bg-slate-50 dark:bg-[#0D121B] border border-sky-500/40 p-2.5 space-y-2 text-[11px] max-h-60 overflow-y-auto"
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-bold text-sky-400 truncate">{inspectAsset.label}</span>
                      <button
                        type="button"
                        onClick={() => setInspectAsset(null)}
                        aria-label="Close similar assets"
                        className="text-slate-400 hover:text-white"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    {inspectRelations.similar.length > 0 && (
                      <div className="space-y-1">
                        <div className="text-[10px] font-semibold uppercase text-slate-400">Similar Assets</div>
                        <div className="grid grid-cols-2 gap-1">
                          {inspectRelations.similar.map((rel) => (
                            <button
                              key={`sim-${rel.id}`}
                              type="button"
                              onClick={() => handlePickAsset(rel)}
                              className="p-1 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-amber-500 text-left truncate"
                              title={`Add ${rel.label}`}
                            >
                              + {rel.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                    {inspectRelations.usedWith.length > 0 && (
                      <div className="space-y-1">
                        <div className="text-[10px] font-semibold uppercase text-slate-400">Used With</div>
                        <div className="grid grid-cols-2 gap-1">
                          {inspectRelations.usedWith.map((rel) => (
                            <button
                              key={`pair-${rel.id}`}
                              type="button"
                              onClick={() => handlePickAsset(rel)}
                              className="p-1 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-amber-500 text-left truncate"
                              title={`Add ${rel.label}`}
                            >
                              + {rel.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </aside>
                )}
              </div>
            </div>
          )}

          {tab === "characters" && (
            <div data-testid="characters-library-panel" className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setCharCategory("all")}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                      charCategory === "all"
                        ? "bg-amber-500 text-slate-950 font-semibold"
                        : "bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                    }`}
                  >
                    All ({CHARACTER_LIBRARY.length + customCharacters.length})
                  </button>
                  {CHARACTER_CATEGORIES.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      data-testid={`char-cat-${cat.id}`}
                      onClick={() => setCharCategory(cat.id)}
                      className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                        charCategory === cat.id
                          ? "bg-amber-500 text-slate-950 font-semibold"
                          : "bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))}
                  <button
                    type="button"
                    data-testid="char-cat-my"
                    onClick={() => setCharCategory("my")}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                      charCategory === "my"
                        ? "bg-amber-500 text-slate-950 font-semibold"
                        : "bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                    }`}
                  >
                    <Bookmark className="w-3 h-3" />
                    My Characters ({customCharacters.length})
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <div className="relative w-44">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={charQuery}
                      onChange={(e) => setCharQuery(e.target.value)}
                      placeholder="Search characters..."
                      aria-label="Search characters"
                      className="w-full pl-8 pr-2.5 py-1 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs focus:outline-none focus:border-amber-500"
                    />
                  </div>
                  {onOpenCreateCharacter && (
                    <button
                      type="button"
                      data-testid="create-new-character-btn"
                      onClick={onOpenCreateCharacter}
                      disabled={isPlaying}
                      title="Open Costume/Character Editor to draw a brand new character"
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500 text-slate-950 text-xs font-bold hover:bg-amber-400 disabled:opacity-50"
                    >
                      <Paintbrush className="w-3.5 h-3.5" />
                      Create New Character
                    </button>
                  )}
                  {onOpenImportCharacter && (
                    <button
                      type="button"
                      data-testid="import-character-btn"
                      onClick={onOpenImportCharacter}
                      disabled={isPlaying}
                      title="Import PNG/JPG/SVG/GIF (2D) or GLB/GLTF/OBJ (3D) character"
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-xs font-semibold hover:border-amber-500 disabled:opacity-50"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      Import 2D / 3D
                    </button>
                  )}
                </div>
              </div>

              {(() => {
                const q = charQuery.trim().toLowerCase();
                const customList: Array<{ item: CustomCharacterRecord; isCustom: true }> =
                  charCategory === "all" || charCategory === "my"
                    ? customCharacters
                        .filter((c) => !q || c.name.toLowerCase().includes(q))
                        .map((item) => ({ item, isCustom: true as const }))
                    : [];
                const presetList: Array<{ item: CharacterPreset; isCustom: false }> =
                  charCategory === "my"
                    ? []
                    : CHARACTER_LIBRARY.filter((c) => {
                        const catMatch = charCategory === "all" || c.category === charCategory;
                        const qMatch = !q || c.name.toLowerCase().includes(q) || c.description.toLowerCase().includes(q);
                        return catMatch && qMatch;
                      }).map((item) => ({ item, isCustom: false as const }));
                const combined = [...customList, ...presetList];

                if (combined.length === 0) {
                  return (
                    <div className="py-5 text-center text-xs text-slate-500 dark:text-slate-400">
                      {charCategory === "my"
                        ? "No saved characters yet. Click \"Create New Character\" or \"Import 2D / 3D\" to build your own!"
                        : "No matching characters found. Try clearing your search filter."}
                    </div>
                  );
                }

                return (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-2">
                    {combined.map(({ item, isCustom }) => (
                      <div
                        key={item.id}
                        draggable={!isPlaying}
                        onDragStart={(e) => {
                          e.dataTransfer.setData("application/sparkforge-asset", `char:${item.id}`);
                        }}
                        data-testid={`char-card-${item.id}`}
                        className="p-2 rounded-xl bg-slate-50 dark:bg-[#171E2C] border border-slate-200 dark:border-slate-800 hover:border-amber-500/70 transition-colors flex flex-col gap-1.5"
                      >
                        <div className="flex items-center gap-2">
                          <CharacterThumbnail
                            costume={item.costumes[0]}
                            name={item.name}
                            color={item.color}
                            size={40}
                          />
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-semibold truncate">{item.name}</div>
                            <div className="text-[10px] text-slate-500 dark:text-slate-400 capitalize truncate">
                              {isCustom ? "My Character" : item.category}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-1 mt-auto">
                          <button
                            type="button"
                            data-testid={`add-char-${item.id}`}
                            disabled={isPlaying}
                            onClick={() => onAddCharacterToScene?.(item)}
                            className="flex-1 inline-flex items-center justify-center gap-1 px-2 py-1 rounded-md bg-amber-500 text-slate-950 font-bold text-[11px] hover:bg-amber-400 disabled:opacity-50"
                          >
                            <Plus className="w-3 h-3" />
                            Add to scene
                          </button>
                          {isCustom && onEditCustomCharacter && (
                            <button
                              type="button"
                              title="Edit costumes"
                              onClick={() => onEditCustomCharacter(item)}
                              className="p-1 rounded-md border border-slate-300 dark:border-slate-700 hover:border-amber-500"
                            >
                              <Paintbrush className="w-3 h-3" />
                            </button>
                          )}
                          {isCustom && onDeleteCustomCharacter && (
                            <button
                              type="button"
                              title="Delete from My Characters"
                              onClick={() => onDeleteCustomCharacter(item.id)}
                              className="p-1 rounded-md border border-slate-300 dark:border-slate-700 text-rose-400 hover:bg-rose-500/10"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                );
              })()}
            </div>
          )}

          {tab === "rules" && (
            <div className="space-y-2">
              {scene.rules.length === 0 ? (
                <p className="text-xs text-slate-500 py-6 text-center">
                  No rules yet. Click &ldquo;Add Rule&rdquo; to tell your game what happens when keys are pressed or objects touch.
                </p>
              ) : (
                scene.rules.map((rule) => (
                  <div
                    key={rule.id}
                    className="flex flex-wrap items-center gap-2 p-2 rounded-lg bg-slate-50 dark:bg-[#161C29] border border-slate-200 dark:border-slate-800 text-xs"
                  >
                    <input
                      type="checkbox"
                      checked={rule.enabled}
                      onChange={(e) => updateRule(rule.id, { enabled: e.target.checked })}
                      aria-label="Enable rule"
                      title="Turn this rule on or off"
                      className="rounded accent-amber-500"
                    />
                    <span className="font-semibold text-sky-600 dark:text-sky-400">WHEN</span>
                    <select
                      value={rule.when}
                      onChange={(e) => updateRule(rule.id, { when: e.target.value as WhenTrigger })}
                      aria-label="When condition"
                      className="px-2 py-1 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                    >
                      {WHEN_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                    {rule.when === "score_target" && (
                      <input
                        type="number"
                        value={rule.targetValue ?? 5}
                        onChange={(e) => updateRule(rule.id, { targetValue: Number(e.target.value) || 1 })}
                        className="w-16 px-2 py-1 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 tabular-nums"
                        aria-label="Target score"
                      />
                    )}
                    <span className="font-semibold text-emerald-600 dark:text-emerald-400">THEN</span>
                    <select
                      value={rule.then}
                      onChange={(e) => {
                        const nextThen = e.target.value as ThenAction;
                        updateRule(rule.id, {
                          then: nextThen,
                          param: nextThen === "switch_costume" && !rule.param ? "costume2" : rule.param,
                        });
                      }}
                      aria-label="Then action"
                      className="px-2 py-1 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                    >
                      {THEN_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                    {rule.then === "switch_costume" && (() => {
                      const sceneCostumes = Array.from(
                        new Set([
                          "costume1",
                          "costume2",
                          "costume3",
                          "next",
                          ...scene.objects.flatMap((o) => (o.costumes ?? []).map((c) => c.name)),
                        ]),
                      );
                      return (
                        <select
                          value={rule.param || "costume2"}
                          onChange={(e) => updateRule(rule.id, { param: e.target.value })}
                          aria-label="Target costume"
                          data-testid="rule-costume-param"
                          className="px-2 py-1 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-semibold text-amber-500"
                        >
                          {sceneCostumes.map((cname) => (
                            <option key={cname} value={cname}>
                              {cname === "next" ? "Next Costume (cycle)" : cname}
                            </option>
                          ))}
                        </select>
                      );
                    })()}
                    <span className="text-slate-400">Sound:</span>
                    <select
                      value={rule.sound}
                      onChange={(e) => updateRule(rule.id, { sound: e.target.value as SoundPresetId })}
                      aria-label="Sound effect"
                      className="px-2 py-1 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                    >
                      <option value="none">None</option>
                      <option value="jump">Jump</option>
                      <option value="coin">Coin</option>
                      <option value="hit">Hit</option>
                      <option value="shoot">Shoot</option>
                      <option value="win">Win</option>
                      <option value="lose">Lose</option>
                    </select>
                    <span className="text-slate-400 inline-flex items-center gap-1" title="Particle burst effect">
                      <Sparkles className="w-3 h-3" />
                    </span>
                    <select
                      value={rule.particles}
                      onChange={(e) => updateRule(rule.id, { particles: e.target.value as ParticleStyle })}
                      aria-label="Particle effect"
                      className="px-2 py-1 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                    >
                      <option value="none">No Particles</option>
                      <option value="sparkles">Sparkles</option>
                      <option value="smoke">Smoke</option>
                      <option value="explosion">Explosion</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => removeRule(rule.id)}
                      title="Delete this rule"
                      aria-label="Delete rule"
                      className="ml-auto p-1 text-slate-400 hover:text-rose-500"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === "story" && (
            <div className="space-y-2.5">
              {showAi && (
                <form onSubmit={handleStoryAi} className="flex items-center gap-2">
                  <Wand2 className="w-4 h-4 text-amber-500 shrink-0" />
                  <input
                    type="text"
                    value={storyTheme}
                    onChange={(e) => setStoryTheme(e.target.value)}
                    placeholder="AI Story Writer: e.g. 'A lost astronaut searching for a glowing crystal'"
                    className="flex-1 px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
                  />
                  <button
                    type="submit"
                    disabled={storyLoading || !storyTheme.trim()}
                    title="Generate story dialogue with AI"
                    className="px-3 py-1.5 rounded-lg bg-amber-500 text-slate-950 font-semibold text-xs disabled:opacity-50"
                  >
                    {storyLoading ? "Writing..." : "Write Story"}
                  </button>
                </form>
              )}
              {scene.dialogues.length === 0 ? (
                <p className="text-xs text-slate-500 text-center py-6">
                  No dialogues yet. Click &ldquo;Add Dialogue&rdquo; to create opening cutscenes or NPC messages.
                </p>
              ) : (
                scene.dialogues.map((d) => (
                  <div
                    key={d.id}
                    className="flex flex-wrap items-center gap-2 p-2 rounded-lg bg-slate-50 dark:bg-[#161C29] border border-slate-200 dark:border-slate-800 text-xs"
                  >
                    <input
                      type="text"
                      value={d.speaker}
                      onChange={(e) =>
                        onUpdateDialogues(scene.dialogues.map((x) => (x.id === d.id ? { ...x, speaker: e.target.value } : x)))
                      }
                      placeholder="Speaker"
                      className="w-28 px-2 py-1 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-semibold"
                    />
                    <input
                      type="text"
                      value={d.text}
                      onChange={(e) =>
                        onUpdateDialogues(scene.dialogues.map((x) => (x.id === d.id ? { ...x, text: e.target.value } : x)))
                      }
                      placeholder="Dialogue text..."
                      className="flex-1 min-w-[200px] px-2 py-1 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                    />
                    <select
                      value={d.trigger}
                      onChange={(e) =>
                        onUpdateDialogues(
                          scene.dialogues.map((x) =>
                            x.id === d.id ? { ...x, trigger: e.target.value as DialogueNode["trigger"] } : x,
                          ),
                        )
                      }
                      className="px-2 py-1 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                    >
                      <option value="on_start">When level starts</option>
                      <option value="on_interact">On Show Dialogue rule</option>
                      <option value="on_goal">At Goal</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => onUpdateDialogues(scene.dialogues.filter((x) => x.id !== d.id))}
                      title="Delete dialogue"
                      aria-label="Delete dialogue"
                      className="p-1 text-slate-400 hover:text-rose-500"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === "console" && (
            <div className="space-y-2">
              <div className="flex items-center gap-1.5">
                {(["all", "info", "warn", "error"] as const).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setLogFilter(lvl)}
                    className={`px-2 py-0.5 rounded text-[11px] font-semibold capitalize ${
                      logFilter === lvl
                        ? "bg-amber-500 text-slate-950"
                        : "bg-slate-100 dark:bg-slate-800 text-slate-500"
                    }`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
              {filteredLogs.length === 0 ? (
                <div className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
                  Console is clear. Runtime messages and helpful tips will appear here.
                </div>
              ) : (
                <div className="space-y-1 font-mono text-xs">
                  {filteredLogs.map((entry) => (
                    <div
                      key={entry.id}
                      className={`flex items-start gap-2 px-2.5 py-1.5 rounded-md border ${
                        entry.level === "error"
                          ? "bg-rose-500/10 border-rose-500/30 text-rose-500"
                          : entry.level === "warn"
                            ? "bg-amber-500/10 border-amber-500/30 text-amber-500"
                            : "bg-slate-50 dark:bg-slate-900/70 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300"
                      }`}
                    >
                      <span className="text-[11px] text-slate-400 shrink-0">{entry.time}</span>
                      <span className="uppercase text-[10px] font-bold px-1.5 py-0.5 rounded bg-black/10 dark:bg-white/10 shrink-0">
                        {entry.level}
                      </span>
                      <span className="break-words">{entry.text}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === "advanced" && editorMode === "pro" && (
            <div className="space-y-2 h-full flex flex-col">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Optional JavaScript hook that runs every frame during Play. Use{" "}
                <code className="text-amber-500">api.score</code>, <code className="text-amber-500">api.setScore(n)</code>,{" "}
                <code className="text-amber-500">api.player</code>, <code className="text-amber-500">api.win()</code>.
              </p>
              <textarea
                value={scene.customScript}
                onChange={(e) => onUpdateScript(e.target.value)}
                placeholder="// Optional: if (api.score >= 10) api.win();"
                className="flex-1 w-full font-mono text-xs p-2.5 rounded-lg bg-slate-950 text-emerald-300 border border-slate-800 resize-none focus:outline-none focus:ring-1 focus:ring-amber-500"
              />
            </div>
          )}
        </div>
      )}
    </section>
  );
};
