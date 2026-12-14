import React, { Suspense, lazy, useEffect, useRef, useState } from "react";
import { User } from "firebase/auth";
import {
  ArrowRight,
  ArrowUp,
  Box,
  Check,
  Cloud,
  CloudUpload,
  Copy,
  Download,
  FolderOpen,
  Gamepad2,
  HardDrive,
  HelpCircle,
  LayoutTemplate,
  LogIn,
  Menu,
  Moon,
  Pencil,
  Plus,
  Rocket,
  Settings,
  Sparkles,
  Sun,
  Trash2,
  Upload,
  User as UserIcon,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { Achievement, EditorSettings, GameDimension, SparkProject } from "../types/game";
import { FeaturedCampaignId } from "../campaigns/featuredCampaigns";
import { TUTORIAL_MODULES } from "../engine/tutorials";
import { LanguageSelector, useI18n } from "../i18n";
import { validateImportedProjectJson } from "../engine/exporter";
import { ImportErrorModal } from "../download/DownloadGuideModals";
import { audioEngine } from "../engine/audio";
import { HeroCanvasPreview } from "./home/HeroCanvasPreview";
import {
  createPresetGameFromIdea,
  usePrefersReducedMotion,
  useScrollReveal,
} from "./home/homeHelpers";

const LazyLiveStatsStrip = lazy(() =>
  import("./home/HomeSectionsLazy").then((m) => ({ default: m.LiveStatsStrip })),
);
const LazyFeaturedGamesCarousel = lazy(() =>
  import("./home/HomeSectionsLazy").then((m) => ({ default: m.FeaturedGamesCarousel })),
);
const LazyAiGameMakerSection = lazy(() =>
  import("./home/HomeSectionsLazy").then((m) => ({ default: m.AiGameMakerSection })),
);
const LazyPowerFeaturesSection = lazy(() =>
  import("./home/HomeSectionsLazy").then((m) => ({ default: m.PowerFeaturesSection })),
);
const LazyHowItWorksSection = lazy(() =>
  import("./home/HomeSectionsLazy").then((m) => ({ default: m.HowItWorksSection })),
);
const LazyCommunityShowcaseSection = lazy(() =>
  import("./home/HomeSectionsLazy").then((m) => ({ default: m.CommunityShowcaseSection })),
);
const LazyAchievementsTeaserSection = lazy(() =>
  import("./home/HomeSectionsLazy").then((m) => ({ default: m.AchievementsTeaserSection })),
);
const LazyFinalCtaSection = lazy(() =>
  import("./home/HomeSectionsLazy").then((m) => ({ default: m.FinalCtaSection })),
);

interface HomeScreenProps {
  projects: SparkProject[];
  settings: EditorSettings;
  aiAvailable: boolean;
  user: User | null;
  profileName: string;
  cloudSynced: boolean;
  localUnsyncedCount: number;
  completedTutorialCount: number;
  achievements: Achievement[];
  onNew2D: () => void;
  onNew3D: () => void;
  onStartGuidedFirstGame: () => void;
  onOpenProject: (project: SparkProject) => void;
  onCreatePresetGame: (project: SparkProject) => void;
  onRenameProject: (id: string, nextTitle: string) => Promise<void> | void;
  onDuplicateProject: (project: SparkProject) => Promise<void> | void;
  onDownloadProject: (project: SparkProject) => void;
  onDeleteProject: (id: string) => Promise<void> | void;
  onSyncLocalToCloud: () => Promise<void>;
  onSelectTemplate: (templateId: string) => void;
  onDownloadTemplate: (templateId: string) => void;
  onPlayCampaign: (campaignId: FeaturedCampaignId) => void;
  onEditCampaign: (campaignId: FeaturedCampaignId) => void;
  onOpenTemplatesModal: () => void;
  onOpenGallery: (initialGameId?: string) => void;
  onOpenDesktopHelp: () => void;
  onImportJson: (project: SparkProject) => void;
  onAiCreateGame: (idea: string, dimension: GameDimension) => Promise<void>;
  onOpenFullAiBuilder?: () => void;
  onStartTutorial: () => void;
  onOpenAuth: () => void;
  onOpenProfile: () => void;
  onOpenSettings: () => void;
  onOpenHelp: () => void;
  onToggleTheme: () => void;
  onToggleMute: () => void;
}

const SectionSuspenseFallback: React.FC = () => (
  <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-6" aria-hidden="true">
    <div className="h-24 rounded-2xl bg-slate-200/50 dark:bg-white/5 animate-pulse" />
  </div>
);

export const HomeScreen: React.FC<HomeScreenProps> = ({
  projects,
  settings,
  aiAvailable,
  user,
  profileName,
  cloudSynced,
  localUnsyncedCount,
  completedTutorialCount,
  achievements,
  onNew2D,
  onNew3D,
  onStartGuidedFirstGame,
  onOpenProject,
  onCreatePresetGame,
  onRenameProject,
  onDuplicateProject,
  onDownloadProject,
  onDeleteProject,
  onSyncLocalToCloud,
  onSelectTemplate,
  onDownloadTemplate,
  onPlayCampaign,
  onEditCampaign,
  onOpenTemplatesModal,
  onOpenGallery,
  onOpenDesktopHelp,
  onImportJson,
  onAiCreateGame,
  onOpenFullAiBuilder,
  onStartTutorial,
  onOpenAuth,
  onOpenProfile,
  onOpenSettings,
  onOpenHelp,
  onToggleTheme,
  onToggleMute,
}) => {
  const { t } = useI18n();
  const reducedMotion = usePrefersReducedMotion();
  const [aiIdea, setAiIdea] = useState("");
  const [aiDim, setAiDim] = useState<GameDimension>("2d");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState("");
  const [syncingLocal, setSyncingLocal] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [infoToast, setInfoToast] = useState<string | null>(null);

  // Brief non-blocking intro splash (only once per browser session, skipped under reduced-motion)
  const [showSplash, setShowSplash] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    try {
      if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return false;
      if (window.sessionStorage.getItem("sf_splash_shown") === "1") return false;
      window.sessionStorage.setItem("sf_splash_shown", "1");
      return true;
    } catch {
      return false;
    }
  });
  const [splashFading, setSplashFading] = useState(false);

  // Custom desktop neon cursor glow
  const [cursorPos, setCursorPos] = useState<{ x: number; y: number; visible: boolean }>({
    x: -200,
    y: -200,
    visible: false,
  });

  const fileRef = useRef<HTMLInputElement | null>(null);
  const modeSectionRef = useRef<HTMLElement | null>(null);
  const projectsSectionRef = useRef<HTMLElement | null>(null);
  const modeReveal = useScrollReveal<HTMLElement>();
  const projectsReveal = useScrollReveal<HTMLElement>();

  const showAiTools = aiAvailable && settings.aiEnabled;
  const unlockedAchievementCount = achievements.filter((a) => a.unlockedAt !== null).length;
  const totalXp = completedTutorialCount * 100 + unlockedAchievementCount * 75;
  const userLevel = Math.max(1, Math.floor(totalXp / 150) + 1);
  const xpPct = Math.min(100, Math.max(15, Math.round(((totalXp % 150) / 150) * 100)));

  useEffect(() => {
    if (!showSplash) return;
    const t1 = window.setTimeout(() => setSplashFading(true), 480);
    const t2 = window.setTimeout(() => setShowSplash(false), 820);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [showSplash]);

  useEffect(() => {
    if (reducedMotion || typeof window === "undefined") return;
    const isFinePointer = window.matchMedia?.("(pointer: fine)").matches;
    if (!isFinePointer) return;

    const onMove = (e: MouseEvent) => {
      setCursorPos({ x: e.clientX, y: e.clientY, visible: true });
    };
    const onLeave = () => {
      setCursorPos((prev) => ({ ...prev, visible: false }));
    };
    window.addEventListener("mousemove", onMove, { passive: true });
    window.addEventListener("mouseleave", onLeave);
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseleave", onLeave);
    };
  }, [reducedMotion]);

  const showQuickNotice = (msg: string) => {
    setInfoToast(msg);
    window.setTimeout(() => {
      setInfoToast((curr) => (curr === msg ? null : curr));
    }, 3400);
  };

  const handleIdeaSubmit = async (idea: string, dim: GameDimension) => {
    const clean = idea.trim();
    if (!clean || aiLoading) return;
    setAiLoading(true);
    setAiError(null);
    try {
      if (showAiTools) {
        const timeoutPromise = new Promise<never>((_, reject) =>
          window.setTimeout(() => reject(new Error("AI timeout")), 4500),
        );
        await Promise.race([onAiCreateGame(clean, dim), timeoutPromise]);
      } else {
        await new Promise((resolve) => window.setTimeout(resolve, 480));
        const forged = createPresetGameFromIdea(clean, dim);
        onCreatePresetGame(forged);
      }
      setAiIdea("");
    } catch {
      const forged = createPresetGameFromIdea(clean, dim);
      onCreatePresetGame(forged);
      setAiIdea("");
    } finally {
      setAiLoading(false);
    }
  };

  const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const res = validateImportedProjectJson(String(reader.result || ""));
      if (!res.ok) {
        setImportError(res.message);
      } else {
        onImportJson(res.project);
      }
    };
    reader.onerror = () => {
      setImportError("Could not read that file from your computer.");
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  const commitRename = async (projectId: string) => {
    if (renameDraft.trim()) {
      await onRenameProject(projectId, renameDraft.trim());
    }
    setRenamingId(null);
    setRenameDraft("");
  };

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: reducedMotion ? "auto" : "smooth" });
  };

  const scrollToProjects = () => {
    setMobileMenuOpen(false);
    projectsSectionRef.current?.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth" });
  };

  const modeCards = [
    {
      title: t("new2DTitle"),
      desc: t("new2DDesc"),
      accent: "#22d3ee",
      icon: Gamepad2,
      testId: "new-2d-btn",
      tag: "CANVAS 2D",
      actionLabel: "Launch 2D Studio",
      onClick: onNew2D,
    },
    {
      title: t("new3DTitle"),
      desc: t("new3DDesc"),
      accent: "#ff9f1c",
      icon: Box,
      testId: "new-3d-btn",
      tag: "WEBGL 3D",
      actionLabel: "Launch 3D Studio",
      onClick: onNew3D,
    },
    {
      title: t("fromTemplateTitle"),
      desc: t("fromTemplateDesc"),
      accent: "#a855f7",
      icon: LayoutTemplate,
      testId: "open-templates-btn",
      tag: "8 WORLDS",
      actionLabel: "Browse Templates",
      onClick: onOpenTemplatesModal,
    },
    {
      title: t("myProjectsTitle"),
      desc: `${projects.length} ${projects.length === 1 ? "game" : "games"} · ${cloudSynced ? t("cloudAccountSynced") : t("guestModeSaved")}`,
      accent: "#ff4d8d",
      icon: FolderOpen,
      testId: "mode-my-projects-btn",
      tag: cloudSynced ? "CLOUD SYNCED" : "LOCAL SAVE",
      actionLabel: "Jump to Projects",
      onClick: scrollToProjects,
    },
  ];

  return (
    <div className="home-arcade-root min-h-screen overflow-x-clip bg-slate-50 dark:bg-[#070b14] text-slate-900 dark:text-slate-100 flex flex-col relative selection:bg-cyan-400 selection:text-slate-950">
      {/* Custom Desktop Neon Cursor Glow (pointer: fine only, non-blocking) */}
      {!reducedMotion && cursorPos.visible && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed z-50 w-56 h-56 -translate-x-1/2 -translate-y-1/2 rounded-full opacity-20 dark:opacity-25 blur-3xl transition-opacity duration-200"
          style={{
            left: cursorPos.x,
            top: cursorPos.y,
            background: "radial-gradient(circle, rgba(34,211,238,0.65), rgba(168,85,247,0.35), transparent 70%)",
          }}
        />
      )}

      {/* Brief Non-Blocking Intro Splash (< 900ms, pointer-events-none so clicks always pass through) */}
      {showSplash && (
        <div
          aria-hidden="true"
          className={`pointer-events-none fixed inset-0 z-50 bg-[#070b14] flex flex-col items-center justify-center gap-4 transition-opacity duration-300 ${
            splashFading ? "opacity-0" : "opacity-100"
          }`}
        >
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#ff9f1c] to-[#ff4d8d] flex items-center justify-center text-slate-950 shadow-[0_0_25px_rgba(255,159,28,0.6)]">
              <Sparkles className="w-6 h-6" />
            </div>
            <span className="font-arcade text-2xl font-black tracking-wider text-white">
              SparkForge
            </span>
          </div>
          <div className="w-56 space-y-1.5 text-center">
            <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
              <div className="sf-splash-progress h-full w-full bg-gradient-to-r from-[#ff9f1c] via-[#ff4d8d] to-[#22d3ee]" />
            </div>
            <div className="font-pixel text-[8px] text-cyan-300 tracking-widest uppercase">
              Loading SparkForge...
            </div>
          </div>
        </div>
      )}

      {/* 1. STICKY GLASS NAVBAR */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 dark:border-cyan-500/20 bg-white/85 dark:bg-[#070b14]/82 backdrop-blur-xl px-4 sm:px-6 py-3">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
          {/* Logo */}
          <button
            type="button"
            onClick={scrollToTop}
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0 cursor-pointer group"
          >
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#ff9f1c] via-[#ff4d8d] to-[#a855f7] flex items-center justify-center text-slate-950 shadow-[0_0_18px_rgba(255,159,28,0.45)] group-hover:scale-105 transition-transform">
              <Sparkles className="w-5 h-5" />
            </div>
            <span className="font-arcade text-lg sm:text-xl font-extrabold tracking-tight bg-gradient-to-r from-slate-950 to-slate-700 dark:from-white dark:to-cyan-300 bg-clip-text text-transparent">
              SparkForge
            </span>
          </button>

          {/* Desktop Navigation Links */}
          <nav className="hidden lg:flex items-center gap-5 text-xs xl:text-sm font-semibold text-slate-600 dark:text-slate-300">
            <button
              type="button"
              onClick={scrollToTop}
              className="hover:text-[#22d3ee] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Home
            </button>
            <button
              type="button"
              onClick={() => {
                audioEngine.playUiClick();
                onOpenTemplatesModal();
              }}
              className="hover:text-[#22d3ee] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t("navTemplates")}
            </button>
            <button
              type="button"
              data-testid="home-community-btn"
              onClick={() => {
                audioEngine.playUiClick();
                onOpenGallery();
              }}
              className="hover:text-[#22d3ee] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t("navCommunityGallery")}
            </button>
            <button
              type="button"
              onClick={() => {
                audioEngine.playUiClick();
                scrollToProjects();
              }}
              className="hover:text-[#22d3ee] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t("navMyProjects")}
            </button>
            <button
              type="button"
              onClick={() => {
                audioEngine.playUiClick();
                onStartTutorial();
              }}
              className="hover:text-[#22d3ee] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t("navTutorial")}
            </button>
            <button
              type="button"
              data-testid="home-desktop-help-btn"
              onClick={() => {
                audioEngine.playUiClick();
                onOpenDesktopHelp();
              }}
              className="hover:text-[#22d3ee] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t("download")}
            </button>
          </nav>

          {/* Right Action Controls */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <div className="hidden sm:block">
              <LanguageSelector compact />
            </div>

            <button
              type="button"
              data-testid="home-mute-btn"
              onClick={() => {
                onToggleMute();
                if (settings.soundMuted) {
                  window.setTimeout(() => audioEngine.playUiClick(), 20);
                }
              }}
              title={settings.soundMuted ? "Unmute UI & game sounds" : "Mute UI & game sounds"}
              aria-label={settings.soundMuted ? "Unmute sound" : "Mute sound"}
              className="hidden sm:inline-flex p-2 rounded-lg border border-slate-200 dark:border-white/15 bg-white/60 dark:bg-white/5 hover:border-[#22d3ee] transition-colors cursor-pointer"
            >
              {settings.soundMuted ? (
                <VolumeX className="w-4 h-4 text-rose-400" />
              ) : (
                <Volume2 className="w-4 h-4 text-[#22d3ee]" />
              )}
            </button>

            <button
              type="button"
              data-testid="home-theme-btn"
              onClick={() => {
                audioEngine.playUiClick();
                onToggleTheme();
              }}
              title="Switch dark or light theme"
              aria-label="Switch dark or light theme"
              className="hidden sm:inline-flex p-2 rounded-lg border border-slate-200 dark:border-white/15 bg-white/60 dark:bg-white/5 hover:border-[#ff9f1c] transition-colors cursor-pointer"
            >
              {settings.theme === "dark" ? (
                <Sun className="w-4 h-4 text-[#ff9f1c]" />
              ) : (
                <Moon className="w-4 h-4 text-slate-700" />
              )}
            </button>

            <button
              type="button"
              data-testid="home-settings-btn"
              onClick={() => {
                audioEngine.playUiClick();
                onOpenSettings();
              }}
              title="Settings & Accessibility"
              aria-label="Open settings"
              className="hidden sm:inline-flex p-2 rounded-lg border border-slate-200 dark:border-white/15 bg-white/60 dark:bg-white/5 hover:border-[#a855f7] transition-colors cursor-pointer"
            >
              <Settings className="w-4 h-4" />
            </button>

            {/* Profile Level + XP Chip */}
            <button
              type="button"
              data-testid="home-profile-btn"
              onClick={() => {
                audioEngine.playUiClick();
                onOpenProfile();
              }}
              title="Open Profile & Tutorial Progress"
              className="inline-flex items-center gap-1.5 sm:gap-2 px-2 sm:px-3 py-1.5 rounded-lg border border-slate-200 dark:border-cyan-400/30 bg-white/70 dark:bg-white/5 hover:border-[#22d3ee] text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
            >
              {user?.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={profileName}
                  referrerPolicy="no-referrer"
                  className="w-4 h-4 sm:w-5 sm:h-5 rounded-full object-cover"
                />
              ) : (
                <UserIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#22d3ee]" />
              )}
              <div className="hidden md:flex flex-col items-start leading-none gap-1">
                <span className="text-[11px] font-bold">
                  {user ? profileName || t("profile") : `Level ${userLevel}`}
                </span>
                <span className="w-14 h-1 rounded-full bg-slate-200 dark:bg-white/15 overflow-hidden block">
                  <span
                    className="block h-full bg-gradient-to-r from-[#ff9f1c] to-[#22d3ee]"
                    style={{ width: `${xpPct}%` }}
                  />
                </span>
              </div>
              <span className="text-[11px] text-slate-500 dark:text-cyan-300 tabular-nums font-bold">
                {completedTutorialCount}/{TUTORIAL_MODULES.length}
              </span>
            </button>

            {!user && (
              <button
                type="button"
                data-testid="home-signin-btn"
                onClick={() => {
                  audioEngine.playUiClick();
                  onOpenAuth();
                }}
                className="inline-flex items-center gap-1 px-2.5 sm:px-4 py-1.5 sm:py-2 rounded-lg bg-gradient-to-r from-[#22d3ee] to-[#38bdf8] text-slate-950 text-xs font-bold shadow-[0_0_18px_rgba(34,211,238,0.35)] hover:brightness-110 transition-all whitespace-nowrap cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5" />
                {t("signIn")}
              </button>
            )}

            <button
              type="button"
              data-testid="home-mobile-menu-btn"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
              className="lg:hidden p-2 rounded-lg border border-slate-200 dark:border-white/15 bg-white/60 dark:bg-white/5 cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer Menu */}
        {mobileMenuOpen && (
          <div className="lg:hidden mt-3 pt-3 border-t border-slate-200 dark:border-white/10 space-y-2 pb-2">
            <div className="grid grid-cols-2 gap-2 text-xs font-semibold">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  scrollToTop();
                }}
                className="px-3 py-2.5 rounded-lg bg-slate-100 dark:bg-white/5 text-left"
              >
                Home
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenTemplatesModal();
                }}
                className="px-3 py-2.5 rounded-lg bg-slate-100 dark:bg-white/5 text-left"
              >
                {t("navTemplates")}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenGallery();
                }}
                className="px-3 py-2.5 rounded-lg bg-slate-100 dark:bg-white/5 text-left"
              >
                {t("navCommunityGallery")}
              </button>
              <button
                type="button"
                onClick={scrollToProjects}
                className="px-3 py-2.5 rounded-lg bg-slate-100 dark:bg-white/5 text-left"
              >
                {t("navMyProjects")}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onStartTutorial();
                }}
                className="px-3 py-2.5 rounded-lg bg-slate-100 dark:bg-white/5 text-left"
              >
                {t("navTutorial")}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenDesktopHelp();
                }}
                className="px-3 py-2.5 rounded-lg bg-slate-100 dark:bg-white/5 text-left"
              >
                {t("desktopHelpOption")}
              </button>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 sm:hidden">
              <LanguageSelector compact />
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={onToggleMute}
                  className="px-2.5 py-2 rounded-lg border border-slate-300 dark:border-white/15 text-xs font-semibold inline-flex items-center gap-1"
                >
                  {settings.soundMuted ? <VolumeX className="w-3.5 h-3.5 text-rose-400" /> : <Volume2 className="w-3.5 h-3.5 text-[#22d3ee]" />}
                  {settings.soundMuted ? "Muted" : "Sound"}
                </button>
                <button
                  type="button"
                  onClick={onToggleTheme}
                  className="px-2.5 py-2 rounded-lg border border-slate-300 dark:border-white/15 text-xs font-semibold inline-flex items-center gap-1"
                >
                  {settings.theme === "dark" ? <Sun className="w-3.5 h-3.5 text-[#ff9f1c]" /> : <Moon className="w-3.5 h-3.5" />}
                  Theme
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenSettings();
                  }}
                  className="px-2.5 py-2 rounded-lg border border-slate-300 dark:border-white/15 text-xs font-semibold"
                >
                  Settings
                </button>
              </div>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1 flex flex-col gap-16 sm:gap-20 pb-20">
        {/* 2. HERO SECTION (Immediate Above-the-Fold Paint) */}
        <HeroCanvasPreview
          onStartCreating={onStartGuidedFirstGame}
          onPlayDemo={() => onPlayCampaign("spark_quest")}
          onScrollDown={() =>
            modeSectionRef.current?.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth" })
          }
        />

        {/* 3. LIVE STATS STRIP */}
        <Suspense fallback={<SectionSuspenseFallback />}>
          <LazyLiveStatsStrip />
        </Suspense>

        {/* 4. CHOOSE YOUR MODE (4 Tall Neon Cards) */}
        <section
          ref={(node) => {
            modeSectionRef.current = node;
            modeReveal.ref.current = node;
          }}
          className={`sf-reveal ${modeReveal.revealed ? "sf-revealed" : ""} max-w-7xl w-full mx-auto px-4 sm:px-6 space-y-6`}
        >
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <span className="font-pixel text-[10px] text-[#ff9f1c] uppercase tracking-widest">
                CHOOSE YOUR MODE
              </span>
              <h2 className="font-arcade text-2xl sm:text-3xl font-bold text-slate-950 dark:text-white mt-1">
                Launch Your Studio
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
              Start fresh in 2D or 3D, remix a starter world, or resume saved projects.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
            {modeCards.map((card) => {
              const Icon = card.icon;
              return (
                <button
                  key={card.testId}
                  type="button"
                  data-testid={card.testId}
                  onMouseEnter={() => audioEngine.playUiHover()}
                  onClick={() => {
                    audioEngine.playUiClick();
                    card.onClick();
                  }}
                  className="group relative text-left p-6 rounded-2xl bg-white dark:bg-[#0e1526]/90 border-2 border-slate-200 dark:border-white/10 hover:-translate-y-1.5 transition-all duration-200 flex flex-col justify-between min-h-[220px] cursor-pointer overflow-hidden shadow-sm hover:shadow-xl"
                  style={{
                    borderColor: undefined,
                  }}
                >
                  <div
                    className="pointer-events-none absolute -top-12 -right-12 w-32 h-32 rounded-full blur-2xl opacity-15 group-hover:opacity-35 transition-opacity"
                    style={{ backgroundColor: card.accent }}
                    aria-hidden="true"
                  />
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-5">
                      <div
                        className="w-12 h-12 rounded-xl flex items-center justify-center border transition-transform group-hover:scale-110"
                        style={{
                          backgroundColor: `${card.accent}1a`,
                          borderColor: `${card.accent}55`,
                          color: card.accent,
                        }}
                      >
                        <Icon className="w-6 h-6" />
                      </div>
                      <span
                        className="font-pixel text-[8px] px-2 py-1 rounded border"
                        style={{
                          color: card.accent,
                          borderColor: `${card.accent}45`,
                          backgroundColor: `${card.accent}12`,
                        }}
                      >
                        {card.tag}
                      </span>
                    </div>

                    <div className="font-arcade font-bold text-lg text-slate-950 dark:text-white">
                      {card.title}
                    </div>
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1.5 leading-relaxed">
                      {card.desc}
                    </p>
                  </div>

                  <div
                    className="mt-5 pt-3 border-t border-slate-100 dark:border-white/10 flex items-center justify-between text-xs font-bold"
                    style={{ color: card.accent }}
                  >
                    <span>{card.actionLabel}</span>
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* 5. FEATURED GAMES CAROUSEL */}
        <Suspense fallback={<SectionSuspenseFallback />}>
          <LazyFeaturedGamesCarousel
            onPlayCampaign={onPlayCampaign}
            onEditCampaign={onEditCampaign}
            onSelectTemplate={onSelectTemplate}
            onDownloadTemplate={onDownloadTemplate}
            onOpenGallery={onOpenGallery}
          />
        </Suspense>

        {/* 6. AI GAME MAKER HIGHLIGHT */}
        <Suspense fallback={<SectionSuspenseFallback />}>
          <LazyAiGameMakerSection
            showAiTools={showAiTools}
            aiAvailable={aiAvailable}
            aiIdea={aiIdea}
            aiDim={aiDim}
            aiLoading={aiLoading}
            aiError={aiError}
            onChangeIdea={setAiIdea}
            onChangeDim={setAiDim}
            onSubmitIdea={handleIdeaSubmit}
            onOpenSettings={onOpenSettings}
            onOpenFullAiBuilder={onOpenFullAiBuilder}
          />
        </Suspense>

        {/* 7. POWER FEATURES GRID */}
        <Suspense fallback={<SectionSuspenseFallback />}>
          <LazyPowerFeaturesSection />
        </Suspense>

        {/* 8. HOW IT WORKS (3-STEP TIMELINE) */}
        <Suspense fallback={<SectionSuspenseFallback />}>
          <LazyHowItWorksSection />
        </Suspense>

        {/* 9. COMMUNITY SHOWCASE */}
        <Suspense fallback={<SectionSuspenseFallback />}>
          <LazyCommunityShowcaseSection onOpenGallery={onOpenGallery} />
        </Suspense>

        {/* 10. ACHIEVEMENTS / PROGRESS TEASER */}
        <Suspense fallback={<SectionSuspenseFallback />}>
          <LazyAchievementsTeaserSection
            achievements={achievements}
            completedTutorialCount={completedTutorialCount}
            onOpenProfile={onOpenProfile}
          />
        </Suspense>

        {/* MY PROJECTS WORKSPACE SECTION (Preserves Cloud Sync, Import JSON, Rename, Duplicate, Download, Delete) */}
        <section
          ref={(node) => {
            projectsSectionRef.current = node;
            projectsReveal.ref.current = node;
          }}
          id="my-projects-section"
          data-testid="my-projects-section"
          className={`sf-reveal ${projectsReveal.revealed ? "sf-revealed" : ""} max-w-7xl w-full mx-auto px-4 sm:px-6 space-y-4`}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="font-arcade text-2xl font-bold text-slate-950 dark:text-white">
                {t("myProjectsTitle")}
              </h2>
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10">
                {cloudSynced ? (
                  <>
                    <Cloud className="w-3.5 h-3.5 text-emerald-500" />
                    {t("cloudAccountSynced")}
                  </>
                ) : (
                  <>
                    <HardDrive className="w-3.5 h-3.5 text-[#22d3ee]" />
                    {t("guestModeSaved")}
                  </>
                )}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {cloudSynced && localUnsyncedCount > 0 && (
                <button
                  type="button"
                  disabled={syncingLocal}
                  onClick={async () => {
                    setSyncingLocal(true);
                    try {
                      await onSyncLocalToCloud();
                    } finally {
                      setSyncingLocal(false);
                    }
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-500/15 border border-emerald-500/40 text-emerald-600 dark:text-emerald-400 text-xs font-semibold hover:bg-emerald-500/25 disabled:opacity-50 cursor-pointer"
                >
                  <CloudUpload className="w-3.5 h-3.5" />
                  {syncingLocal
                    ? "Uploading..."
                    : `Upload ${localUnsyncedCount} Local ${localUnsyncedCount === 1 ? "Game" : "Games"}`}
                </button>
              )}

              {!user && (
                <button
                  type="button"
                  onClick={() => {
                    audioEngine.playUiClick();
                    onOpenAuth();
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-amber-500/50 text-amber-600 dark:text-[#ff9f1c] text-xs font-semibold hover:bg-amber-500/10 cursor-pointer"
                >
                  <Cloud className="w-3.5 h-3.5" />
                  {t("syncAcrossDevices")}
                </button>
              )}

              <input
                ref={fileRef}
                type="file"
                accept=".json,application/json"
                onChange={handleFileImport}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-white/15 text-xs font-semibold hover:border-[#22d3ee] transition-colors cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                {t("importBackup")}
              </button>
              <button
                type="button"
                onClick={() => {
                  audioEngine.playUiClick();
                  onNew2D();
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#ff9f1c] text-slate-950 text-xs font-bold hover:brightness-110 transition-all cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                {t("newProject")}
              </button>
            </div>
          </div>

          {user && !user.emailVerified && (
            <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/40 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span>
                Signed in as <strong>{user.email}</strong>. Verify your email from Profile to enable cloud saving across devices — saving locally meanwhile.
              </span>
              <button
                type="button"
                onClick={onOpenProfile}
                className="px-3 py-1 rounded-md bg-[#ff9f1c] text-slate-950 font-semibold cursor-pointer"
              >
                Verify in Profile
              </button>
            </div>
          )}

          {projects.length === 0 ? (
            <div className="p-8 rounded-2xl border border-dashed border-slate-300 dark:border-white/15 bg-white/50 dark:bg-white/[0.02] text-center">
              <p className="text-sm text-slate-600 dark:text-slate-400">
                {t("emptyProjectsHint")}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {projects.map((p) => {
                const isRenaming = renamingId === p.id;
                return (
                  <div
                    key={p.id}
                    data-testid={`project-card-${p.id}`}
                    className="p-4 rounded-2xl bg-white dark:bg-[#0e1526]/90 border border-slate-200 dark:border-white/10 hover:border-[#22d3ee]/60 transition-colors flex flex-col justify-between gap-3"
                  >
                    {isRenaming ? (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          void commitRename(p.id);
                        }}
                        className="flex items-center gap-1.5"
                      >
                        <input
                          type="text"
                          autoFocus
                          value={renameDraft}
                          onChange={(e) => setRenameDraft(e.target.value)}
                          maxLength={120}
                          aria-label={`New title for ${p.title}`}
                          className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-[#070b14] border border-[#22d3ee] text-sm font-semibold focus:outline-none"
                        />
                        <button
                          type="submit"
                          aria-label="Save project name"
                          className="p-1.5 rounded-lg bg-emerald-500 text-slate-950 hover:bg-emerald-400"
                        >
                          <Check className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setRenamingId(null);
                            setRenameDraft("");
                          }}
                          aria-label="Cancel rename"
                          className="p-1.5 rounded-lg border border-slate-300 dark:border-white/15 text-slate-500"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </form>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onOpenProject(p)}
                        className="text-left min-w-0 cursor-pointer"
                      >
                        <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                          <span className="font-pixel text-[8px] px-1.5 py-0.5 rounded bg-cyan-500/15 text-[#22d3ee]">
                            {p.dimension.toUpperCase()}
                          </span>
                          <span>
                            {p.scenes.length} {p.scenes.length === 1 ? "Scene" : "Scenes"}
                          </span>
                        </div>
                        <div className="font-arcade font-bold text-base truncate text-slate-950 dark:text-white mt-1.5">
                          {p.title}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                          Updated {new Date(p.updatedAt).toLocaleDateString()}
                        </div>
                      </button>
                    )}

                    <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-slate-100 dark:border-white/10">
                      <button
                        type="button"
                        onClick={() => {
                          audioEngine.playUiClick();
                          onOpenProject(p);
                        }}
                        className="text-xs font-bold text-[#ff9f1c] hover:underline cursor-pointer"
                      >
                        {t("openEditor")}
                      </button>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onDownloadProject(p)}
                          aria-label={`Download ${p.title}`}
                          title="Download playable HTML game"
                          className="p-1.5 rounded-lg text-slate-500 hover:text-emerald-500 hover:bg-emerald-500/10 transition-colors cursor-pointer"
                        >
                          <Download className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setRenamingId(p.id);
                            setRenameDraft(p.title);
                          }}
                          aria-label={`Rename ${p.title}`}
                          title="Rename project"
                          className="p-1.5 rounded-lg text-slate-500 hover:text-[#22d3ee] hover:bg-cyan-500/10 transition-colors cursor-pointer"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void onDuplicateProject(p)}
                          aria-label={`Duplicate ${p.title}`}
                          title="Duplicate project"
                          className="p-1.5 rounded-lg text-slate-500 hover:text-[#ff9f1c] hover:bg-amber-500/10 transition-colors cursor-pointer"
                        >
                          <Copy className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void onDeleteProject(p.id)}
                          aria-label={`Delete ${p.title}`}
                          title="Delete project"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* 11. FINAL CALL TO ACTION */}
        <Suspense fallback={<SectionSuspenseFallback />}>
          <LazyFinalCtaSection onStartCreatingNow={onStartGuidedFirstGame} />
        </Suspense>
      </main>

      {/* 12. RICH GAMING PLATFORM FOOTER */}
      <footer className="border-t border-slate-200 dark:border-cyan-500/20 bg-white/80 dark:bg-[#050811] text-slate-600 dark:text-slate-400 px-4 sm:px-6 pt-12 pb-16">
        <div className="max-w-7xl mx-auto space-y-10">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-8">
            {/* Brand Column */}
            <div className="lg:col-span-2 space-y-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#ff9f1c] to-[#ff4d8d] flex items-center justify-center text-slate-950">
                  <Sparkles className="w-4 h-4" />
                </div>
                <span className="font-arcade text-lg font-bold text-slate-950 dark:text-white">
                  SparkForge
                </span>
              </div>
              <p className="text-xs leading-relaxed max-w-xs">
                Build, play, and share 2D &amp; 3D browser games with visual When / Then blocks, custom characters, and one-click offline HTML exports.
              </p>

              {/* Social Icons */}
              <div className="flex items-center gap-2 pt-1">
                {[
                  {
                    label: "GitHub",
                    msg: "SparkForge projects export cleanly as standard web HTML, JSON, and JS.",
                    path: "M12 2C6.48 2 2 6.58 2 12.26c0 4.54 2.87 8.39 6.84 9.75.5.09.68-.22.68-.49 0-.24-.01-1.05-.01-1.91-2.78.62-3.37-1.2-3.37-1.2-.45-1.18-1.11-1.5-1.11-1.5-.91-.64.07-.63.07-.63 1 .07 1.53 1.06 1.53 1.06.9 1.57 2.35 1.12 2.92.85.09-.67.35-1.12.63-1.38-2.22-.26-4.56-1.14-4.56-5.08 0-1.12.39-2.04 1.03-2.76-.1-.26-.45-1.31.1-2.72 0 0 .84-.28 2.75 1.05a9.35 9.35 0 0 1 5 0c1.91-1.33 2.75-1.05 2.75-1.05.55 1.41.2 2.46.1 2.72.64.72 1.03 1.64 1.03 2.76 0 3.95-2.34 4.82-4.57 5.07.36.32.68.94.68 1.9 0 1.37-.01 2.48-.01 2.82 0 .27.18.59.69.49A10.03 10.03 0 0 0 22 12.26C22 6.58 17.52 2 12 2Z",
                  },
                  {
                    label: "Discord",
                    msg: "Share your exported SparkForge HTML games and remixes with friends on Discord!",
                    path: "M20.32 4.37a19.8 19.8 0 0 0-4.9-1.52.07.07 0 0 0-.08.04c-.21.38-.44.87-.61 1.25a18.27 18.27 0 0 0-5.46 0 12.6 12.6 0 0 0-.62-1.25.08.08 0 0 0-.08-.04 19.74 19.74 0 0 0-4.9 1.52.07.07 0 0 0-.03.03C.53 9.04-.32 13.58.1 18.06a.08.08 0 0 0 .03.05 19.9 19.9 0 0 0 6 3.03.08.08 0 0 0 .08-.03c.46-.63.87-1.3 1.22-2a.08.08 0 0 0-.04-.11 13.1 13.1 0 0 1-1.87-.9.08.08 0 0 1-.01-.13c.13-.09.25-.19.37-.29a.08.08 0 0 1 .08-.01c3.93 1.8 8.18 1.8 12.06 0a.08.08 0 0 1 .08.01c.12.1.25.2.37.29a.08.08 0 0 1-.01.13c-.6.35-1.22.65-1.87.9a.08.08 0 0 0-.04.1c.36.7.77 1.37 1.22 2a.08.08 0 0 0 .08.03 19.83 19.83 0 0 0 6-3.03.08.08 0 0 0 .03-.05c.5-5.18-.84-9.68-3.55-13.66a.06.06 0 0 0-.03-.03ZM8.02 15.33c-1.18 0-2.16-1.08-2.16-2.42 0-1.33.96-2.42 2.16-2.42 1.21 0 2.18 1.1 2.16 2.42 0 1.34-.96 2.42-2.16 2.42Zm7.97 0c-1.18 0-2.16-1.08-2.16-2.42 0-1.33.96-2.42 2.16-2.42 1.21 0 2.18 1.1 2.16 2.42 0 1.34-.95 2.42-2.16 2.42Z",
                  },
                  {
                    label: "X",
                    msg: "Tag your playable HTML & itch.io builds with #MadeWithSparkForge!",
                    path: "M18.24 2.25h3.31l-7.23 8.26 8.5 11.24h-6.66l-5.21-6.82-5.97 6.82H1.67l7.73-8.84L1.25 2.25h6.83l4.71 6.23 5.45-6.23Zm-1.16 17.52h1.83L7.08 4.13H5.12l11.96 15.64Z",
                  },
                  {
                    label: "YouTube",
                    msg: "Launch the 5-Min Interactive Tutorial anytime right inside SparkForge.",
                    path: "M21.58 7.19a2.75 2.75 0 0 0-1.94-1.95C17.93 4.78 12 4.78 12 4.78s-5.93 0-7.64.46A2.75 2.75 0 0 0 2.42 7.2 28.7 28.7 0 0 0 2 12a28.7 28.7 0 0 0 .42 4.81 2.75 2.75 0 0 0 1.94 1.95c1.71.46 7.64.46 7.64.46s5.93 0 7.64-.46a2.75 2.75 0 0 0 1.94-1.95A28.7 28.7 0 0 0 22 12a28.7 28.7 0 0 0-.42-4.81ZM10 15.11V8.89L15.4 12 10 15.11Z",
                  },
                ].map((social) => (
                  <button
                    key={social.label}
                    type="button"
                    aria-label={social.label}
                    onClick={() => {
                      audioEngine.playUiClick();
                      showQuickNotice(social.msg);
                    }}
                    className="p-2 rounded-lg bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 hover:border-[#22d3ee] hover:text-[#22d3ee] transition-colors cursor-pointer"
                  >
                    <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                      <path d={social.path} />
                    </svg>
                  </button>
                ))}
              </div>
            </div>

            {/* Product */}
            <div className="space-y-2.5 text-xs">
              <div className="font-arcade font-bold text-slate-950 dark:text-white uppercase tracking-wider">
                Product
              </div>
              <ul className="space-y-2">
                <li>
                  <button type="button" onClick={onNew2D} className="hover:text-[#22d3ee] cursor-pointer">
                    2D Game Studio
                  </button>
                </li>
                <li>
                  <button type="button" onClick={onNew3D} className="hover:text-[#22d3ee] cursor-pointer">
                    3D World Studio
                  </button>
                </li>
                <li>
                  <button type="button" onClick={onOpenTemplatesModal} className="hover:text-[#22d3ee] cursor-pointer">
                    {t("navTemplates")}
                  </button>
                </li>
                <li>
                  <button type="button" onClick={onOpenDesktopHelp} className="hover:text-[#22d3ee] cursor-pointer">
                    {t("desktopHelpOption")}
                  </button>
                </li>
              </ul>
            </div>

            {/* Learn */}
            <div className="space-y-2.5 text-xs">
              <div className="font-arcade font-bold text-slate-950 dark:text-white uppercase tracking-wider">
                Learn
              </div>
              <ul className="space-y-2">
                <li>
                  <button type="button" onClick={onStartGuidedFirstGame} className="hover:text-[#22d3ee] cursor-pointer">
                    60s Guided Game
                  </button>
                </li>
                <li>
                  <button type="button" onClick={onStartTutorial} className="hover:text-[#22d3ee] cursor-pointer">
                    {t("navTutorial")}
                  </button>
                </li>
                <li>
                  <button type="button" onClick={onOpenHelp} className="hover:text-[#22d3ee] cursor-pointer">
                    {t("helpAndShortcuts")}
                  </button>
                </li>
                <li>
                  <button type="button" onClick={onOpenProfile} className="hover:text-[#22d3ee] cursor-pointer">
                    Achievements &amp; XP
                  </button>
                </li>
              </ul>
            </div>

            {/* Community */}
            <div className="space-y-2.5 text-xs">
              <div className="font-arcade font-bold text-slate-950 dark:text-white uppercase tracking-wider">
                Community
              </div>
              <ul className="space-y-2">
                <li>
                  <button type="button" onClick={() => onOpenGallery()} className="hover:text-[#22d3ee] cursor-pointer">
                    {t("navCommunityGallery")}
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => onPlayCampaign("spark_quest")} className="hover:text-[#22d3ee] cursor-pointer">
                    Spark Quest Demo
                  </button>
                </li>
                <li>
                  <button type="button" onClick={scrollToProjects} className="hover:text-[#22d3ee] cursor-pointer">
                    {t("navMyProjects")}
                  </button>
                </li>
                <li>
                  <button type="button" onClick={onOpenAuth} className="hover:text-[#22d3ee] cursor-pointer">
                    Cloud Sync Account
                  </button>
                </li>
              </ul>
            </div>

            {/* Legal & Language */}
            <div className="space-y-2.5 text-xs">
              <div className="font-arcade font-bold text-slate-950 dark:text-white uppercase tracking-wider">
                Legal &amp; Prefs
              </div>
              <ul className="space-y-2">
                <li>
                  <button
                    type="button"
                    onClick={() =>
                      showQuickNotice(
                        "Privacy First: Guest projects stay locally in your browser. Cloud sync runs only when you verify and sign in.",
                      )
                    }
                    className="hover:text-[#22d3ee] cursor-pointer"
                  >
                    Privacy &amp; Local Data
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() =>
                      showQuickNotice(
                        "Exported HTML games belong 100% to you and run completely offline or on itch.io.",
                      )
                    }
                    className="hover:text-[#22d3ee] cursor-pointer"
                  >
                    Creator Ownership
                  </button>
                </li>
                <li>
                  <button type="button" onClick={onOpenSettings} className="hover:text-[#22d3ee] cursor-pointer">
                    Accessibility Settings
                  </button>
                </li>
              </ul>
              <div className="pt-1">
                <LanguageSelector compact />
              </div>
            </div>
          </div>

          <div className="pt-6 border-t border-slate-200 dark:border-white/10 flex flex-wrap items-center justify-between gap-4 text-xs">
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                Made with SparkForge
              </span>
              <span aria-hidden="true">·</span>
              <span>{t("footerTagline")}</span>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onOpenHelp}
                className="inline-flex items-center gap-1 hover:text-[#22d3ee] cursor-pointer"
              >
                <HelpCircle className="w-3.5 h-3.5" />
                {t("helpAndShortcuts")}
              </button>
              <button
                type="button"
                onClick={scrollToTop}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/15 hover:border-[#22d3ee] hover:text-[#22d3ee] transition-colors cursor-pointer"
              >
                <ArrowUp className="w-3.5 h-3.5" />
                Back to top
              </button>
            </div>
          </div>
        </div>
      </footer>

      {/* Floating Quick Tutorial Action Button (Bottom-Left so it never overlaps FeedbackWidget on Bottom-Right) */}
      <button
        type="button"
        data-testid="floating-quick-tutorial-btn"
        onClick={() => {
          audioEngine.playUiClick();
          onStartTutorial();
        }}
        className="fixed bottom-4 left-4 z-40 inline-flex items-center gap-2 px-3.5 py-2.5 rounded-full bg-gradient-to-r from-[#ff9f1c] to-[#ff6b35] text-slate-950 font-arcade font-bold text-xs shadow-[0_6px_24px_rgba(255,159,28,0.4)] hover:brightness-110 transition-all cursor-pointer"
      >
        <Rocket className="w-3.5 h-3.5" />
        <span className="hidden sm:inline">{t("quickTutorial")}</span>
      </button>

      {infoToast && (
        <div className="fixed bottom-16 left-4 z-50 max-w-sm bg-slate-900 dark:bg-[#0e1526] text-white px-4 py-3 rounded-xl shadow-2xl border border-cyan-400/40 text-xs leading-relaxed">
          {infoToast}
        </div>
      )}

      {importError && (
        <ImportErrorModal message={importError} onClose={() => setImportError(null)} />
      )}
    </div>
  );
};
