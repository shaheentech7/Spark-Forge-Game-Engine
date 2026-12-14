import React, { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  Award,
  Blocks,
  Box,
  ChevronLeft,
  ChevronRight,
  Code2,
  Download,
  Flame,
  Gamepad2,
  Globe,
  Heart,
  Layers,
  Lock,
  Paintbrush,
  Play,
  Rocket,
  Sparkles,
  Star,
  Trophy,
  Wand2,
  Wrench,
} from "lucide-react";
import { Achievement, GameDimension } from "../../types/game";
import { FEATURED_CAMPAIGNS, FeaturedCampaignId } from "../../campaigns/featuredCampaigns";
import { GAME_TEMPLATES } from "../../templates/presets";
import { TUTORIAL_MODULES } from "../../engine/tutorials";
import { audioEngine } from "../../engine/audio";
import {
  COMMUNITY_SHOWCASE_GAMES,
  getTemplateThumbnailSvg,
  usePrefersReducedMotion,
  useScrollReveal,
} from "./homeHelpers";

interface CountUpStatProps {
  end: number;
  suffix: string;
  label: string;
  accent: string;
  staticDisplay?: string;
}

const CountUpStat: React.FC<CountUpStatProps> = ({
  end,
  suffix,
  label,
  accent,
  staticDisplay,
}) => {
  const reducedMotion = usePrefersReducedMotion();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [value, setValue] = useState<number>(reducedMotion ? end : 0);
  const [hasStarted, setHasStarted] = useState<boolean>(reducedMotion);

  useEffect(() => {
    if (reducedMotion || staticDisplay) return;
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setValue(end);
      return;
    }
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting) && !hasStarted) {
          setHasStarted(true);
          obs.disconnect();
        }
      },
      { threshold: 0.25 },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [end, hasStarted, reducedMotion, staticDisplay]);

  useEffect(() => {
    if (!hasStarted || reducedMotion || staticDisplay) return;
    const duration = 900;
    const start = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(Math.round(end * eased));
      if (progress < 1) {
        raf = window.requestAnimationFrame(tick);
      }
    };
    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [end, hasStarted, reducedMotion, staticDisplay]);

  return (
    <div
      ref={containerRef}
      className="px-5 py-4 rounded-xl bg-white/80 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 backdrop-blur-md text-center"
    >
      <div
        className="font-arcade text-2xl sm:text-3xl font-extrabold tabular-nums"
        style={{ color: accent }}
      >
        {staticDisplay ?? `${value}${suffix}`}
      </div>
      <div className="text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-300 mt-1">
        {label}
      </div>
    </div>
  );
};

export const LiveStatsStrip: React.FC = () => {
  const { ref, revealed } = useScrollReveal<HTMLElement>();
  return (
    <section
      ref={ref}
      className={`sf-reveal ${revealed ? "sf-revealed" : ""} max-w-7xl w-full mx-auto px-4 sm:px-6`}
    >
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <CountUpStat end={190} suffix="+" label="Playable Campaign Levels" accent="#ff9f1c" />
        <CountUpStat end={740} suffix="+" label="Built-in Game Assets" accent="#22d3ee" />
        <CountUpStat end={35} suffix="+" label="Original 2D & 3D Characters" accent="#a855f7" />
        <CountUpStat end={2} suffix="" staticDisplay="2D + 3D" label="Instant Dimension Switch" accent="#ff4d8d" />
      </div>
    </section>
  );
};

interface FeaturedCarouselProps {
  onPlayCampaign: (id: FeaturedCampaignId) => void;
  onEditCampaign: (id: FeaturedCampaignId) => void;
  onSelectTemplate: (templateId: string) => void;
  onDownloadTemplate: (templateId: string) => void;
  onOpenGallery: (gameId?: string) => void;
}

interface CarouselItem {
  id: string;
  kind: "campaign" | "template";
  title: string;
  dimension: GameDimension;
  levelLabel: string;
  stars: number;
  ribbon?: "HOT" | "NEW";
  accent: string;
  description: string;
  thumbnailSrc: string;
}

