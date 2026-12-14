import React from "react";
import { Lightbulb, X } from "lucide-react";
import { ActiveHint, HintActionType } from "./hintEngine";
import { useI18n } from "../i18n";

interface HintBubbleProps {
  hint: ActiveHint;
  onAction: (actionType: HintActionType) => void;
  onDismiss: (hintId: string) => void;
  onTurnOffHints: () => void;
}

export const HintBubble: React.FC<HintBubbleProps> = ({
  hint,
  onAction,
  onDismiss,
  onTurnOffHints,
}) => {
  const { t } = useI18n();

  return (
    <div
      data-testid="hint-bubble"
      className="rounded-xl bg-white dark:bg-[#141A26] border border-sky-500/40 shadow-lg px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs"
    >
      <div className="flex items-start gap-2.5 min-w-0 flex-1">
        <div className="w-7 h-7 rounded-lg bg-sky-500/15 text-sky-500 flex items-center justify-center shrink-0 mt-0.5">
          <Lightbulb className="w-4 h-4" />
        </div>
        <div className="min-w-0">
          <div className="font-display font-bold text-slate-900 dark:text-white">{hint.title}</div>
          <p className="text-slate-600 dark:text-slate-300 leading-snug mt-0.5">{hint.body}</p>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {hint.actionType && hint.actionLabel && (
          <button
            type="button"
            onClick={() => onAction(hint.actionType!)}
            className="px-2.5 py-1.5 rounded-lg bg-sky-500 text-slate-950 font-semibold hover:bg-sky-400 transition-colors whitespace-nowrap"
          >
            {hint.actionLabel}
          </button>
        )}
        <button
          type="button"
          onClick={onTurnOffHints}
          title={t("hintTurnOff")}
          className="px-2 py-1 rounded-lg text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
        >
          {t("hintTurnOff")}
        </button>
        <button
          type="button"
          data-testid="hint-dismiss-btn"
          onClick={() => onDismiss(hint.id)}
          title={t("hintDismiss")}
          aria-label={t("hintDismiss")}
          className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
