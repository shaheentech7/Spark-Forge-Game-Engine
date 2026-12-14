import React, { useEffect, useRef, useState } from "react";
import { AlertCircle, CheckCircle2, Download, FileCode2, FileJson, Laptop, Upload, X } from "lucide-react";
import { SparkProject } from "../types/game";
import { useI18n } from "../i18n";
import {
  downloadPlayableHtmlGame,
  downloadProjectBackupJson,
  downloadProjectZipBundle,
  validateImportedProjectJson,
} from "../engine/exporter";
import { InstallOutcome, usePWAInstall } from "../pwa/usePWAInstall";

interface DesktopDownloadHelpModalProps {
  project?: SparkProject | null;
  authorName?: string;
  onImportProject?: (project: SparkProject) => void;
  onNotify?: (msg: string) => void;
  onClose: () => void;
}

export const DesktopDownloadHelpModal: React.FC<DesktopDownloadHelpModalProps> = ({
  project,
  authorName,
  onImportProject,
  onNotify,
  onClose,
}) => {
  const { t, dir } = useI18n();
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showInstallSteps, setShowInstallSteps] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const handleInstallClick = async () => {
    if (isInstalled) {
      onNotify?.(t("installAppAlready"));
      return;
    }
    if (isInstallable) {
      const outcome: InstallOutcome = await install();
      if (outcome === "accepted") {
        onNotify?.("SparkForge installed!");
        return;
      }
    }
    setShowInstallSteps(true);
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportError(null);
    const reader = new FileReader();
    reader.onload = () => {
      const res = validateImportedProjectJson(String(reader.result || ""));
      if (!res.ok) {
        setImportError(res.message);
      } else if (onImportProject) {
        onImportProject(res.project);
        onClose();
      }
    };
    reader.onerror = () => {
      setImportError("Could not read that file from your computer.");
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/75 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-label={t("desktopHelpTitle")}
        dir={dir}
        data-testid="desktop-help-modal"
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-[#141A26] text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-4xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-500/15 text-amber-500 flex items-center justify-center">
              <Laptop className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold">{t("desktopHelpTitle")}</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">{t("desktopHelpSubtitle")}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t("close")}
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {/* Option 1: Playable Game HTML & ZIP */}
            <article className="rounded-xl bg-slate-50 dark:bg-[#192030] border border-slate-200 dark:border-slate-700 p-4 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                {/* Code-drawn screenshot-style illustration */}
                <svg
                  viewBox="0 0 260 136"
                  aria-hidden="true"
                  className="w-full h-32 rounded-lg border border-slate-300 dark:border-slate-700 bg-[#0b0e14]"
                >
                  {/* Browser / Offline window chrome */}
                  <rect x="8" y="8" width="244" height="120" rx="8" fill="#111827" stroke="#334155" />
                  <rect x="8" y="8" width="244" height="20" rx="8" fill="#1e293b" />
                  <circle cx="22" cy="18" r="3" fill="#ef4444" />
                  <circle cx="32" cy="18" r="3" fill="#f59e0b" />
                  <circle cx="42" cy="18" r="3" fill="#10b981" />
                  <rect x="54" y="13" width="128" height="10" rx="4" fill="#0f172a" />
                  <text x="60" y="21" fill="#94a3b8" fontSize="6.5" fontFamily="monospace">file:///my-game.html</text>
                  {/* Mini playable scene inside */}
                  <rect x="18" y="34" width="150" height="84" rx="6" fill="#0f172a" stroke="#1e293b" />
                  <rect x="24" y="96" width="138" height="14" rx="3" fill="#334155" />
                  <rect x="38" y="76" width="18" height="20" rx="3" fill="#38bdf8" />
                  <circle cx="88" cy="82" r="7" fill="#facc15" />
                  <circle cx="114" cy="70" r="7" fill="#facc15" />
                  <rect x="142" y="68" width="4" height="28" fill="#e2e8f0" />
                  <polygon points="146,68 158,74 146,80" fill="#10b981" />
                  {/* File / itch.io cards on right */}
                  <rect x="176" y="36" width="68" height="36" rx="5" fill="#f59e0b" fillOpacity="0.18" stroke="#f59e0b" />
                  <text x="184" y="51" fill="#fbbf24" fontSize="8" fontWeight="bold" fontFamily="sans-serif">.HTML</text>
                  <text x="184" y="63" fill="#cbd5e1" fontSize="6.5" fontFamily="sans-serif">Offline Play</text>
                  <rect x="176" y="78" width="68" height="38" rx="5" fill="#10b981" fillOpacity="0.16" stroke="#10b981" />
                  <text x="184" y="93" fill="#34d399" fontSize="8" fontWeight="bold" fontFamily="sans-serif">.ZIP</text>
                  <text x="184" y="105" fill="#cbd5e1" fontSize="6.5" fontFamily="sans-serif">+ README.txt</text>
                </svg>

                <div className="flex items-center gap-2 font-display font-bold text-sm text-amber-600 dark:text-amber-400">
                  <FileCode2 className="w-4 h-4 shrink-0" />
                  <span>{t("desktopOpt1Title")}</span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {t("desktopOpt1Body")}
                </p>
              </div>

              {project && (
                <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-200 dark:border-slate-700">
                  <button
                    type="button"
                    onClick={() => {
                      const name = downloadPlayableHtmlGame(project);
                      onNotify?.(`Downloaded ${name}`);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500 text-slate-950 text-xs font-semibold hover:bg-amber-400"
                  >
                    <Download className="w-3.5 h-3.5" />
                    .html
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const name = downloadProjectZipBundle(project, authorName);
                      onNotify?.(`Downloaded ${name}`);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 text-xs font-semibold hover:bg-slate-200/60 dark:hover:bg-slate-800"
                  >
                    <Download className="w-3.5 h-3.5" />
                    .zip
                  </button>
                </div>
              )}
            </article>

            {/* Option 2: Project Backup (.json) */}
            <article className="rounded-xl bg-slate-50 dark:bg-[#192030] border border-slate-200 dark:border-slate-700 p-4 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                {/* Code-drawn screenshot-style illustration */}
                <svg
                  viewBox="0 0 260 136"
                  aria-hidden="true"
                  className="w-full h-32 rounded-lg border border-slate-300 dark:border-slate-700 bg-[#0b0e14]"
                >
                  <rect x="14" y="16" width="96" height="104" rx="8" fill="#1e293b" stroke="#38bdf8" strokeWidth="1.5" />
                  <text x="24" y="34" fill="#38bdf8" fontSize="8" fontWeight="bold" fontFamily="monospace">.sparkforge.json</text>
                  <rect x="24" y="44" width="76" height="8" rx="3" fill="#334155" />
                  <rect x="24" y="58" width="60" height="8" rx="3" fill="#475569" />
                  <rect x="24" y="72" width="68" height="8" rx="3" fill="#334155" />
                  <rect x="24" y="88" width="48" height="18" rx="4" fill="#10b981" fillOpacity="0.25" stroke="#10b981" />
                  <text x="30" y="100" fill="#34d399" fontSize="7" fontFamily="sans-serif">Valid Check</text>
                  {/* Arrow */}
                  <path d="M118 68 L142 68" stroke="#f59e0b" strokeWidth="2.5" strokeDasharray="4 3" />
                  <polygon points="142,63 152,68 142,73" fill="#f59e0b" />
                  {/* Editor reload card */}
                  <rect x="156" y="20" width="90" height="96" rx="8" fill="#111827" stroke="#475569" />
                  <rect x="164" y="30" width="74" height="14" rx="4" fill="#1e293b" />
                  <text x="172" y="40" fill="#f8fafc" fontSize="7" fontFamily="sans-serif">SparkForge Editor</text>
                  <rect x="164" y="50" width="22" height="56" rx="3" fill="#1e293b" />
                  <rect x="190" y="50" width="48" height="56" rx="3" fill="#0f172a" stroke="#334155" />
                  <circle cx="214" cy="76" r="10" fill="#38bdf8" fillOpacity="0.35" stroke="#38bdf8" />
                </svg>

                <div className="flex items-center gap-2 font-display font-bold text-sm text-sky-500">
                  <FileJson className="w-4 h-4 shrink-0" />
                  <span>{t("desktopOpt2Title")}</span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {t("desktopOpt2Body")}
                </p>
              </div>

              <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-200 dark:border-slate-700">
                {project && (
                  <button
                    type="button"
                    onClick={() => {
                      const name = downloadProjectBackupJson(project);
                      onNotify?.(`Saved backup ${name}`);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-500 text-slate-950 text-xs font-semibold hover:bg-sky-400"
                  >
                    <Download className="w-3.5 h-3.5" />
                    .json
                  </button>
                )}
                {onImportProject && (
                  <>
                    <input
                      ref={fileRef}
                      type="file"
                      accept=".json,application/json"
                      onChange={handleImportFile}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => fileRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 text-xs font-semibold hover:bg-slate-200/60 dark:hover:bg-slate-800"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      {t("importProjectOption")}
                    </button>
                  </>
                )}
              </div>
            </article>

            {/* Option 3: Install SparkForge Desktop App (PWA) */}
            <article className="rounded-xl bg-slate-50 dark:bg-[#192030] border border-slate-200 dark:border-slate-700 p-4 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                {/* Code-drawn screenshot-style illustration */}
                <svg
                  viewBox="0 0 260 136"
                  aria-hidden="true"
                  className="w-full h-32 rounded-lg border border-slate-300 dark:border-slate-700 bg-[#0b0e14]"
                >
                  {/* Browser address bar highlight */}
                  <rect x="10" y="10" width="240" height="24" rx="6" fill="#1e293b" />
                  <rect x="20" y="15" width="168" height="14" rx="4" fill="#0f172a" />
                  <text x="28" y="25" fill="#94a3b8" fontSize="6.5" fontFamily="sans-serif">sparkforge.app</text>
                  {/* Highlighted install icon */}
                  <circle cx="206" cy="22" r="9" fill="#f59e0b" fillOpacity="0.25" stroke="#f59e0b" strokeWidth="1.5" />
                  <path d="M206 17 L206 24 M203 21 L206 24 L209 21" stroke="#fbbf24" strokeWidth="1.5" fill="none" />
                  <circle cx="232" cy="22" r="2" fill="#94a3b8" />
                  {/* Standalone App Window */}
                  <rect x="28" y="42" width="204" height="84" rx="8" fill="#111827" stroke="#10b981" strokeWidth="1.5" />
                  <rect x="28" y="42" width="204" height="16" rx="8" fill="#0f172a" />
                  <text x="40" y="53" fill="#f8fafc" fontSize="7" fontWeight="bold" fontFamily="sans-serif">SparkForge (Desktop Window)</text>
                  <rect x="40" y="68" width="44" height="44" rx="8" fill="#f59e0b" fillOpacity="0.2" stroke="#f59e0b" />
                  <path d="M64 76 L54 90 H62 L60 104 L71 88 H63 Z" fill="#fbbf24" />
                  <rect x="94" y="70" width="124" height="10" rx="3" fill="#1e293b" />
                  <rect x="94" y="86" width="96" height="8" rx="3" fill="#334155" />
                  <rect x="94" y="100" width="72" height="12" rx="4" fill="#10b981" />
                  <text x="102" y="109" fill="#0b0e14" fontSize="6.5" fontWeight="bold" fontFamily="sans-serif">Offline Ready</text>
                </svg>

                <div className="flex items-center gap-2 font-display font-bold text-sm text-emerald-500">
                  <Laptop className="w-4 h-4 shrink-0" />
                  <span>{t("desktopOpt3Title")}</span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {t("desktopOpt3Body")}
                </p>
              </div>

              <div className="pt-2 border-t border-slate-200 dark:border-slate-700">
                {isInstalled ? (
                  <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-500">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{t("installAppAlready")}</span>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => void handleInstallClick()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500 text-slate-950 text-xs font-semibold hover:bg-emerald-400"
                  >
                    <Laptop className="w-3.5 h-3.5" />
                    {t("installAppOption")}
                  </button>
                )}
              </div>
            </article>
          </div>

          {showInstallSteps && (
            <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/40 text-xs space-y-1.5">
              <div className="font-semibold text-amber-600 dark:text-amber-400">{t("installFallbackTitle")}</div>
              <p className="text-slate-700 dark:text-slate-200">
                {isIOS ? t("installIosGuide") : t("installFallbackGuide")}
              </p>
            </div>
          )}

          {importError && (
            <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/40 text-xs text-rose-500 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{importError}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