export const FeaturedGamesCarousel: React.FC<FeaturedCarouselProps> = ({
  onPlayCampaign,
  onEditCampaign,
  onSelectTemplate,
  onDownloadTemplate,
  onOpenGallery,
}) => {
  const { ref, revealed } = useScrollReveal<HTMLElement>();
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [paused, setPaused] = useState(false);
  const [activeDot, setActiveDot] = useState(0);

  const items: CarouselItem[] = [
    ...FEATURED_CAMPAIGNS.map((camp, idx) => ({
      id: camp.id,
      kind: "campaign" as const,
      title: camp.name,
      dimension: camp.dimension,
      levelLabel: camp.levelCountLabel,
      stars: idx === 0 ? 4 : 5,
      ribbon: (idx === 0 ? "HOT" : "NEW") as "HOT" | "NEW",
      accent: camp.dimension === "2d" ? "#22d3ee" : "#a855f7",
      description: camp.description,
      thumbnailSrc: `data:image/svg+xml;utf8,${encodeURIComponent(camp.thumbnailSvg)}`,
    })),
    ...GAME_TEMPLATES.map((tpl, idx) => ({
      id: tpl.id,
      kind: "template" as const,
      title: tpl.name,
      dimension: tpl.dimension,
      levelLabel: tpl.id === "story" ? "2 Scenes" : tpl.genre,
      stars: (idx % 3) + 2,
      ribbon: idx === 0 ? ("HOT" as const) : idx === 6 ? ("NEW" as const) : undefined,
      accent: tpl.accent,
      description: tpl.description,
      thumbnailSrc: getTemplateThumbnailSvg(tpl.id, tpl.name, tpl.accent, tpl.dimension),
    })),
  ];

  const slideBy = (dir: -1 | 1) => {
    const track = trackRef.current;
    if (!track) return;
    const step = 340;
    if (dir === 1 && track.scrollLeft + track.clientWidth >= track.scrollWidth - 24) {
      track.scrollTo({ left: 0, behavior: "smooth" });
      setActiveDot(0);
    } else if (dir === -1 && track.scrollLeft <= 12) {
      track.scrollTo({ left: track.scrollWidth, behavior: "smooth" });
    } else {
      track.scrollBy({ left: dir * step, behavior: "smooth" });
    }
  };

  useEffect(() => {
    if (paused || !revealed) return;
    const timer = window.setInterval(() => {
      slideBy(1);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [paused, revealed]);

  const handleScroll = () => {
    const track = trackRef.current;
    if (!track) return;
    const maxScroll = Math.max(1, track.scrollWidth - track.clientWidth);
    const ratio = track.scrollLeft / maxScroll;
    setActiveDot(Math.min(3, Math.round(ratio * 3)));
  };

  return (
    <section
      ref={ref}
      data-testid="featured-campaigns-section"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className={`sf-reveal ${revealed ? "sf-revealed" : ""} max-w-7xl w-full mx-auto px-4 sm:px-6 space-y-5`}
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="font-pixel text-[10px] text-[#22d3ee] tracking-widest uppercase">
            CURATED ARCADE
          </span>
          <h2 className="font-arcade text-2xl sm:text-3xl font-bold text-slate-950 dark:text-white mt-1">
            Featured Games &amp; Starter Worlds
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Play full multi-level campaigns immediately or open any template copy in the editor.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              audioEngine.playUiClick();
              slideBy(-1);
            }}
            aria-label="Previous featured games"
            className="p-2.5 rounded-xl bg-white dark:bg-white/5 border border-slate-200 dark:border-white/15 hover:border-[#22d3ee] transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              audioEngine.playUiClick();
              slideBy(1);
            }}
            aria-label="Next featured games"
            className="p-2.5 rounded-xl bg-white dark:bg-white/5 border border-slate-200 dark:border-white/15 hover:border-[#22d3ee] transition-colors cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div
        ref={trackRef}
        onScroll={handleScroll}
        className="flex gap-4 overflow-x-auto pb-3 snap-x snap-mandatory scroll-smooth"
      >
        {items.map((item) => {
          const isCampaign = item.kind === "campaign";
          return (
            <article
              key={item.id}
              data-testid={isCampaign ? `featured-card-${item.id}` : `featured-template-${item.id}`}
              className="snap-start shrink-0 w-[300px] sm:w-[330px] rounded-2xl bg-white dark:bg-[#0e1526]/90 border border-slate-200 dark:border-white/10 hover:border-[#22d3ee]/70 hover:shadow-[0_12px_36px_rgba(34,211,238,0.16)] transition-all overflow-hidden flex flex-col"
            >
              <div className="relative h-44 bg-slate-900 overflow-hidden">
                <img
                  src={item.thumbnailSrc}
                  alt={`${item.title} game preview`}
                  loading="lazy"
                  className="w-full h-full object-cover"
                />
                {item.ribbon && (
                  <span
                    className={`absolute top-3 left-3 px-2 py-1 rounded font-pixel text-[8px] tracking-wider shadow-lg ${
                      item.ribbon === "HOT"
                        ? "bg-[#ff4d8d] text-white"
                        : "bg-[#22d3ee] text-slate-950"
                    }`}
                  >
                    {item.ribbon}
                  </span>
                )}
                <span className="absolute top-3 right-3 px-2 py-1 rounded bg-slate-950/80 border border-white/20 font-pixel text-[9px] text-white">
                  {item.dimension.toUpperCase()}
                </span>
              </div>

              <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-[#ff9f1c]">{item.levelLabel}</span>
                    <div className="flex items-center gap-0.5 text-amber-400" aria-label={`Difficulty ${item.stars} out of 5`}>
                      {Array.from({ length: 5 }, (_, sIdx) => (
                        <Star
                          key={sIdx}
                          className={`w-3.5 h-3.5 ${sIdx < item.stars ? "fill-amber-400 text-amber-400" : "text-slate-400/40"}`}
                        />
                      ))}
                    </div>
                  </div>
                  <h3 className="font-arcade font-bold text-base sm:text-lg text-slate-950 dark:text-white mt-1.5 truncate">
                    {item.title}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 line-clamp-2 leading-relaxed">
                    {item.description}
                  </p>
                </div>

                <div className="flex items-center gap-2 pt-3 border-t border-slate-100 dark:border-white/10">
                  <button
                    type="button"
                    data-testid={isCampaign ? `play-campaign-${item.id}` : `play-template-${item.id}`}
                    onClick={() => {
                      audioEngine.playUiClick();
                      if (isCampaign) {
                        onPlayCampaign(item.id as FeaturedCampaignId);
                      } else {
                        onOpenGallery(item.id);
                      }
                    }}
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#ff9f1c] text-slate-950 font-bold text-xs hover:brightness-110 transition-all cursor-pointer whitespace-nowrap"
                  >
                    <Play className="w-3.5 h-3.5 fill-slate-950" />
                    Play
                  </button>
                  <button
                    type="button"
                    data-testid={isCampaign ? `edit-campaign-${item.id}` : `edit-template-${item.id}`}
                    onClick={() => {
                      audioEngine.playUiClick();
                      if (isCampaign) {
                        onEditCampaign(item.id as FeaturedCampaignId);
                      } else {
                        onSelectTemplate(item.id);
                      }
                    }}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 dark:border-white/15 text-xs font-semibold hover:border-[#22d3ee] hover:text-[#22d3ee] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Wrench className="w-3.5 h-3.5 text-[#22d3ee]" />
                    Edit a copy
                  </button>
                  {!isCampaign && (
                    <button
                      type="button"
                      onClick={() => {
                        audioEngine.playUiClick();
                        onDownloadTemplate(item.id);
                      }}
                      aria-label={`Download ${item.title}`}
                      title="Download offline HTML game"
                      className="p-2 rounded-lg border border-slate-200 dark:border-white/15 text-slate-500 dark:text-slate-300 hover:border-emerald-400 hover:text-emerald-400 transition-colors cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* Pagination dots */}
      <div className="flex items-center justify-center gap-2">
        {[0, 1, 2, 3].map((dotIdx) => (
          <button
            key={dotIdx}
            type="button"
            aria-label={`Carousel page ${dotIdx + 1}`}
            onClick={() => {
              const track = trackRef.current;
              if (!track) return;
              const maxScroll = Math.max(0, track.scrollWidth - track.clientWidth);
              track.scrollTo({ left: (maxScroll * dotIdx) / 3, behavior: "smooth" });
              setActiveDot(dotIdx);
            }}
            className={`h-2 rounded-full transition-all cursor-pointer ${
              activeDot === dotIdx
                ? "w-7 bg-[#22d3ee]"
                : "w-2 bg-slate-300 dark:bg-white/20 hover:bg-slate-400"
            }`}
          />
        ))}
      </div>
    </section>
  );
};

interface AiMakerSectionProps {
  showAiTools: boolean;
  aiAvailable: boolean;
  aiIdea: string;
  aiDim: GameDimension;
  aiLoading: boolean;
  aiError: string | null;
  onChangeIdea: (value: string) => void;
  onChangeDim: (dim: GameDimension) => void;
  onSubmitIdea: (idea: string, dim: GameDimension) => Promise<void>;
  onOpenSettings: () => void;
  onOpenFullAiBuilder?: () => void;
}

const EXAMPLE_CHIPS: Array<{ label: string; dim: GameDimension }> = [
  { label: "Space robot collecting crystals", dim: "2d" },
  { label: "Jungle parkour in 3D", dim: "3d" },
  { label: "Maze with ghosts", dim: "2d" },
];

export const AiGameMakerSection: React.FC<AiMakerSectionProps> = ({
  showAiTools,
  aiAvailable,
  aiIdea,
  aiDim,
  aiLoading,
  aiError,
  onChangeIdea,
  onChangeDim,
  onSubmitIdea,
  onOpenSettings,
  onOpenFullAiBuilder,
}) => {
  const { ref, revealed } = useScrollReveal<HTMLElement>();

  const triggerChip = (chip: { label: string; dim: GameDimension }) => {
    audioEngine.playUiClick();
    onChangeIdea(chip.label);
    onChangeDim(chip.dim);
    void onSubmitIdea(chip.label, chip.dim);
  };

  return (
    <section
      ref={ref}
      className={`sf-reveal ${revealed ? "sf-revealed" : ""} max-w-7xl w-full mx-auto px-4 sm:px-6`}
    >
      <div className="relative rounded-3xl p-[1.5px] bg-gradient-to-r from-[#ff9f1c] via-[#a855f7] to-[#22d3ee] shadow-[0_0_50px_rgba(168,85,247,0.22)]">
        <div className="rounded-[22px] bg-white/95 dark:bg-[#0c1222]/95 backdrop-blur-xl p-6 sm:p-8 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-2">
                <Wand2 className="w-5 h-5 text-[#a855f7]" />
                <span className="font-pixel text-[10px] text-[#a855f7] uppercase tracking-wider">
                  INSTANT IDEA FORGE
                </span>
              </div>
              <h2 className="font-arcade text-xl sm:text-2xl font-bold text-slate-950 dark:text-white">
                Make a game from my idea
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
                Type a prompt or tap an example starter to generate a playable 2D or 3D scene in seconds.
              </p>
            </div>

            <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10">
              <button
                type="button"
                onClick={() => {
                  audioEngine.playUiClick();
                  onChangeDim("2d");
                }}
                className={`px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  aiDim === "2d"
                    ? "bg-[#22d3ee] text-slate-950 shadow-sm"
                    : "text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white"
                }`}
              >
                2D Game
              </button>
              <button
                type="button"
                onClick={() => {
                  audioEngine.playUiClick();
                  onChangeDim("3d");
                }}
                className={`px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  aiDim === "3d"
                    ? "bg-[#a855f7] text-white shadow-sm"
                    : "text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white"
                }`}
              >
                3D Game
              </button>
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!aiIdea.trim() || aiLoading) return;
              audioEngine.playUiClick();
              void onSubmitIdea(aiIdea.trim(), aiDim);
            }}
            className="flex flex-col sm:flex-row gap-3"
          >
            <input
              type="text"
              value={aiIdea}
              onChange={(e) => onChangeIdea(e.target.value)}
              placeholder="Describe your game idea, e.g. 'Space robot collecting crystals'..."
              aria-label="Describe your game idea"
              className="flex-1 px-4 py-3.5 rounded-xl bg-slate-50 dark:bg-[#070b14] border border-slate-200 dark:border-white/15 text-sm sm:text-base focus:outline-none focus:ring-2 focus:ring-[#22d3ee]"
            />
            <button
              type="submit"
              disabled={aiLoading || !aiIdea.trim()}
              className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-gradient-to-r from-[#ff9f1c] to-[#ff4d8d] text-slate-950 font-arcade font-extrabold text-sm hover:brightness-110 disabled:opacity-50 transition-all cursor-pointer whitespace-nowrap shrink-0"
            >
              <Sparkles className={`w-4 h-4 ${aiLoading ? "animate-spin" : ""}`} />
              {aiLoading ? "Forging your game..." : "Generate Game"}
            </button>
          </form>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 mr-1">
                Try an idea:
              </span>
              {EXAMPLE_CHIPS.map((chip) => (
                <button
                  key={chip.label}
                  type="button"
                  disabled={aiLoading}
                  onClick={() => triggerChip(chip)}
                  className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 hover:border-[#22d3ee] text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
                >
                  {chip.label}
                </button>
              ))}
            </div>

            {onOpenFullAiBuilder && (
              <button
                type="button"
                data-testid="open-full-ai-builder-btn"
                onClick={() => {
                  audioEngine.playUiClick();
                  onOpenFullAiBuilder();
                }}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-[#a855f7] to-[#22d3ee] text-slate-950 font-arcade font-bold text-xs hover:brightness-110 transition-all cursor-pointer whitespace-nowrap"
              >
                <Layers className="w-4 h-4" />
                Make a FULL game with AI
              </button>
            )}
          </div>

          {aiError && <p className="text-xs text-rose-500 font-medium">{aiError}</p>}

          {!showAiTools && (
            <div
              data-testid="ai-off-banner"
              className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-200/80 dark:border-white/10 text-xs text-slate-600 dark:text-slate-400"
            >
              <span>
                {!aiAvailable
                  ? "Offline Preset Forge active: ideas build directly from built-in SparkForge worlds without external API keys."
                  : "Live AI is paused in Settings. Preset Forge still works offline, or turn AI back on anytime."}
              </span>
              {aiAvailable && (
                <button
                  type="button"
                  onClick={onOpenSettings}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-white/15 font-semibold hover:border-[#22d3ee] transition-colors cursor-pointer"
                >
                  Open Settings
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

export const PowerFeaturesSection: React.FC = () => {
  const { ref, revealed } = useScrollReveal<HTMLElement>();

  const features = [
    {
      title: "Character Editor",
      desc: "Draw custom 2D sprites, swap outfits with multi-frame costumes, or build 3D characters.",
      icon: Paintbrush,
      color: "#ff4d8d",
    },
    {
      title: "450+ Asset Library",
      desc: "Instant characters, tiles, power-ups, traps, lights, particles, and Web Audio music loops.",
      icon: Layers,
      color: "#22d3ee",
    },
    {
      title: "3D Shapes & Worlds",
      desc: "Sculpt floating 3D obstacle courses with dynamic lighting, skyboxes, shadows, and fog.",
      icon: Box,
      color: "#ff9f1c",
    },
    {
      title: "When / Then Logic",
      desc: "Snap plain-English triggers and actions together so rules feel effortless with zero syntax errors.",
      icon: Blocks,
      color: "#a855f7",
    },
    {
      title: "JS Scripting",
      desc: "Switch on Pro scripting hooks whenever you want custom physics tweaks and dynamic AI behaviors.",
      icon: Code2,
      color: "#38bdf8",
    },
    {
      title: "One-Click Export",
      desc: "Save self-contained offline HTML games, itch.io ZIP bundles, JSON backups, or install as an app.",
      icon: Download,
      color: "#10b981",
    },
  ];

  return (
    <section
      ref={ref}
      className={`sf-reveal ${revealed ? "sf-revealed" : ""} max-w-7xl w-full mx-auto px-4 sm:px-6 space-y-6`}
    >
      <div className="text-center max-w-2xl mx-auto space-y-2">
        <span className="font-pixel text-[10px] text-[#ff9f1c] uppercase tracking-widest">
          POWERED FOR CREATORS
        </span>
        <h2 className="font-arcade text-2xl sm:text-3xl font-bold text-slate-950 dark:text-white">
          Everything You Need In One Studio
        </h2>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {features.map((feat) => {
          const Icon = feat.icon;
          return (
            <div
              key={feat.title}
              className="group p-6 rounded-2xl bg-white dark:bg-[#0e1526]/85 border border-slate-200 dark:border-white/10 hover:-translate-y-1 transition-all duration-200"
              style={{ boxShadow: "0 4px 24px rgba(0,0,0,0.06)" }}
            >
              <div
                className="w-12 h-12 rounded-xl flex items-center justify-center mb-4 border transition-transform group-hover:scale-105"
                style={{
                  backgroundColor: `${feat.color}18`,
                  borderColor: `${feat.color}45`,
                  color: feat.color,
                }}
              >
                <Icon className="w-6 h-6" />
              </div>
              <h3 className="font-arcade font-bold text-base text-slate-950 dark:text-white">
                {feat.title}
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1.5 leading-relaxed">
                {feat.desc}
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
};

export const HowItWorksSection: React.FC = () => {
  const { ref, revealed } = useScrollReveal<HTMLElement>();

  const steps = [
    {
      num: "01",
      title: "Pick or Idea",
      desc: "Start with a blank 2D/3D canvas, pick a starter template, or forge a game from a prompt.",
      color: "#22d3ee",
    },
    {
      num: "02",
      title: "Build & Customize",
      desc: "Drop heroes, platforms, and enemies into your world, then snap When / Then rules together.",
      color: "#a855f7",
    },
    {
      num: "03",
      title: "Play & Share",
      desc: "Test live in 1 click, share in Community Showcase, or download an offline HTML game.",
      color: "#ff9f1c",
    },
  ];

  return (
    <section
      ref={ref}
      className={`sf-reveal ${revealed ? "sf-revealed" : ""} max-w-7xl w-full mx-auto px-4 sm:px-6 space-y-6`}
    >
      <div className="text-center max-w-2xl mx-auto space-y-2">
        <span className="font-pixel text-[10px] text-[#22d3ee] uppercase tracking-widest">
          HOW IT WORKS
        </span>
        <h2 className="font-arcade text-2xl sm:text-3xl font-bold text-slate-950 dark:text-white">
          From Idea to Playable Game in 3 Steps
        </h2>
      </div>

      <div className="relative grid grid-cols-1 md:grid-cols-3 gap-6">
        <div
          className="hidden md:block absolute top-11 left-[16%] right-[16%] h-[2px] bg-gradient-to-r from-[#22d3ee] via-[#a855f7] to-[#ff9f1c] opacity-50"
          aria-hidden="true"
        />

        {steps.map((step) => (
          <div
            key={step.num}
            className="relative z-10 p-6 rounded-2xl bg-white dark:bg-[#0e1526]/90 border border-slate-200 dark:border-white/10 text-center space-y-3"
          >
            <div
              className="w-12 h-12 mx-auto rounded-xl flex items-center justify-center font-arcade font-black text-lg border-2 shadow-lg bg-slate-950"
              style={{ color: step.color, borderColor: step.color }}
            >
              {step.num}
            </div>
            <h3 className="font-arcade font-bold text-lg text-slate-950 dark:text-white">
              {step.title}
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              {step.desc}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
};

interface CommunityShowcaseSectionProps {
  onOpenGallery: (gameId?: string) => void;
}

export const CommunityShowcaseSection: React.FC<CommunityShowcaseSectionProps> = ({
  onOpenGallery,
}) => {
  const { ref, revealed } = useScrollReveal<HTMLElement>();

  return (
    <section
      ref={ref}
      className={`sf-reveal ${revealed ? "sf-revealed" : ""} max-w-7xl w-full mx-auto px-4 sm:px-6 space-y-6`}
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="font-pixel text-[10px] text-[#ff4d8d] uppercase tracking-widest">
            COMMUNITY ARCADE
          </span>
          <h2 className="font-arcade text-2xl sm:text-3xl font-bold text-slate-950 dark:text-white mt-1">
            Community Showcase
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Explore creator worlds, play right away, or remix any project in your studio.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            audioEngine.playUiClick();
            onOpenGallery();
          }}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#ff4d8d] to-[#a855f7] text-white font-arcade font-bold text-xs sm:text-sm hover:brightness-110 transition-all cursor-pointer whitespace-nowrap"
        >
          <Globe className="w-4 h-4" />
          Join the Community
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {COMMUNITY_SHOWCASE_GAMES.map((game) => (
          <div
            key={game.id}
            className="group rounded-2xl bg-white dark:bg-[#0e1526]/90 border border-slate-200 dark:border-white/10 hover:border-[#ff4d8d]/60 transition-all overflow-hidden flex flex-col"
          >
            <div className="relative h-40 bg-slate-900 overflow-hidden">
              <img
                src={getTemplateThumbnailSvg(game.id, game.title, game.accent, game.dimension)}
                alt={`${game.title} by ${game.creator}`}
                loading="lazy"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              />
              {game.badge && (
                <span className="absolute top-3 left-3 px-2 py-0.5 rounded bg-[#ff9f1c] text-slate-950 font-pixel text-[8px]">
                  {game.badge}
                </span>
              )}
              <span className="absolute top-3 right-3 px-2 py-0.5 rounded bg-slate-950/80 border border-white/20 font-pixel text-[8px] text-white">
                {game.dimension.toUpperCase()}
              </span>
            </div>

            <div className="p-4 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h3 className="font-arcade font-bold text-sm sm:text-base text-slate-950 dark:text-white truncate">
                  {game.title}
                </h3>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                  by {game.creator} · {game.genre}
                </div>
                <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400 mt-2 tabular-nums">
                  <span className="inline-flex items-center gap-1">
                    <Gamepad2 className="w-3.5 h-3.5 text-[#22d3ee]" />
                    {game.plays.toLocaleString()} plays
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Heart className="w-3.5 h-3.5 text-[#ff4d8d]" />
                    {game.likes.toLocaleString()}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  audioEngine.playUiClick();
                  onOpenGallery(game.id);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-cyan-500/15 border border-[#22d3ee]/50 text-[#0284c7] dark:text-[#22d3ee] font-bold text-xs hover:bg-[#22d3ee] hover:text-slate-950 transition-colors cursor-pointer shrink-0"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                Play
              </button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};

interface AchievementsTeaserSectionProps {
  achievements: Achievement[];
  completedTutorialCount: number;
  onOpenProfile: () => void;
}

export const AchievementsTeaserSection: React.FC<AchievementsTeaserSectionProps> = ({
  achievements,
  completedTutorialCount,
  onOpenProfile,
}) => {
  const { ref, revealed } = useScrollReveal<HTMLElement>();

  const unlockedSet = new Set(
    achievements.filter((a) => a.unlockedAt !== null).map((a) => a.id),
  );
  const unlockedCount = unlockedSet.size;
  const xpPoints = completedTutorialCount * 100 + unlockedCount * 75;
  const level = Math.max(1, Math.floor(xpPoints / 150) + 1);
  const levelProgress = Math.min(100, Math.round(((xpPoints % 150) / 150) * 100));

  const badges = [
    {
      id: "first_game",
      label: "First Game",
      desc: "Open or create your first game project",
      unlocked: unlockedSet.has("first_game") || unlockedSet.has("first_game_60s"),
      icon: Rocket,
      color: "#ff9f1c",
    },
    {
      id: "playtester",
      label: "Playtester",
      desc: "Press Play to test your world live",
      unlocked: unlockedSet.has("playtester"),
      icon: Gamepad2,
      color: "#22d3ee",
    },
    {
      id: "dimension_hopper",
      label: "Dimension Hopper",
      desc: "Build or open a 3D game world",
      unlocked: unlockedSet.has("dimension_hopper"),
      icon: Box,
      color: "#a855f7",
    },
    {
      id: "shipped_it",
      label: "Ready for itch.io",
      desc: "Download a playable HTML or ZIP game",
      unlocked: unlockedSet.has("shipped_it"),
      icon: Trophy,
      color: "#10b981",
    },
  ];

  return (
    <section
      ref={ref}
      className={`sf-reveal ${revealed ? "sf-revealed" : ""} max-w-7xl w-full mx-auto px-4 sm:px-6`}
    >
      <div className="rounded-3xl p-6 sm:p-8 bg-white dark:bg-[#0e1526]/90 border border-slate-200 dark:border-white/10 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2">
              <Award className="w-5 h-5 text-[#ff9f1c]" />
              <span className="font-pixel text-[10px] text-[#ff9f1c] uppercase tracking-wider">
                YOUR JOURNEY
              </span>
            </div>
            <h2 className="font-arcade text-xl sm:text-2xl font-bold text-slate-950 dark:text-white">
              Level {level} Creator · {completedTutorialCount}/{TUTORIAL_MODULES.length} Tutorials Complete
            </h2>
          </div>

          <button
            type="button"
            onClick={() => {
              audioEngine.playUiClick();
              onOpenProfile();
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-white/10 border border-slate-700 dark:border-white/15 text-white text-xs font-bold hover:border-[#22d3ee] transition-colors cursor-pointer whitespace-nowrap"
          >
            Open Profile &amp; Badges
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* XP Bar */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            <span>XP Progress: {xpPoints} XP</span>
            <span>{unlockedCount}/{achievements.length} Badges Unlocked</span>
          </div>
          <div className="h-2.5 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#ff9f1c] via-[#ff4d8d] to-[#22d3ee] transition-all duration-500"
              style={{ width: `${Math.max(12, levelProgress)}%` }}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {badges.map((badge) => {
            const Icon = badge.icon;
            return (
              <div
                key={badge.id}
                className={`p-4 rounded-xl border flex items-start gap-3 transition-colors ${
                  badge.unlocked
                    ? "bg-emerald-500/10 border-emerald-400/45"
                    : "bg-slate-50 dark:bg-white/[0.03] border-slate-200 dark:border-white/10 opacity-80"
                }`}
              >
                <div
                  className="w-10 h-10 rounded-lg flex items-center justify-center shrink-0 border"
                  style={
                    badge.unlocked
                      ? {
                          backgroundColor: `${badge.color}20`,
                          borderColor: `${badge.color}60`,
                          color: badge.color,
                        }
                      : undefined
                  }
                >
                  {badge.unlocked ? (
                    <Icon className="w-5 h-5" />
                  ) : (
                    <Lock className="w-4 h-4 text-slate-400" />
                  )}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="font-arcade font-bold text-xs text-slate-950 dark:text-white truncate">
                      {badge.label}
                    </span>
                    <span
                      className={`font-pixel text-[8px] px-1.5 py-0.5 rounded ${
                        badge.unlocked
                          ? "bg-emerald-500/20 text-emerald-500"
                          : "bg-slate-200 dark:bg-white/10 text-slate-500 dark:text-slate-400"
                      }`}
                    >
                      {badge.unlocked ? "UNLOCKED" : "LOCKED"}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-snug">
                    {badge.desc}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

interface FinalCtaSectionProps {
  onStartCreatingNow: () => void;
}

export const FinalCtaSection: React.FC<FinalCtaSectionProps> = ({ onStartCreatingNow }) => {
  const { ref, revealed } = useScrollReveal<HTMLElement>();

  return (
    <section
      ref={ref}
      className={`sf-reveal ${revealed ? "sf-revealed" : ""} max-w-7xl w-full mx-auto px-4 sm:px-6`}
    >
      <div className="relative overflow-hidden rounded-3xl p-8 sm:p-12 bg-gradient-to-r from-[#0d1428] via-[#1b1035] to-[#0a1d2e] border border-cyan-400/35 text-center space-y-5 shadow-[0_20px_60px_rgba(0,0,0,0.45)]">
        <div
          className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[520px] h-[260px] rounded-full blur-[90px] opacity-30"
          style={{ background: "radial-gradient(circle, #ff9f1c, #a855f7, transparent)" }}
          aria-hidden="true"
        />
        <div className="relative z-10 inline-flex items-center gap-2 px-3 py-1 rounded bg-white/10 border border-white/15 font-pixel text-[9px] text-amber-300">
          <Flame className="w-3.5 h-3.5 text-[#ff9f1c]" />
          PRESS START TO CREATE
        </div>
        <h2
          className="relative z-10 font-arcade text-3xl sm:text-4xl font-black text-white"
          style={{ textWrap: "balance" }}
        >
          Your game starts here.
        </h2>
        <p className="relative z-10 text-sm sm:text-base text-slate-300 max-w-xl mx-auto">
          Jump straight into a ready-to-edit 2D starter game or spin up an empty 3D world in seconds.
        </p>
        <div className="relative z-10 pt-2">
          <button
            type="button"
            onClick={() => {
              audioEngine.playUiClick();
              onStartCreatingNow();
            }}
            className="sf-cta-pulse inline-flex items-center gap-2.5 px-8 py-4 rounded-xl bg-gradient-to-r from-[#ff9f1c] to-[#ff4d8d] text-slate-950 font-arcade font-extrabold text-sm sm:text-base hover:brightness-110 transition-all cursor-pointer whitespace-nowrap"
          >
            <Rocket className="w-5 h-5" />
            Start Creating Now
          </button>
        </div>
      </div>
    </section>
  );
};
