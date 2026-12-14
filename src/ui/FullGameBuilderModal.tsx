import React, { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  Box,
  CheckCircle2,
  Gamepad2,
  Layers,
  Loader2,
  Play,
  Sparkles,
  Wand2,
  X,
} from "lucide-react";
import { GameDimension, GameScene, SparkProject } from "../types/game";
import {
  AiGamePlan,
  AiGameSize,
  aiBuildPlannedLevel,
  aiPlanFullGame,
} from "../ai/aiClient";
import { createBlank2DProject, createBlank3DProject, uid } from "../templates/presets";
import { createPresetGameFromIdea } from "./home/homeHelpers";

interface FullGameBuilderModalProps {
  aiAvailable: boolean;
  defaultDimension?: GameDimension;
  onProjectCreated: (project: SparkProject) => void;
  onClose: () => void;
}

const EXAMPLE_FULL_IDEAS = [
  "Cyber courier leaping across neon rooftops",
  "Ancient woodland guardian temple quest",
  "Solar rover rescuing lost moon crystals",
];

export const FullGameBuilderModal: React.FC<FullGameBuilderModalProps> = ({
  aiAvailable,
  defaultDimension = "3d",
  onProjectCreated,
  onClose,
}) => {
  const [idea, setIdea] = useState("");
  const [dimension, setDimension] = useState<GameDimension>(defaultDimension);
  const [size, setSize] = useState<AiGameSize>("medium");
  const [phase, setPhase] = useState<"idle" | "planning" | "building" | "ready" | "error">("idle");
  const [plan, setPlan] = useState<AiGamePlan | null>(null);
  const [builtCount, setBuiltCount] = useState(0);
  const [repairNotes, setRepairNotes] = useState<string[]>([]);
  const [builtProject, setBuiltProject] = useState<SparkProject | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && phase !== "planning" && phase !== "building") {
        onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, phase]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const totalLevels = plan?.levels.length ?? (size === "large" ? 6 : size === "medium" ? 4 : 2);
  const progressPct =
    phase === "planning"
      ? 12
      : phase === "building"
        ? Math.min(96, Math.round(15 + (builtCount / Math.max(1, totalLevels)) * 82))
        : phase === "ready"
          ? 100
          : 0;

  const handleCancel = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setPhase("idle");
    setPlan(null);
    setBuiltCount(0);
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanIdea = idea.trim();
    if (!cleanIdea) return;

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setPhase("planning");
    setErrorMsg(null);
    setPlan(null);
    setBuiltCount(0);
    setRepairNotes([]);
    setBuiltProject(null);

    try {
      const generatedPlan = await aiPlanFullGame(cleanIdea, dimension, size, controller.signal);
      if (controller.signal.aborted) return;
      if (!generatedPlan.levels.length) {
        throw new Error("AI did not return any level specs to build.");
      }

      setPlan(generatedPlan);
      setPhase("building");

      const scenes: GameScene[] = [];
      const collectedRepairs: string[] = [];

      for (let i = 0; i < generatedPlan.levels.length; i++) {
        if (controller.signal.aborted) return;
        const spec = generatedPlan.levels[i];
        const { scene, repairs } = await aiBuildPlannedLevel(
          generatedPlan,
          spec,
          controller.signal,
        );
        scenes.push(scene);
        if (repairs.length > 0) {
          collectedRepairs.push(`${scene.name}: ${repairs.join(", ")}`);
        }
        setBuiltCount(i + 1);
        setRepairNotes([...collectedRepairs]);
      }

      if (controller.signal.aborted) return;

      const base =
        dimension === "3d"
          ? createBlank3DProject(generatedPlan.title)
          : createBlank2DProject(generatedPlan.title);

      const finalProject: SparkProject = {
        ...base,
        id: uid("proj"),
        title: generatedPlan.title,
        description: generatedPlan.storySummary || cleanIdea,
        mode2d: dimension === "2d" ? generatedPlan.mode2d : base.mode2d,
        scenes,
        activeSceneId: scenes[0]?.id ?? base.activeSceneId,
        updatedAt: Date.now(),
      };

      setBuiltProject(finalProject);
      setPhase("ready");
    } catch (err: unknown) {
      if (err instanceof DOMException && err.name === "AbortError") {
        setPhase("idle");
        return;
      }
      setErrorMsg(err instanceof Error ? err.message : "Could not generate full game.");
      setPhase("error");
    }
  };

  const handleOfflineStarter = () => {
    const clean = idea.trim() || "Skybound Crystal Quest";
    const starter = createPresetGameFromIdea(clean, dimension);
    onProjectCreated(starter);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Make a FULL game with AI"
      data-testid="full-ai-builder-modal"
      className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div className="w-full max-w-2xl rounded-2xl bg-white dark:bg-[#0f1624] border border-slate-200 dark:border-slate-700/80 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-gradient-to-r from-[#ff9f1c]/10 via-[#a855f7]/10 to-[#22d3ee]/10">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#ff9f1c] via-[#a855f7] to-[#22d3ee] flex items-center justify-center text-slate-950">
              <Wand2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display font-bold text-base text-slate-950 dark:text-white">
                Make a FULL Game with AI
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Plans a multi-level campaign, builds each level, and verifies playability automatically.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Full AI Game Builder"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-4">
          {!aiAvailable && phase === "idle" && (
            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-700 dark:text-amber-300 flex items-start justify-between gap-3">
              <div className="flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  Live Gemini AI requires a server API key (`GEMINI_API_KEY`). You can still forge a playable offline starter world anytime.
                </span>
              </div>
              <button
                type="button"
                onClick={handleOfflineStarter}
                className="px-3 py-1.5 rounded-lg bg-amber-500 text-slate-950 font-semibold whitespace-nowrap cursor-pointer"
              >
                Offline Starter
              </button>
            </div>
          )}

          <form onSubmit={handleGenerate} className="space-y-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Game Concept
              </label>
              <textarea
                rows={2}
                value={idea}
                onChange={(e) => setIdea(e.target.value)}
                disabled={phase === "planning" || phase === "building"}
                placeholder="Describe the story, hero, obstacles, and vibe..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#22d3ee]"
              />
              <div className="flex flex-wrap gap-1.5 pt-1">
                {EXAMPLE_FULL_IDEAS.map((sample) => (
                  <button
                    key={sample}
                    type="button"
                    disabled={phase === "planning" || phase === "building"}
                    onClick={() => setIdea(sample)}
                    className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:border-[#22d3ee] border border-slate-200 dark:border-slate-700 text-[11px] text-slate-600 dark:text-slate-300 cursor-pointer"
                  >
                    {sample}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Dimension
                </span>
                <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                  <button
                    type="button"
                    disabled={phase === "planning" || phase === "building"}
                    onClick={() => setDimension("2d")}
                    className={`inline-flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-bold cursor-pointer ${
                      dimension === "2d"
                        ? "bg-[#22d3ee] text-slate-950"
                        : "text-slate-600 dark:text-slate-300"
                    }`}
                  >
                    <Gamepad2 className="w-3.5 h-3.5" />
                    2D Game
                  </button>
                  <button
                    type="button"
                    disabled={phase === "planning" || phase === "building"}
                    onClick={() => setDimension("3d")}
                    className={`inline-flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-bold cursor-pointer ${
                      dimension === "3d"
                        ? "bg-[#a855f7] text-white"
                        : "text-slate-600 dark:text-slate-300"
                    }`}
                  >
                    <Box className="w-3.5 h-3.5" />
                    3D World
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Campaign Size
                </span>
                <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                  {(
                    [
                      { id: "small", label: "Small · 2" },
                      { id: "medium", label: "Med · 4" },
                      { id: "large", label: "Large · 6" },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={phase === "planning" || phase === "building"}
                      onClick={() => setSize(opt.id)}
                      className={`py-2 rounded-lg text-xs font-bold cursor-pointer ${
                        size === opt.id
                          ? "bg-amber-500 text-slate-950"
                          : "text-slate-600 dark:text-slate-300"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Live Progress Tracker */}
            {(phase === "planning" || phase === "building" || phase === "ready") && (
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-700 space-y-3">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="flex items-center gap-2 text-slate-800 dark:text-slate-200">
                    {phase === "ready" ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                    ) : (
                      <Loader2 className="w-4 h-4 animate-spin text-[#22d3ee]" />
                    )}
                    {phase === "planning" && "Designing game story & multi-level blueprint..."}
                    {phase === "building" &&
                      `Building & validating Level ${Math.min(builtCount + 1, totalLevels)} of ${totalLevels}...`}
                    {phase === "ready" &&
                      `Ready! Built "${builtProject?.title}" (${builtProject?.scenes.length ?? 0} playable levels)`}
                  </span>
                  <span className="tabular-nums text-slate-500">{progressPct}%</span>
                </div>

                <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-[#ff9f1c] via-[#a855f7] to-[#22d3ee] transition-all duration-300"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>

                {plan && (
                  <div className="space-y-1.5 pt-1">
                    <div className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                      <Layers className="w-3.5 h-3.5 text-[#a855f7]" />
                      {plan.title}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                      {plan.levels.map((lvl, idx) => {
                        const done = idx < builtCount || phase === "ready";
                        const active = phase === "building" && idx === builtCount;
                        return (
                          <div
                            key={lvl.index}
                            className={`px-2.5 py-1.5 rounded-lg border text-[11px] flex items-center justify-between gap-2 ${
                              done
                                ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-300"
                                : active
                                  ? "bg-cyan-500/10 border-cyan-500/40 text-cyan-600 dark:text-cyan-300"
                                  : "bg-white/60 dark:bg-slate-950/40 border-slate-200 dark:border-slate-800 text-slate-500"
                            }`}
                          >
                            <span className="truncate font-medium">
                              {lvl.index}. {lvl.name}
                            </span>
                            {done && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />}
                            {active && <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {repairNotes.length > 0 && (
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 pt-1">
                    Auto-verified physics &amp; goals: {repairNotes.join(" · ")}
                  </div>
                )}
              </div>
            )}

            {phase === "error" && errorMsg && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-500 space-y-2">
                <div className="font-semibold flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  {errorMsg}
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleOfflineStarter}
                    className="px-3 py-1.5 rounded-lg bg-amber-500 text-slate-950 font-semibold cursor-pointer"
                  >
                    Build Offline Starter World Instead
                  </button>
                </div>
              </div>
            )}

            {/* Footer Controls */}
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
              {(phase === "planning" || phase === "building") && (
                <button
                  type="button"
                  onClick={handleCancel}
                  className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Cancel
                </button>
              )}

              {phase === "ready" && builtProject ? (
                <button
                  type="button"
                  data-testid="open-built-ai-game-btn"
                  onClick={() => {
                    onProjectCreated(builtProject);
                    onClose();
                  }}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-display font-bold text-sm hover:bg-emerald-400 cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-current" />
                  Open &amp; Play in Editor
                </button>
              ) : (
                <button
                  type="submit"
                  data-testid="start-full-ai-build-btn"
                  disabled={!idea.trim() || phase === "planning" || phase === "building"}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#22d3ee] to-[#38bdf8] text-slate-950 font-display font-bold text-sm hover:brightness-110 disabled:opacity-55 cursor-pointer shadow-lg shadow-cyan-500/20"
                >
                  <Sparkles className="w-4 h-4" />
                  {phase === "planning" || phase === "building"
                    ? "Forging Full Game..."
                    : "Forge Full Game"}
                </button>
              )}
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
