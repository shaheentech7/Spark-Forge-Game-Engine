import React from "react";
import { Award, CheckCircle2, ChevronLeft, ChevronRight, Sparkles, X } from "lucide-react";
import { GUIDED_FIRST_GAME_STEPS } from "./firstGame";
import { useI18n } from "../i18n";

interface GuidedFirstGameOverlayProps {
  stepIndex: number;
  completedStepIds: Set<string>;
  onStepChange: (nextIndex: number) => void;
  onSkip: () => void;
  onComplete: () => void;
}

export const GuidedFirstGameOverlay: React.FC<GuidedFirstGameOverlayProps> = ({
  stepIndex,
  completedStepIds,
  onStepChange,
  onSkip,
  onComplete,
}) => {
  const { t } = useI18n();
  const total = GUIDED_FIRST_GAME_STEPS.length;
  const clamped = Math.max(0, Math.min(total - 1, stepIndex));
  const step = GUIDED_FIRST_GAME_STEPS[clamped];
  const progressPct = Math.round(((clamped + 1) / total) * 100);
  const stepCompleted = completedStepIds.has(step.id);

  return (
    <div
      data-testid="guided-first-game-overlay"
      className="rounded-xl bg-amber-500/10 border border-amber-500/45 px-4 py-3 flex flex-col gap-2.5 shadow-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-bold text-amber-600 dark:text-amber-400">
          <Sparkles className="w-4 h-4 shrink-0" />
          <span>{t("guidedBadge")}</span>
          <span className="text-slate-500 dark:text-slate-400 font-semibold tabular-nums">
            {t("guidedStepCounter", { current: clamped + 1, total })}
          </span>
          {stepCompleted && (
            <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-semibold">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Done!
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={onSkip}
          title={t("guidedSkip")}
          aria-label={t("guidedSkip")}
          className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-900 dark:hover:text-white"
        >
          <span>{t("guidedSkip")}</span>
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Progress Bar */}
      <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
        <div
          className="h-full bg-amber-500 transition-all duration-300"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="space-y-0.5 min-w-0">
          <div className="text-sm font-display font-bold text-slate-950 dark:text-white">
            {step.title}
          </div>
          <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
            {step.explanation}
          </p>
          <p className="text-xs font-semibold text-amber-700 dark:text-amber-300">
            Tip: {step.actionHint}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={clamped === 0}
            onClick={() => onStepChange(clamped - 1)}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold hover:bg-white/70 dark:hover:bg-slate-800 disabled:opacity-40 whitespace-nowrap"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            {t("guidedBack")}
          </button>

          {clamped < total - 1 ? (
            <button
              type="button"
              data-testid="guided-next-btn"
              onClick={() => onStepChange(clamped + 1)}
              className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-lg bg-amber-500 text-slate-950 text-xs font-bold hover:bg-amber-400 whitespace-nowrap"
            >
              {t("guidedNext")}
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          ) : (
            <button
              type="button"
              data-testid="guided-finish-btn"
              onClick={onComplete}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-500 text-slate-950 text-xs font-bold hover:bg-emerald-400 whitespace-nowrap"
            >
              <Award className="w-4 h-4" />
              {t("guidedFinish")}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
