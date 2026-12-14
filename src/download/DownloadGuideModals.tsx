import React, { useEffect } from "react";
import { AlertCircle, CheckCircle2, Info, Laptop, X } from "lucide-react";
import { useI18n } from "../i18n";

export const HtmlDownloadNoteModal: React.FC<{
  filename: string;
  onClose: () => void;
}> = ({ filename, onClose }) => {
  const { t, dir } = useI18n();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/70 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-label={t("htmlNoteTitle")}
        dir={dir}
        data-testid="html-download-note-modal"
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-[#141A26] text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-md p-5 shadow-2xl space-y-4"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-emerald-500 font-display font-bold text-base">
            <CheckCircle2 className="w-5 h-5 shrink-0" />
            <span>{t("htmlNoteTitle")}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t("close")}
            className="p-1 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-3 text-xs leading-relaxed">
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#192030] border border-slate-200 dark:border-slate-700">
            <p className="text-slate-700 dark:text-slate-200">{t("htmlNoteOffline", { filename })}</p>
          </div>
          <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-start gap-2">
            <Info className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
            <p className="text-slate-700 dark:text-slate-200">{t("htmlNoteItchio", { filename })}</p>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-amber-500 text-slate-950 font-semibold text-xs hover:bg-amber-400"
          >
            {t("close")}
          </button>
        </div>
      </div>
    </div>
  );
};

export const InstallGuideModal: React.FC<{
  isIOS: boolean;
  onClose: () => void;
}> = ({ isIOS, onClose }) => {
  const { t, dir } = useI18n();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/70 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-label={t("installFallbackTitle")}
        dir={dir}
        data-testid="install-guide-modal"
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-[#141A26] text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-md p-5 shadow-2xl space-y-4"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 font-display font-bold text-base">
            <Laptop className="w-5 h-5 text-emerald-500" />
            <span>{t("installFallbackTitle")}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t("close")}
            className="p-1 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <svg viewBox="0 0 280 74" aria-hidden="true" className="w-full h-20 rounded-xl bg-[#0b0e14] border border-slate-700">
          <rect x="10" y="14" width="260" height="46" rx="8" fill="#1e293b" />
          <rect x="20" y="25" width="190" height="24" rx="6" fill="#0f172a" />
          <text x="30" y="40" fill="#94a3b8" fontSize="10" fontFamily="sans-serif">sparkforge.app</text>
          <circle cx="228" cy="37" r="12" fill="#f59e0b" fillOpacity="0.25" stroke="#f59e0b" strokeWidth="2" />
          <path d="M228 31 L228 40 M224 36 L228 40 L232 36" stroke="#fbbf24" strokeWidth="2" fill="none" />
          <circle cx="254" cy="33" r="2" fill="#cbd5e1" />
          <circle cx="254" cy="38" r="2" fill="#cbd5e1" />
          <circle cx="254" cy="43" r="2" fill="#cbd5e1" />
        </svg>

        <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
          {isIOS ? t("installIosGuide") : t("installFallbackGuide")}
        </p>

        <div className="flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-amber-500 text-slate-950 font-semibold text-xs hover:bg-amber-400"
          >
            {t("close")}
          </button>
        </div>
      </div>
    </div>
  );
};

export const ImportErrorModal: React.FC<{
  message: string;
  onClose: () => void;
}> = ({ message, onClose }) => {
  const { t, dir } = useI18n();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/70 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-label={t("importInvalidTitle")}
        dir={dir}
        data-testid="import-error-modal"
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-[#141A26] text-slate-900 dark:text-slate-100 border border-rose-500/40 rounded-2xl w-full max-w-sm p-5 shadow-2xl space-y-4"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-rose-500 font-display font-bold text-base">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <span>{t("importInvalidTitle")}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t("close")}
            className="p-1 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{message}</p>
        <div className="flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 font-semibold text-xs"
          >
            {t("close")}
          </button>
        </div>
      </div>
    </div>
  );
};
