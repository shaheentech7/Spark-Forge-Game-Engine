import React, { Component, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { User, onAuthStateChanged } from "firebase/auth";
import {
  Achievement,
  ConsoleEntry,
  CustomCharacterRecord,
  CustomSoundConfig,
  EditorSettings,
  GameDimension,
  ProjectSnapshot,
  SoundPresetId,
  SparkProject,
  UserProfileData,
} from "./types/game";
import {
  CHARACTER_LIBRARY,
  CharacterPreset,
  createSceneObjectFromCharacter,
} from "./characters/libraryData";
import {
  deleteCustomCharacter,
  listCustomCharacters,
  saveCustomCharacter,
  subscribeCharacterStore,
} from "./characters/characterStore";
import {
  ASSET_PALETTE,
  GAME_TEMPLATES,
  createBlank2DProject,
  createBlank3DProject,
  createObjectFromPalette,
  uid,
} from "./templates/presets";
import { EXPANDED_ASSET_CATALOG } from "./assets/assetCatalog";
import {
  loadAssetFavorites,
  loadAssetRecents,
  recordRecentId,
  saveAssetFavorites,
  saveAssetRecents,
  toggleFavoriteId,
} from "./assets/assetPrefsStore";
import { applyLightingPresetToScene } from "./graphics/terrain";
import {
  deleteProjectFromStorage,
  duplicateProjectInStorage,
  loadAchievements,
  loadProjects,
  loadSettings,
  loadTutorialProgress,
  mergeUnlockedAchievements,
  renameProjectInStorage,
  saveProjectToStorage,
  saveSettings,
  saveTutorialProgress,
  unlockAchievement,
} from "./engine/storage";
import {
  markTutorialCompleted,
  mergeTutorialIds,
  toggleTutorialCompletion,
} from "./engine/tutorials";
import { audioEngine } from "./engine/audio";
import { decodeProjectShareHash, downloadPlayableHtmlGame } from "./engine/exporter";
import { aiGenerateLevel, aiMakeGame, aiWriteStory, checkAiStatus } from "./ai/aiClient";
import { auth } from "./firebase/client";
import {
  deleteCloudProject,
  duplicateCloudProject,
  ensureUserProfile,
  renameCloudProject,
  saveProjectToCloud,
  signOutUser,
  subscribeCloudProjects,
  syncTutorialProgressToCloud,
  updateProfileDisplayName,
  uploadLocalProjectsToCloud,
} from "./firebase/cloudService";
import { projectSyncFingerprint, sanitizeFirestoreId } from "./firebase/projectSync";
import { HomeScreen } from "./ui/HomeScreen";
import { AuthModal, ProfileModal } from "./ui/AccountModals";
import {
  AiHelperModal,
  ExportShareModal,
  HelpModal,
  SettingsModal,
  ShortcutsModal,
  SoundMakerModal,
  TemplateGalleryModal,
} from "./ui/Modals";
import { FullGameBuilderModal } from "./ui/FullGameBuilderModal";
import { I18nProvider, getLanguageDirection } from "./i18n";
import { createGuidedFirstGameProject } from "./guided/firstGame";
import { HistoryModal } from "./history/HistoryModal";
import {
  cloneProjectSafely,
  loadProjectSnapshots,
  saveProjectSnapshot,
} from "./history/historyStore";
import { FeedbackWidget } from "./feedback/FeedbackWidget";
import { DesktopDownloadHelpModal } from "./download/DesktopDownloadHelpModal";
import { FeaturedCampaignId } from "./campaigns/featuredCampaigns";
import { SparkQuestModal } from "./campaigns/sparkQuest/SparkQuestModal";
import { convertSparkQuestToSparkProject } from "./campaigns/sparkQuest/converter";
import { SkyRealmsModal } from "./campaigns/skyRealms/SkyRealmsModal";
import { convertSkyRealmsToSparkProject } from "./campaigns/skyRealms/converter";
import { convertIronDawnToSparkProject } from "./campaigns/ironDawn/converter";
import { convertSkyVanguardToSparkProject } from "./campaigns/skyVanguard/converter";
import { convertNeonDepthsToSparkProject } from "./campaigns/neonDepths/converter";
import { convertEchoesOfAetherToSparkProject } from "./campaigns/echoesOfAether/converter";
import { Award } from "lucide-react";

const EditorWorkspace = React.lazy(() =>
  import("./ui/EditorWorkspace").then((m) => ({ default: m.EditorWorkspace })),
);
const CommunityGalleryModal = React.lazy(() =>
  import("./gallery/CommunityGalleryModal").then((m) => ({ default: m.CommunityGalleryModal })),
);
const IronDawnModal = React.lazy(() =>
  import("./campaigns/ironDawn/IronDawnModal").then((m) => ({ default: m.IronDawnModal })),
);
const SkyVanguardModal = React.lazy(() =>
  import("./campaigns/skyVanguard/SkyVanguardModal").then((m) => ({ default: m.SkyVanguardModal })),
);
const NeonDepthsModal = React.lazy(() =>
  import("./campaigns/neonDepths/NeonDepthsModal").then((m) => ({ default: m.NeonDepthsModal })),
);
const EchoesOfAetherModal = React.lazy(() =>
  import("./campaigns/echoesOfAether/EchoesOfAetherModal").then((m) => ({ default: m.EchoesOfAetherModal })),
);

function convertFeaturedCampaignToProject(cid: FeaturedCampaignId): SparkProject {
  switch (cid) {
    case "spark_quest":
      return convertSparkQuestToSparkProject();
    case "sky_realms":
      return convertSkyRealmsToSparkProject();
    case "iron_dawn":
      return convertIronDawnToSparkProject();
    case "sky_vanguard":
      return convertSkyVanguardToSparkProject();
    case "neon_depths":
      return convertNeonDepthsToSparkProject();
    case "echoes_of_aether":
      return convertEchoesOfAetherToSparkProject();
  }
}

class ErrorBoundary extends Component<{ children: React.ReactNode }, { hasError: boolean; message: string }> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: "" };
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error.message };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-6">
          <div className="max-w-md bg-slate-900 border border-slate-700 rounded-2xl p-6 text-center space-y-3">
            <h1 className="font-display text-xl font-bold">Something hiccuped in SparkForge</h1>
            <p className="text-sm text-slate-400">{this.state.message || "Unexpected error"}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 rounded-lg bg-amber-500 text-slate-950 font-semibold text-sm"
            >
              Reload Studio
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function SparkForgeApp() {
  const [settings, setSettings] = useState<EditorSettings>(() => loadSettings());
  const [localProjects, setLocalProjects] = useState<SparkProject[]>(() => loadProjects());
  const [cloudProjects, setCloudProjects] = useState<SparkProject[]>([]);
  const [achievements, setAchievements] = useState<Achievement[]>(() => loadAchievements());
  const [completedTutorials, setCompletedTutorials] = useState<string[]>(() => loadTutorialProgress().completedIds);
  const [activeTutorialLesson, setActiveTutorialLesson] = useState<string | null>(null);

  const [authReady, setAuthReady] = useState(false);
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfileData | null>(null);

  const [activeProject, setActiveProject] = useState<SparkProject | null>(null);
  const [historyPast, setHistoryPast] = useState<SparkProject[]>([]);
  const [historyFuture, setHistoryFuture] = useState<SparkProject[]>([]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [aiAvailable, setAiAvailable] = useState(false);
  const [saveStatus, setSaveStatus] = useState("Auto-saved");
  const [tutorialStep, setTutorialStep] = useState<number | null>(null);
  const [guidedStepIndex, setGuidedStepIndex] = useState<number | null>(null);
  const [guidedCompletedIds, setGuidedCompletedIds] = useState<Set<string>>(() => new Set());
  const [projectSnapshots, setProjectSnapshots] = useState<ProjectSnapshot[]>([]);
  const [idleSeconds, setIdleSeconds] = useState(0);
  const [toast, setToast] = useState<string | null>(null);
  const [consoleLogs, setConsoleLogs] = useState<ConsoleEntry[]>([]);

  const knownCloudIdsRef = useRef<Set<string>>(new Set());
  const lastCloudFingerprintRef = useRef<string>("");
  const activeProjectRef = useRef<SparkProject | null>(null);
  activeProjectRef.current = activeProject;

  // Active modals
  const [modal, setModal] = useState<
    | "templates"
    | "export"
    | "sound"
    | "settings"
    | "help"
    | "shortcuts"
    | "ai-helper"
    | "auth"
    | "profile"
    | "history"
    | "gallery"
    | "desktop-help"
    | "full-ai-builder"
    | null
  >(null);
  const [activeCampaignModal, setActiveCampaignModal] = useState<FeaturedCampaignId | null>(null);
  const [galleryGameId, setGalleryGameId] = useState<string | null>(null);
  const [galleryInitialTab, setGalleryInitialTab] = useState<"browse" | "share" | "creators" | "chat">("browse");
  const [customCharacters, setCustomCharacters] = useState<CustomCharacterRecord[]>([]);
  const [favoriteAssetIds, setFavoriteAssetIds] = useState<string[]>(() => loadAssetFavorites());
  const [recentAssetIds, setRecentAssetIds] = useState<string[]>(() => loadAssetRecents());

  useEffect(() => {
    let active = true;
    const refresh = () => {
      void listCustomCharacters().then((items) => {
        if (active) setCustomCharacters(items);
      });
    };
    refresh();
    const unsub = subscribeCharacterStore(refresh);
    return () => {
      active = false;
      unsub();
    };
  }, []);

  const isCloudVerified = Boolean(authReady && authUser && authUser.emailVerified);
  const cloudUid = isCloudVerified ? authUser!.uid : null;

  const displayedProjects = useMemo(() => {
    if (!isCloudVerified) return localProjects;
    return cloudProjects;
  }, [isCloudVerified, cloudProjects, localProjects]);

  const localUnsyncedCount = useMemo(() => {
    if (!isCloudVerified) return 0;
    const cloudIds = new Set(cloudProjects.map((p) => p.id));
    return localProjects.filter((lp) => !cloudIds.has(sanitizeFirestoreId(lp.id, "proj"))).length;
  }, [isCloudVerified, cloudProjects, localProjects]);

  const logConsole = useCallback((level: ConsoleEntry["level"], text: string) => {
    const now = new Date();
    const time = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}:${String(
      now.getSeconds(),
    ).padStart(2, "0")}`;
    setConsoleLogs((prev) => [...prev.slice(-49), { id: uid("log"), time, level, text }]);
  }, []);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 3200);
  }, []);

  const triggerAchievement = useCallback(
    (id: string) => {
      const { list, newlyUnlocked } = unlockAchievement(id);
      setAchievements(list);
      if (newlyUnlocked) {
        showToast(`Achievement unlocked: ${newlyUnlocked.title}`);
        logConsole("tip", `Achievement unlocked: ${newlyUnlocked.title}`);
        if (cloudUid) {
          const unlockedIds = list.filter((a) => a.unlockedAt !== null).map((a) => a.id);
          void syncTutorialProgressToCloud(
            cloudUid,
            completedTutorials,
            tutorialStep ?? loadTutorialProgress().walkthroughStep,
            unlockedIds,
          );
        }
      }
    },
    [showToast, logConsole, cloudUid, completedTutorials, tutorialStep],
  );

  // Auth Readiness Gate
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setAuthUser(user);
      setAuthReady(true);
      if (!user) {
        setUserProfile(null);
        setCloudProjects([]);
        knownCloudIdsRef.current = new Set();
      }
    });
    return unsub;
  }, []);

  // Sync user profile & subscribe to cloud projects ONLY when authReady && verified user
  useEffect(() => {
    if (!authReady || !cloudUid || !authUser) return;

    let cancelled = false;
    const localTut = loadTutorialProgress();
    const unlockedIds = loadAchievements()
      .filter((a) => a.unlockedAt !== null)
      .map((a) => a.id);

    ensureUserProfile(authUser, localTut.completedIds, localTut.walkthroughStep, unlockedIds)
      .then((profile) => {
        if (cancelled) return;
        setUserProfile(profile);
        const mergedTuts = mergeTutorialIds(localTut.completedIds, profile.completedTutorialIds);
        setCompletedTutorials(mergedTuts);
        saveTutorialProgress({ completedIds: mergedTuts, walkthroughStep: profile.walkthroughStep });
        setAchievements(mergeUnlockedAchievements(profile.achievementsUnlocked));
      })
      .catch((err) => {
        if (!cancelled) {
          console.error(err);
        }
      });

    const unsubProjects = subscribeCloudProjects(
      cloudUid,
      (projectsList, cloudIds) => {
        knownCloudIdsRef.current = cloudIds;
        setCloudProjects(projectsList);
      },
      (err) => {
        console.error(err);
      },
    );

    return () => {
      cancelled = true;
      unsubProjects();
    };
  }, [authReady, cloudUid, authUser]);

  // Sync theme class, language direction (RTL for ur/ar), and text scale on documentElement
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === "dark") root.classList.add("dark");
    else root.classList.remove("dark");

    root.classList.remove("text-scale-normal", "text-scale-large", "text-scale-xlarge");
    root.classList.add(`text-scale-${settings.textScale}`);

    const dir = getLanguageDirection(settings.language);
    root.setAttribute("dir", dir);
    root.setAttribute("lang", settings.language);

    audioEngine.setMuted(settings.soundMuted);
  }, [settings]);

  // Load version history snapshots when opening/switching active project + auto-snapshot every 2 minutes
  useEffect(() => {
    if (!activeProject) {
      setProjectSnapshots([]);
      return;
    }
    setProjectSnapshots(loadProjectSnapshots(activeProject.id));

    const timer = window.setInterval(() => {
      if (activeProjectRef.current) {
        const nextList = saveProjectSnapshot(activeProjectRef.current, "Auto-save snapshot");
        setProjectSnapshots(nextList);
      }
    }, 120_000);

    return () => window.clearInterval(timer);
  }, [activeProject?.id]);

  // Track editor idle time (resets on pointer or keyboard activity) for beginner hints
  useEffect(() => {
    if (!activeProject || isPlaying) {
      setIdleSeconds(0);
      return;
    }
    const resetIdle = () => setIdleSeconds(0);
    window.addEventListener("pointerdown", resetIdle);
    window.addEventListener("keydown", resetIdle);
    const tick = window.setInterval(() => {
      setIdleSeconds((s) => s + 1);
    }, 1000);

    return () => {
      window.removeEventListener("pointerdown", resetIdle);
      window.removeEventListener("keydown", resetIdle);
      window.clearInterval(tick);
    };
  }, [activeProject?.id, isPlaying]);

  // Check optional AI key status on startup + handle ?autostart=1 and #project= share links
  useEffect(() => {
    checkAiStatus().then(setAiAvailable);

    const hash = window.location.hash;
    if (hash.startsWith("#project=")) {
      const shared = decodeProjectShareHash(hash);
      if (shared) {
        const cloned = { ...shared, id: uid("proj"), updatedAt: Date.now() };
        setActiveProject(cloned);
        setLocalProjects(saveProjectToStorage(cloned));
        showToast(`Loaded shared game: ${cloned.title}`);
        logConsole("info", `Loaded shared game "${cloned.title}".`);
        return;
      }
    }

    const params = new URLSearchParams(window.location.search);
    if (params.get("autostart") === "1") {
      const tpl = GAME_TEMPLATES[0].create();
      setActiveProject(tpl);
      setIsPlaying(true);
    }
  }, [showToast, logConsole]);

  // Auto-save active project to localStorage & cloud after 2000ms idle debounce
  useEffect(() => {
    if (!activeProject) return;
    setSaveStatus("Saving...");

    const localTimer = window.setTimeout(() => {
      const nextList = saveProjectToStorage(activeProject);
      setLocalProjects(nextList);
      if (!cloudUid) {
        setSaveStatus("Auto-saved locally");
      }
    }, 2000);

    let cloudTimer: number | undefined;
    if (cloudUid) {
      const fp = projectSyncFingerprint(activeProject);
      if (fp === lastCloudFingerprintRef.current && knownCloudIdsRef.current.has(sanitizeFirestoreId(activeProject.id, "proj"))) {
        setSaveStatus("Cloud synced");
      } else {
        cloudTimer = window.setTimeout(() => {
          saveProjectToCloud(cloudUid, activeProject, knownCloudIdsRef.current)
            .then(() => {
              lastCloudFingerprintRef.current = fp;
              setSaveStatus("Cloud synced");
            })
            .catch(() => {
              setSaveStatus("Saved locally");
            });
        }, 2000);
      }
    }

    return () => {
      window.clearTimeout(localTimer);
      if (cloudTimer !== undefined) window.clearTimeout(cloudTimer);
    };
  }, [activeProject, cloudUid]);

  // Background music control during Play
  useEffect(() => {
    if (isPlaying && settings.musicEnabled && !settings.soundMuted) {
      audioEngine.startMusic(activeProject?.musicTrack ?? "happy_quest");
    } else {
      audioEngine.stopMusic();
    }
    return () => audioEngine.stopMusic();
  }, [isPlaying, settings.musicEnabled, settings.soundMuted, activeProject?.musicTrack]);

  const updateSettings = (patch: Partial<EditorSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      saveSettings(next);
      return next;
    });
  };

  const persistTutorialProgress = useCallback(
    (nextIds: string[], nextStep: number) => {
      setCompletedTutorials(nextIds);
      saveTutorialProgress({ completedIds: nextIds, walkthroughStep: nextStep });
      if (cloudUid) {
        const unlockedIds = achievements.filter((a) => a.unlockedAt !== null).map((a) => a.id);
        void syncTutorialProgressToCloud(cloudUid, nextIds, nextStep, unlockedIds);
      }
    },
    [cloudUid, achievements],
  );

  const openProjectInEditor = (proj: SparkProject, guided = false) => {
    setHistoryPast([]);
    setHistoryFuture([]);
    setIsPlaying(false);
    setGuidedStepIndex(guided ? 0 : null);
    setGuidedCompletedIds(new Set());
    lastCloudFingerprintRef.current = projectSyncFingerprint(proj);
    setActiveProject(proj);
    setLocalProjects(saveProjectToStorage(proj));
    setProjectSnapshots(saveProjectSnapshot(proj, guided ? "Guided Starter" : "Opened Project"));
    if (cloudUid) {
      void saveProjectToCloud(cloudUid, proj, knownCloudIdsRef.current);
    }
    logConsole("info", `Opened ${proj.dimension.toUpperCase()} project "${proj.title}".`);
    triggerAchievement("first_game");
    if (proj.dimension === "3d") triggerAchievement("dimension_hopper");
  };

  const handleRecordSnapshot = useCallback(
    (label: string) => {
      if (!activeProjectRef.current) return;
      const nextList = saveProjectSnapshot(activeProjectRef.current, label);
      setProjectSnapshots(nextList);
    },
    [],
  );

  const handleRestoreSnapshot = useCallback(
    (snapshot: ProjectSnapshot) => {
      if (!activeProjectRef.current) return;
      saveProjectSnapshot(activeProjectRef.current, "Before restore");
      const restored = cloneProjectSafely(snapshot.project);
      restored.updatedAt = Date.now();
      setHistoryPast((h) => [...h.slice(-29), activeProjectRef.current!]);
      setHistoryFuture([]);
      setIsPlaying(false);
      setActiveProject(restored);
      setProjectSnapshots(loadProjectSnapshots(restored.id));
      showToast(`Restored "${snapshot.label}"`);
      logConsole("info", `Restored snapshot "${snapshot.label}".`);
    },
    [showToast, logConsole],
  );

  const handleUpdateProject = useCallback(
    (updater: (prev: SparkProject) => SparkProject, recordHistory = true) => {
      setActiveProject((prev) => {
        if (!prev) return prev;
        const next = updater(prev);
        if (recordHistory) {
          setHistoryPast((h) => [...h.slice(-29), prev]);
          setHistoryFuture([]);
        }
        return next;
      });
    },
    [],
  );

  const handleUndo = useCallback(() => {
    setHistoryPast((past) => {
      if (past.length === 0 || !activeProject) return past;
      const previous = past[past.length - 1];
      setHistoryFuture((f) => [activeProject, ...f]);
      setActiveProject(previous);
      logConsole("info", "Undid last edit.");
      return past.slice(0, -1);
    });
  }, [activeProject, logConsole]);

  const handleRedo = useCallback(() => {
    setHistoryFuture((future) => {
      if (future.length === 0 || !activeProject) return future;
      const next = future[0];
      setHistoryPast((p) => [...p, activeProject]);
      setActiveProject(next);
      logConsole("info", "Redid edit.");
      return future.slice(1);
    });
  }, [activeProject, logConsole]);

  const handleAddCharacterToScene = useCallback(
    (char: CharacterPreset | CustomCharacterRecord, x?: number, y?: number, z?: number) => {
      if (!activeProject) return;
      const obj = createSceneObjectFromCharacter(char, activeProject.dimension, x, y, z);
      handleUpdateProject((proj) => ({
        ...proj,
        scenes: proj.scenes.map((sc) =>
          sc.id === proj.activeSceneId ? { ...sc, objects: [...sc.objects, obj] } : sc,
        ),
      }));
      logConsole("info", `Added character "${obj.name}" to scene.`);
    },
    [activeProject, handleUpdateProject, logConsole],
  );

  const handleSaveCustomCharacter = useCallback(
    async (record: CustomCharacterRecord) => {
      await saveCustomCharacter(record);
      const refreshed = await listCustomCharacters();
      setCustomCharacters(refreshed);
      showToast(`Saved "${record.name}" to My Characters!`);
      logConsole("info", `Saved "${record.name}" to My Characters.`);
    },
    [logConsole, showToast],
  );

  const handleDeleteCustomCharacter = useCallback(
    async (characterId: string) => {
      await deleteCustomCharacter(characterId);
      const refreshed = await listCustomCharacters();
      setCustomCharacters(refreshed);
      showToast("Removed from My Characters.");
    },
    [showToast],
  );

  const handleToggleFavoriteAsset = useCallback((assetId: string) => {
    setFavoriteAssetIds((prev) => saveAssetFavorites(toggleFavoriteId(prev, assetId)));
  }, []);

  const markAssetUsed = useCallback((assetId: string) => {
    setRecentAssetIds((prev) => saveAssetRecents(recordRecentId(prev, assetId)));
  }, []);

  const handleAddFromPalette = (paletteId: string, x?: number, y?: number, z?: number) => {
    if (!activeProject) return;
    if (paletteId.startsWith("char:")) {
      const charId = paletteId.slice(5);
      const found =
        customCharacters.find((c) => c.id === charId) ??
        CHARACTER_LIBRARY.find((c) => c.id === charId);
      if (found) {
        handleAddCharacterToScene(found, x, y, z);
      }
      return;
    }

    markAssetUsed(paletteId);
    const catalogItem = EXPANDED_ASSET_CATALOG.find((p) => p.id === paletteId);

    if (catalogItem?.actionType === "sound" && catalogItem.soundPreset) {
      audioEngine.playPreset(catalogItem.soundPreset, activeProject.soundOverrides);
      showToast(`Played ${catalogItem.label}`);
      logConsole("info", `Previewed sound preset "${catalogItem.label}".`);
      return;
    }

    if (catalogItem?.actionType === "music" && catalogItem.musicTrack) {
      const track = catalogItem.musicTrack;
      handleUpdateProject((proj) => ({ ...proj, musicTrack: track }));
      if (track === "none") {
        audioEngine.stopMusic();
        showToast("Background music turned off");
      } else {
        if (!settings.musicEnabled) {
          updateSettings({ musicEnabled: true });
        }
        audioEngine.previewMusicLoop(track, 2400);
        showToast(`Music loop set to ${catalogItem.label}`);
      }
      logConsole("info", `Set project music loop to "${catalogItem.label}".`);
      return;
    }

    if (catalogItem?.actionType === "backdrop" && catalogItem.backdropTheme) {
      const theme = catalogItem.backdropTheme;
      const backdropMap: Record<
        NonNullable<typeof catalogItem.backdropTheme>,
        { bg: string; sky: string; lighting: "daylight" | "sunset" | "moonlight" | "cloudy" | "studio" }
      > = {
        forest: { bg: "#1d4ed8", sky: "#60a5fa", lighting: "daylight" },
        desert: { bg: "#b45309", sky: "#fcd34d", lighting: "sunset" },
        space: { bg: "#050816", sky: "#0f172a", lighting: "moonlight" },
        night_city: { bg: "#0f172a", sky: "#1e1b4b", lighting: "moonlight" },
        snow: { bg: "#1e3a5f", sky: "#bae6fd", lighting: "cloudy" },
        underwater: { bg: "#083344", sky: "#0e7490", lighting: "cloudy" },
        sunset: { bg: "#7c2d12", sky: "#fb923c", lighting: "sunset" },
        volcano: { bg: "#2c0b0e", sky: "#7f1d1d", lighting: "sunset" },
        night_sea: { bg: "#061124", sky: "#1e3a5f", lighting: "moonlight" },
        orbit_station: { bg: "#040814", sky: "#1e1b4b", lighting: "moonlight" },
        city_ruins: { bg: "#1a1726", sky: "#475569", lighting: "cloudy" },
        bunker_core: { bg: "#11131a", sky: "#1f2937", lighting: "studio" },
        storm_clouds: { bg: "#1e293b", sky: "#475569", lighting: "cloudy" },
        arctic_carrier: { bg: "#0f2942", sky: "#7dd3fc", lighting: "cloudy" },
        default: { bg: "#0f172a", sky: "#7dd3fc", lighting: "daylight" },
      };
      const cfg = backdropMap[theme];
      handleUpdateProject((proj) => ({
        ...proj,
        scenes: proj.scenes.map((sc) => {
          if (sc.id !== proj.activeSceneId) return sc;
          const lit = applyLightingPresetToScene(sc, cfg.lighting);
          return {
            ...lit,
            backdropTheme: theme,
            backgroundColor: cfg.bg,
            skyColor: cfg.sky,
            fogEnabled: false,
          };
        }),
      }));
      showToast(`Applied "${catalogItem.label}" backdrop`);
      logConsole("info", `Applied backdrop "${catalogItem.label}".`);
      return;
    }

    if (catalogItem?.actionType === "hud" && catalogItem.hudAction) {
      const act = catalogItem.hudAction;
      handleUpdateProject((proj) => {
        const hud = { ...proj.hud };
        let mobileControls = proj.mobileControls;
        if (act === "toggle_score") hud.showScore = !hud.showScore;
        else if (act === "toggle_health") hud.showHealth = !hud.showHealth;
        else if (act === "toggle_timer") hud.showTimer = !hud.showTimer;
        else if (act === "toggle_lives") hud.showLives = !hud.showLives;
        else if (act === "toggle_joystick") mobileControls = !mobileControls;
        else if (act === "enable_action_buttons") mobileControls = true;
        else if (act === "enable_full_hud") {
          hud.showScore = true;
          hud.showHealth = true;
          hud.showLives = true;
          hud.showTimer = true;
        } else if (act === "minimal_hud") {
          hud.showScore = true;
          hud.showHealth = false;
          hud.showLives = false;
          hud.showTimer = false;
        } else if (act === "boss_timer") {
          hud.showTimer = true;
          hud.timerSeconds = 60;
        } else if (act === "reset_hud") {
          hud.showScore = true;
          hud.showHealth = true;
          hud.showLives = true;
          hud.showTimer = false;
          hud.startHealth = 3;
          hud.startLives = 3;
          hud.timerSeconds = 90;
        }
        return { ...proj, hud, mobileControls };
      });
      showToast(`Updated HUD: ${catalogItem.label}`);
      logConsole("info", `Applied HUD preset "${catalogItem.label}".`);
      return;
    }

    const item = ASSET_PALETTE.find((p) => p.id === paletteId);
    if (!item) return;
    const obj = createObjectFromPalette(item, activeProject.dimension, x, y, z);
    handleUpdateProject((proj) => ({
      ...proj,
      scenes: proj.scenes.map((sc) =>
        sc.id === proj.activeSceneId ? { ...sc, objects: [...sc.objects, obj] } : sc,
      ),
    }));
    logConsole("info", `Added ${obj.name} to scene.`);
  };

  const handleAiCreateGame = async (idea: string, dimension: GameDimension) => {
    const generated = await aiMakeGame(idea, dimension);
    openProjectInEditor(generated);
    showToast(`AI built "${generated.title}"!`);
    logConsole("tip", `AI built "${generated.title}".`);
  };

  const handleAiGenerateLevel = async (prompt: string) => {
    if (!activeProject) return;
    const newScene = await aiGenerateLevel(prompt, activeProject.dimension);
    handleUpdateProject((proj) => ({
      ...proj,
      activeSceneId: newScene.id,
      scenes: [...proj.scenes, newScene],
    }));
    showToast(`Added AI level "${newScene.name}"`);
    logConsole("info", `Added AI level "${newScene.name}".`);
  };

  const handleAiWriteStory = async (theme: string) => {
    if (!activeProject) return;
    const res = await aiWriteStory(theme);
    handleUpdateProject((proj) => ({
      ...proj,
      description: res.description || proj.description,
      scenes: proj.scenes.map((sc) =>
        sc.id === proj.activeSceneId
          ? {
              ...sc,
              dialogues: [
                ...sc.dialogues,
                ...res.dialogues.map((d) => ({ id: uid("dlg"), ...d })),
              ],
            }
          : sc,
      ),
    }));
    showToast("Added AI story dialogues!");
    logConsole("info", "Added AI story dialogues.");
  };

  const handleTogglePlay = () => {
    setIsPlaying((p) => {
      const next = !p;
      if (next) {
        (document.activeElement as HTMLElement | null)?.blur?.();
        triggerAchievement("playtester");
        logConsole("info", "Play mode started.");
      } else {
        logConsole("info", "Stopped Play mode.");
      }
      return next;
    });
  };

  const handleDownloadGame = (proj: SparkProject) => {
    const filename = downloadPlayableHtmlGame(proj);
    triggerAchievement("shipped_it");
    showToast(`Downloaded ${filename}`);
    logConsole("info", `Downloaded playable HTML "${filename}".`);
  };

  const handleRenameProject = async (id: string, nextTitle: string) => {
    const cleanTitle = nextTitle.trim().slice(0, 120) || "Untitled Game";
    setLocalProjects(renameProjectInStorage(id, cleanTitle));
    if (cloudUid) {
      const target = cloudProjects.find((p) => p.id === id);
      if (target) {
        await renameCloudProject(cloudUid, target, cleanTitle);
      }
    }
    showToast(`Renamed to "${cleanTitle}"`);
  };

  const handleDuplicateProject = async (source: SparkProject) => {
    if (cloudUid) {
      const copied = await duplicateCloudProject(cloudUid, source);
      setLocalProjects(saveProjectToStorage(copied));
      showToast(`Duplicated "${source.title}"`);
    } else {
      const { list, duplicated } = duplicateProjectInStorage(source.id);
      setLocalProjects(list);
      if (duplicated) showToast(`Duplicated "${source.title}"`);
    }
  };

  const handleDeleteProject = async (id: string) => {
    setLocalProjects(deleteProjectFromStorage(id));
    if (cloudUid) {
      await deleteCloudProject(id);
    }
    showToast("Project deleted.");
  };

  const handleSyncLocalToCloud = async () => {
    if (!cloudUid) return;
    const uploaded = await uploadLocalProjectsToCloud(cloudUid, localProjects, knownCloudIdsRef.current);
    showToast(
      uploaded > 0
        ? `Uploaded ${uploaded} local ${uploaded === 1 ? "project" : "projects"} to your cloud account!`
        : "All local projects are already synced.",
    );
  };

  const handleManualSave = async () => {
    if (!activeProject) return;
    setLocalProjects(saveProjectToStorage(activeProject));
    if (cloudUid) {
      await saveProjectToCloud(cloudUid, activeProject, knownCloudIdsRef.current);
      lastCloudFingerprintRef.current = projectSyncFingerprint(activeProject);
      setSaveStatus("Cloud synced");
      showToast("Saved to cloud & browser storage.");
      logConsole("info", `Saved "${activeProject.title}" to cloud & browser storage.`);
    } else {
      setSaveStatus("Saved locally");
      showToast("Project saved in browser storage.");
      logConsole("info", `Saved "${activeProject.title}" to browser storage.`);
    }
  };

  const displayName = userProfile?.displayName || authUser?.displayName || authUser?.email?.split("@")[0] || "Creator";

  return (
    <I18nProvider
      language={settings.language}
      onChangeLanguage={(language) => updateSettings({ language })}
    >
      {!activeProject ? (
        <HomeScreen
          projects={displayedProjects}
          settings={settings}
          aiAvailable={aiAvailable}
          user={authUser}
          profileName={displayName}
          cloudSynced={isCloudVerified}
          localUnsyncedCount={localUnsyncedCount}
          completedTutorialCount={completedTutorials.length}
          achievements={achievements}
          onNew2D={() => openProjectInEditor(createBlank2DProject())}
          onNew3D={() => openProjectInEditor(createBlank3DProject())}
          onStartGuidedFirstGame={() => {
            setTutorialStep(null);
            openProjectInEditor(createGuidedFirstGameProject(), true);
          }}
          onOpenProject={openProjectInEditor}
          onCreatePresetGame={(proj) => {
            openProjectInEditor(proj);
            showToast(`Forged "${proj.title}"!`);
          }}
          onRenameProject={handleRenameProject}
          onDuplicateProject={handleDuplicateProject}
          onDownloadProject={handleDownloadGame}
          onDeleteProject={handleDeleteProject}
          onSyncLocalToCloud={handleSyncLocalToCloud}
          onSelectTemplate={(tplId) => {
            const found = GAME_TEMPLATES.find((t) => t.id === tplId);
            if (found) openProjectInEditor(found.create());
          }}
          onDownloadTemplate={(tplId) => {
            const found = GAME_TEMPLATES.find((t) => t.id === tplId);
            if (found) handleDownloadGame(found.create());
          }}
          onPlayCampaign={(cid) => setActiveCampaignModal(cid)}
          onEditCampaign={(cid) => {
            const proj = convertFeaturedCampaignToProject(cid);
            openProjectInEditor(proj);
            showToast(`Opened editable copy of "${proj.title}"`);
          }}
          onOpenTemplatesModal={() => setModal("templates")}
          onOpenGallery={(initialGameId) => {
            setGalleryGameId(initialGameId ?? null);
            setGalleryInitialTab("browse");
            setModal("gallery");
          }}
          onOpenDesktopHelp={() => setModal("desktop-help")}
          onImportJson={(proj) => {
            const imported = { ...proj, id: uid("proj"), updatedAt: Date.now() };
            openProjectInEditor(imported);
            showToast(`Imported "${imported.title}"`);
          }}
          onAiCreateGame={handleAiCreateGame}
          onOpenFullAiBuilder={() => setModal("full-ai-builder")}
          onStartTutorial={() => {
            setActiveTutorialLesson("first_2d");
            openProjectInEditor(GAME_TEMPLATES[0].create());
            setTutorialStep(0);
          }}
          onOpenAuth={() => setModal("auth")}
          onOpenProfile={() => setModal("profile")}
          onOpenSettings={() => setModal("settings")}
          onOpenHelp={() => setModal("help")}
          onToggleTheme={() => updateSettings({ theme: settings.theme === "dark" ? "light" : "dark" })}
          onToggleMute={() => updateSettings({ soundMuted: !settings.soundMuted })}
        />
      ) : (
        <React.Suspense
          fallback={
            <div className="h-screen bg-[#0B0E14] text-slate-200 flex items-center justify-center text-sm font-display">
              Loading SparkForge Editor...
            </div>
          }
        >
          <EditorWorkspace
            project={activeProject}
            settings={settings}
            aiAvailable={aiAvailable}
            isPlaying={isPlaying}
            canUndo={historyPast.length > 0}
            canRedo={historyFuture.length > 0}
            tutorialStep={tutorialStep}
            guidedStepIndex={guidedStepIndex}
            guidedCompletedIds={guidedCompletedIds}
            idleSeconds={idleSeconds}
            saveStatus={saveStatus}
            consoleLogs={consoleLogs}
            onClearConsole={() => setConsoleLogs([])}
            onLogConsole={logConsole}
            onBackHome={() => {
              setIsPlaying(false);
              setActiveProject(null);
              setTutorialStep(null);
              setGuidedStepIndex(null);
            }}
            onNew2D={() => openProjectInEditor(createBlank2DProject())}
            onNew3D={() => openProjectInEditor(createBlank3DProject())}
            onTogglePlay={handleTogglePlay}
            onUndo={handleUndo}
            onRedo={handleRedo}
            onManualSave={() => void handleManualSave()}
            onUpdateProject={handleUpdateProject}
            onUpdateSettings={updateSettings}
            onAddFromPalette={handleAddFromPalette}
            customCharacters={customCharacters}
            onAddCharacterToScene={handleAddCharacterToScene}
            onSaveCustomCharacter={handleSaveCustomCharacter}
            onDeleteCustomCharacter={handleDeleteCustomCharacter}
            onAiGenerateLevel={handleAiGenerateLevel}
            onAiWriteStory={handleAiWriteStory}
            onDownloadGame={() => handleDownloadGame(activeProject)}
            onDownloadedAsset={(kind, filename) => {
              if (kind === "html" || kind === "zip") {
                triggerAchievement("shipped_it");
              }
              showToast(`Downloaded ${filename}`);
              logConsole("info", `Downloaded ${kind.toUpperCase()} "${filename}".`);
            }}
            onImportProject={(proj) => {
              const imported = { ...proj, id: uid("proj"), updatedAt: Date.now() };
              openProjectInEditor(imported);
              showToast(`Imported "${imported.title}"`);
            }}
            onOpenDesktopHelp={() => setModal("desktop-help")}
            onNotify={(msg) => showToast(msg)}
            onOpenExport={() => setModal("export")}
            onOpenCommunityShare={() => {
              setGalleryGameId(null);
              setGalleryInitialTab("share");
              setModal("gallery");
            }}
            onOpenFullAiBuilder={() => setModal("full-ai-builder")}
            onOpenProfile={() => setModal("profile")}
            onOpenSoundMaker={() => setModal("sound")}
            onOpenSettings={() => setModal("settings")}
            onOpenHelp={() => setModal("help")}
            onOpenShortcuts={() => setModal("shortcuts")}
            onOpenAiHelper={() => setModal("ai-helper")}
            onOpenHistory={() => {
              setProjectSnapshots(loadProjectSnapshots(activeProject.id));
              setModal("history");
            }}
            onRecordSnapshot={handleRecordSnapshot}
            onGuidedStepChange={(nextIdx) => setGuidedStepIndex(nextIdx)}
            onGuidedSkip={() => setGuidedStepIndex(null)}
            onGuidedComplete={() => {
              setGuidedStepIndex(null);
              triggerAchievement("first_game_60s");
              const nextIds = markTutorialCompleted(completedTutorials, "first_2d");
              persistTutorialProgress(nextIds, 5);
            }}
            onMarkGuidedAction={(stepId) => {
              setGuidedCompletedIds((prev) => {
                if (prev.has(stepId)) return prev;
                const next = new Set(prev);
                next.add(stepId);
                return next;
              });
            }}
            onToggleTheme={() => updateSettings({ theme: settings.theme === "dark" ? "light" : "dark" })}
            onAutoLowerQuality={(nextQ) => {
              updateSettings({ qualityPreset: nextQ });
              showToast(`Lowered 3D quality to ${nextQ.toUpperCase()} for smoother FPS`);
            }}
            onSetTutorialStep={(step) => {
              setTutorialStep(step);
              if (step !== null) {
                persistTutorialProgress(completedTutorials, step);
              }
            }}
            onCompleteWalkthrough={() => {
              const lessonId =
                activeTutorialLesson || (activeProject.dimension === "3d" ? "first_3d" : "first_2d");
              const nextIds = markTutorialCompleted(completedTutorials, lessonId);
              persistTutorialProgress(nextIds, 5);
              showToast("Tutorial lesson completed!");
            }}
            profileName={displayName}
            isCloudSignedIn={isCloudVerified}
            favoriteAssetIds={favoriteAssetIds}
            recentAssetIds={recentAssetIds}
            onToggleFavoriteAsset={handleToggleFavoriteAsset}
          />
        </React.Suspense>
      )}

      {/* Modals */}
      {modal === "auth" && (
        <AuthModal
          onClose={() => setModal(null)}
          onSignedIn={(msg) => showToast(msg)}
        />
      )}

      {modal === "profile" && (
        <ProfileModal
          user={authUser}
          displayName={displayName}
          cloudProjectCount={cloudProjects.length}
          localProjectCount={localProjects.length}
          completedTutorialIds={completedTutorials}
          achievements={achievements}
          onClose={() => setModal(null)}
          onOpenSignIn={() => setModal("auth")}
          onSignOut={async () => {
            await signOutUser();
            showToast("Signed out. Guest local mode active.");
          }}
          onUpdateDisplayName={async (nextName) => {
            if (!cloudUid) return;
            const saved = await updateProfileDisplayName(cloudUid, nextName);
            setUserProfile((prev) => (prev ? { ...prev, displayName: saved } : prev));
            showToast("Display name updated!");
          }}
          onRefreshUser={(refreshed) => {
            setAuthUser(refreshed ? ({ ...refreshed } as User) : null);
          }}
          onToggleTutorial={(tutId) => {
            const nextIds = toggleTutorialCompletion(completedTutorials, tutId);
            persistTutorialProgress(nextIds, tutorialStep ?? loadTutorialProgress().walkthroughStep);
          }}
          onStartTutorialLesson={(dim, tutId) => {
            setActiveTutorialLesson(tutId);
            const tpl =
              dim === "3d"
                ? GAME_TEMPLATES.find((t) => t.dimension === "3d") ?? GAME_TEMPLATES[0]
                : GAME_TEMPLATES[0];
            openProjectInEditor(tpl.create());
            setTutorialStep(0);
          }}
        />
      )}

      {modal === "templates" && (
        <TemplateGalleryModal
          onClose={() => setModal(null)}
          onSelect={(tplId) => {
            const found = GAME_TEMPLATES.find((t) => t.id === tplId);
            if (found) openProjectInEditor(found.create());
            setModal(null);
          }}
          onDownloadTemplate={(tplId) => {
            const found = GAME_TEMPLATES.find((t) => t.id === tplId);
            if (found) handleDownloadGame(found.create());
          }}
          onPlayCampaign={(cid) => {
            setModal(null);
            setActiveCampaignModal(cid);
          }}
          onEditCampaign={(cid) => {
            const proj = convertFeaturedCampaignToProject(cid);
            setModal(null);
            openProjectInEditor(proj);
            showToast(`Opened editable copy of "${proj.title}"`);
          }}
        />
      )}

      {activeCampaignModal === "spark_quest" && (
        <SparkQuestModal
          onClose={() => setActiveCampaignModal(null)}
          onEditCopy={() => {
            setActiveCampaignModal(null);
            const proj = convertSparkQuestToSparkProject();
            openProjectInEditor(proj);
            showToast(`Opened editable copy of "${proj.title}"`);
          }}
        />
      )}

      {activeCampaignModal === "sky_realms" && (
        <SkyRealmsModal
          onClose={() => setActiveCampaignModal(null)}
          onEditCopy={() => {
            setActiveCampaignModal(null);
            const proj = convertSkyRealmsToSparkProject();
            openProjectInEditor(proj);
            showToast(`Opened editable copy of "${proj.title}"`);
          }}
        />
      )}

      <React.Suspense fallback={null}>
        {activeCampaignModal === "iron_dawn" && (
          <IronDawnModal
            onClose={() => setActiveCampaignModal(null)}
            onEditCopy={() => {
              setActiveCampaignModal(null);
              const proj = convertIronDawnToSparkProject();
              openProjectInEditor(proj);
              showToast(`Opened editable copy of "${proj.title}"`);
            }}
          />
        )}

        {activeCampaignModal === "sky_vanguard" && (
          <SkyVanguardModal
            onClose={() => setActiveCampaignModal(null)}
            onEditCopy={() => {
              setActiveCampaignModal(null);
              const proj = convertSkyVanguardToSparkProject();
              openProjectInEditor(proj);
              showToast(`Opened editable copy of "${proj.title}"`);
            }}
          />
        )}

        {activeCampaignModal === "neon_depths" && (
          <NeonDepthsModal
            onClose={() => setActiveCampaignModal(null)}
            onEditCopy={() => {
              setActiveCampaignModal(null);
              const proj = convertNeonDepthsToSparkProject();
              openProjectInEditor(proj);
              showToast(`Opened editable copy of "${proj.title}"`);
            }}
          />
        )}

        {activeCampaignModal === "echoes_of_aether" && (
          <EchoesOfAetherModal
            onClose={() => setActiveCampaignModal(null)}
            onEditCopy={() => {
              setActiveCampaignModal(null);
              const proj = convertEchoesOfAetherToSparkProject();
              openProjectInEditor(proj);
              showToast(`Opened editable copy of "${proj.title}"`);
            }}
          />
        )}
      </React.Suspense>

      {modal === "export" && activeProject && (
        <ExportShareModal
          project={activeProject}
          authorName={displayName}
          onClose={() => setModal(null)}
          onExported={() => {
            triggerAchievement("shipped_it");
            logConsole("info", `Exported "${activeProject.title}".`);
          }}
        />
      )}

      {modal === "sound" && activeProject && (
        <SoundMakerModal
          project={activeProject}
          settings={settings}
          onUpdateSound={(id: SoundPresetId, cfg: CustomSoundConfig) =>
            handleUpdateProject((p) => ({
              ...p,
              soundOverrides: { ...p.soundOverrides, [id]: cfg },
            }))
          }
          onToggleMusic={() => updateSettings({ musicEnabled: !settings.musicEnabled })}
          onClose={() => setModal(null)}
        />
      )}

      {modal === "settings" && (
        <SettingsModal
          settings={settings}
          achievements={achievements}
          aiAvailable={aiAvailable}
          onUpdateSettings={updateSettings}
          onClose={() => setModal(null)}
        />
      )}

      {modal === "help" && <HelpModal onClose={() => setModal(null)} />}

      {modal === "shortcuts" && <ShortcutsModal onClose={() => setModal(null)} />}

      {modal === "ai-helper" && activeProject && (
        <AiHelperModal
          project={activeProject}
          latestError={
            consoleLogs.find((c) => c.level === "error")?.text ??
            consoleLogs.find((c) => c.level === "warn")?.text
          }
          onApplySuggestedObjects={(objs) => {
            handleUpdateProject((prev) => ({
              ...prev,
              scenes: prev.scenes.map((sc) =>
                sc.id === prev.activeSceneId
                  ? { ...sc, objects: [...sc.objects, ...objs] }
                  : sc,
              ),
            }));
            showToast(`Added ${objs.length} AI-suggested object(s) to scene!`);
          }}
          onClose={() => setModal(null)}
        />
      )}

      {modal === "full-ai-builder" && (
        <FullGameBuilderModal
          aiAvailable={aiAvailable}
          defaultDimension={activeProject?.dimension ?? "3d"}
          onProjectCreated={(proj) => {
            openProjectInEditor(proj);
            showToast(`Created "${proj.title}" (${proj.scenes.length} level${proj.scenes.length === 1 ? "" : "s"})!`);
          }}
          onClose={() => setModal(null)}
        />
      )}

      {modal === "history" && activeProject && (
        <HistoryModal
          project={activeProject}
          snapshots={projectSnapshots}
          onRestoreSnapshot={handleRestoreSnapshot}
          onSaveManualSnapshot={() => {
            handleRecordSnapshot("Manual snapshot");
            showToast("Snapshot saved!");
          }}
          onClose={() => setModal(null)}
        />
      )}

      {modal === "gallery" && (
        <React.Suspense fallback={null}>
          <CommunityGalleryModal
            initialGameId={galleryGameId}
            initialTab={galleryInitialTab}
            userProjects={displayedProjects}
            authorName={displayName}
            authUser={authUser}
            onOpenSignIn={() => setModal("auth")}
            onPlayRemixInEditor={(proj) => {
              const remix = { ...proj, id: uid("proj"), updatedAt: Date.now() };
              openProjectInEditor(remix);
            }}
            onImportProject={(proj) => {
              const imported = { ...proj, id: uid("proj"), updatedAt: Date.now() };
              openProjectInEditor(imported);
              showToast(`Imported "${imported.title}"`);
            }}
            onDownloaded={(kind, filename) => {
              if (kind === "html" || kind === "zip") {
                triggerAchievement("shipped_it");
              }
              showToast(`Downloaded ${filename}`);
            }}
            onNotify={(msg) => showToast(msg)}
            onClose={() => setModal(null)}
          />
        </React.Suspense>
      )}

      {modal === "desktop-help" && (
        <DesktopDownloadHelpModal
          project={activeProject}
          authorName={displayName}
          onImportProject={(proj) => {
            const imported = { ...proj, id: uid("proj"), updatedAt: Date.now() };
            openProjectInEditor(imported);
            showToast(`Imported "${imported.title}"`);
          }}
          onNotify={(msg) => showToast(msg)}
          onClose={() => setModal(null)}
        />
      )}

      {/* Floating Feedback Button on Every Screen */}
      <FeedbackWidget page={activeProject ? "editor" : "home"} uid={authUser?.uid ?? null} />

      {/* Subtle Toast Banner */}
      {toast && (
        <div className="fixed bottom-16 right-5 z-50 bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-950 px-4 py-2.5 rounded-xl shadow-xl border border-slate-700 dark:border-slate-300 text-xs font-semibold flex items-center gap-2">
          <Award className="w-4 h-4 text-amber-500" />
          <span>{toast}</span>
        </div>
      )}
    </I18nProvider>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <SparkForgeApp />
    </ErrorBoundary>
  );
}
