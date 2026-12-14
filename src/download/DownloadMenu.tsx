import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  ChevronDown,
  Download,
  FileArchive,
  FileCode2,
  FileJson,
  HelpCircle,
  Laptop,
  Upload,
} from "lucide-react";
import { SparkProject } from "../types/game";
import { useI18n } from "../i18n";
import {
  downloadPlayableHtmlGame,
  downloadProjectBackupJson,
  downloadProjectZipBundle,
  validateImportedProjectJson,
} from "../engine/exporter";
import { usePWAInstall } from "../pwa/usePWAInstall";
import { DesktopDownloadHelpModal } from "./DesktopDownloadHelpModal";
import { HtmlDownloadNoteModal, ImportErrorModal, InstallGuideModal } from "./DownloadGuideModals";

interface DownloadMenuProps {
  project: SparkProject;
  authorName?: string;
  onImportProject?: (project: SparkProject) => void;
  onDownloaded?: (kind: "html" | "json" | "zip", filename: string) => void;
  onNotify?: (message: string) => void;
  buttonVariant?: "toolbar" | "card";
  align?: "left" | "right";
  testId?: string;
}

export const DownloadMenu: React.FC<DownloadMenuProps> = ({
  project,
  authorName,
  onImportProject,
  onDownloaded,
  onNotify,
  buttonVariant = "toolbar",
  align = "right",
  testId = "download-menu-btn",
}) => {
  const { t, dir } = useI18n();
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [open, setOpen] = useState(false);
  const [noteFilename, setNoteFilename] = useState<string | null>(null);
  const [showInstallGuide, setShowInstallGuide] = useState(false);
  const [showDesktopHelp, setShowDesktopHelp] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const [coords, setCoords] = useState<{ top: number; left: number }>({ top: 0, left: 0 });

  const btnRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  useLayoutEffect(() => {
    if (!open || !btnRef.current) return;
    const rect = btnRef.current.getBoundingClientRect();
    const menuWidth = 288;
    const margin = 8;
    const preferLeft = dir === "rtl" ? align === "right" : align === "left";
    let left = preferLeft ? rect.left : rect.right - menuWidth;
    left = Math.max(margin, Math.min(window.innerWidth - menuWidth - margin, left));
    const top = Math.min(window.innerHeight - 340, rect.bottom + 6);
    setCoords({ top: Math.max(margin, top), left });
  }, [open, align, dir]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        btnRef.current &&
        !btnRef.current.contains(target) &&
        menuRef.current &&
        !menuRef.current.contains(target)
      ) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("mousedown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("mousedown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const handleHtml = () => {
    setOpen(false);
    const filename = downloadPlayableHtmlGame(project);
    setNoteFilename(filename);
    onDownloaded?.("html", filename);
  };

  const handleJson = () => {
    setOpen(false);
    const filename = downloadProjectBackupJson(project);
    onDownloaded?.("json", filename);
    onNotify?.(`Saved backup: ${filename}`);
  };

  const handleZip = () => {
    setOpen(false);
    const filename = downloadProjectZipBundle(project, authorName);
    setNoteFilename(filename);
    onDownloaded?.("zip", filename);
  };

  const handleInstall = async () => {
    setOpen(false);
    if (isInstalled) {
      onNotify?.(t("installAppAlready"));
      return;
    }
    if (isInstallable) {
      const outcome = await install();
      if (outcome === "accepted") {
        onNotify?.("SparkForge installed!");
        return;
      }
    }
    setShowInstallGuide(true);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = validateImportedProjectJson(String(reader.result || ""));
      if (!result.ok) {
        setImportError(result.message);
      } else if (onImportProject) {
        onImportProject(result.project);
      }
    };
    reader.onerror = () => {
      setImportError("Could not read that file from your computer.");
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  const itemClass =
    "w-full flex items-start gap-2.5 px-3 py-2 text-left rounded-lg hover:bg-amber-500/15 hover:text-amber-600 dark:hover:text-amber-400 transition-colors";

  return (
    <>
      <div className="relative inline-block">
        <button
          ref={btnRef}
          type="button"
          data-testid={testId}
          aria-expanded={open}
          aria-haspopup="menu"
          onClick={() => setOpen((v) => !v)}
          title={t("downloadMenuBtn")}
          className={
            buttonVariant === "toolbar"
              ? "inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-emerald-500/50 text-emerald-600 dark:text-emerald-400 text-xs font-semibold hover:bg-emerald-500/10 whitespace-nowrap"
              : "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500 text-slate-950 text-xs font-semibold hover:bg-emerald-400 whitespace-nowrap"
          }
        >
          <Download className="w-3.5 h-3.5" />
          <span>{t("downloadMenuBtn")}</span>
          <ChevronDown className="w-3 h-3 opacity-80" />
        </button>

        <input
          ref={fileRef}
          type="file"
          accept=".json,application/json"
          onChange={handleFileChange}
          className="hidden"
        />
      </div>

      {open &&
        createPortal(
          <div
            ref={menuRef}
            role="menu"
            dir={dir}
            data-testid={`${testId}-popover`}
            style={{ top: coords.top, left: coords.left }}
            className="fixed w-72 rounded-xl bg-white dark:bg-[#141A26] border border-slate-200 dark:border-slate-700 shadow-2xl p-1.5 z-[70] text-slate-900 dark:text-slate-100"
          >
            <button type="button" role="menuitem" onClick={handleHtml} className={itemClass}>
              <FileCode2 className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
              <div className="min-w-0">
                <div className="text-xs font-semibold">{t("downloadHtmlOption")}</div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                  {t("downloadHtmlDesc")}
                </div>
              </div>
            </button>

            <button type="button" role="menuitem" onClick={handleJson} className={itemClass}>
              <FileJson className="w-4 h-4 text-sky-500 shrink-0 mt-0.5" />
              <div className="min-w-0">
                <div className="text-xs font-semibold">{t("downloadJsonOption")}</div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                  {t("downloadJsonDesc")}
                </div>
              </div>
            </button>

            {onImportProject && (
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setOpen(false);
                  fileRef.current?.click();
                }}
                className={itemClass}
              >
                <Upload className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <div className="text-xs font-semibold">{t("importProjectOption")}</div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                    {t("importProjectDesc")}
                  </div>
                </div>
              </button>
            )}

            <button type="button" role="menuitem" onClick={handleZip} className={itemClass}>
              <FileArchive className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
              <div className="min-w-0">
                <div className="text-xs font-semibold">{t("downloadZipOption")}</div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                  {t("downloadZipDesc")}
                </div>
              </div>
            </button>

            <div className="my-1 border-t border-slate-200 dark:border-slate-800" />

            <button type="button" role="menuitem" onClick={() => void handleInstall()} className={itemClass}>
              <Laptop className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <div className="min-w-0">
                <div className="text-xs font-semibold">{t("installAppOption")}</div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                  {isInstalled ? t("installAppAlready") : t("installAppDesc")}
                </div>
              </div>
            </button>

            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                setShowDesktopHelp(true);
              }}
              className={itemClass}
            >
              <HelpCircle className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
              <div className="min-w-0">
                <div className="text-xs font-semibold">{t("desktopHelpOption")}</div>
              </div>
            </button>
          </div>,
          document.body,
        )}

      {noteFilename && (
        <HtmlDownloadNoteModal filename={noteFilename} onClose={() => setNoteFilename(null)} />
      )}

      {showInstallGuide && (
        <InstallGuideModal isIOS={isIOS} onClose={() => setShowInstallGuide(false)} />
      )}

      {showDesktopHelp && (
        <DesktopDownloadHelpModal
          project={project}
          authorName={authorName}
          onImportProject={onImportProject}
          onNotify={onNotify}
          onClose={() => setShowDesktopHelp(false)}
        />
      )}

      {importError && (
        <ImportErrorModal message={importError} onClose={() => setImportError(null)} />
      )}
    </>
  );
};
