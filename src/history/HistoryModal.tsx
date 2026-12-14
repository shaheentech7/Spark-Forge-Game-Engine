import React, { useEffect, useState } from "react";
import { Clock, Eye, History, RotateCcw, ShieldAlert, X } from "lucide-react";
import { ProjectSnapshot, SparkProject } from "../types/game";
import { useI18n } from "../i18n";

interface HistoryModalProps {
  project: SparkProject;
  snapshots: ProjectSnapshot[];
  onRestoreSnapshot: (snapshot: ProjectSnapshot) => void;
  onSaveManualSnapshot: () => void;
  onClose: () => void;
}

export const HistoryModal: React.FC<HistoryModalProps> = ({
  project,
  snapshots,
  onRestoreSnapshot,
  onSaveManualSnapshot,
  onClose,
}) => {
  const { t } = useI18n();
  const [previewSnap, setPreviewSnap] = useState<ProjectSnapshot | null>(null);
  const [confirmSnap, setConfirmSnap] = useState<ProjectSnapshot | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const formatTime = (ts: number) =>
    new Date(ts).toLocaleString([], {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/75 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-label={t("historyTitle")}
        data-testid="history-modal"
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-[#141A26] text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-3xl max-h-[88vh] flex flex-col shadow-2xl overflow-hidden"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <History className="w-5 h-5 text-amber-500" />
            <div>
              <h2 className="font-display text-lg font-bold">{t("historyTitle")}</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">{t("historySubtitle")}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              data-testid="save-snapshot-now-btn"
              onClick={onSaveManualSnapshot}
              className="px-3 py-1.5 rounded-lg bg-amber-500 text-slate-950 text-xs font-semibold hover:bg-amber-400 whitespace-nowrap"
            >
              Save Snapshot Now
            </button>
            <button
              type="button"
              data-testid="history-close-btn"
              onClick={onClose}
              aria-label={t("close")}
              className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* In-App Restore Confirmation Banner */}
        {confirmSnap && (
          <div
            data-testid="history-restore-confirm"
            className="mx-5 mt-4 p-3.5 rounded-xl bg-amber-500/15 border border-amber-500/50 flex flex-wrap items-center justify-between gap-3 text-xs"
          >
            <div className="flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-amber-500 shrink-0" />
              <span className="font-semibold">
                {t("historyConfirmRestore", {
                  label: confirmSnap.label,
                  time: formatTime(confirmSnap.createdAt),
                })}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setConfirmSnap(null)}
                className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 font-semibold"
              >
                {t("cancel")}
              </button>
              <button
                type="button"
                data-testid="confirm-restore-btn"
                onClick={() => {
                  onRestoreSnapshot(confirmSnap);
                  setConfirmSnap(null);
                  onClose();
                }}
                className="px-3 py-1.5 rounded-lg bg-amber-500 text-slate-950 font-bold hover:bg-amber-400"
              >
                {t("historyConfirmYes")}
              </button>
            </div>
          </div>
        )}

        <div className="p-5 overflow-y-auto flex-1">
          {previewSnap ? (
            <div className="space-y-4" data-testid="history-readonly-preview">
              <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-sky-500/10 border border-sky-500/40 text-xs">
                <span className="font-semibold text-sky-600 dark:text-sky-300">
                  {t("historyReadOnlyBanner")}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPreviewSnap(null)}
                    className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 font-semibold"
                  >
                    &larr; Back to List
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmSnap(previewSnap)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500 text-slate-950 font-bold hover:bg-amber-400"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    {t("historyRestoreThisVersion")}
                  </button>
                </div>
              </div>

              {(() => {
                const snapProj = previewSnap.project;
                const snapScene =
                  snapProj.scenes.find((s) => s.id === snapProj.activeSceneId) ?? snapProj.scenes[0];
                return (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                    <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#192030] border border-slate-200 dark:border-slate-700 space-y-2">
                      <div className="font-display font-bold text-sm">{snapProj.title}</div>
                      <div className="text-slate-500 dark:text-slate-400">
                        Snapshot: <strong>{previewSnap.label}</strong> · {formatTime(previewSnap.createdAt)}
                      </div>
                      <div className="text-slate-500 dark:text-slate-400">
                        {snapProj.dimension.toUpperCase()} · {snapProj.scenes.length} Scenes ·{" "}
                        {snapScene?.objects.length ?? 0} Objects · {snapScene?.rules.length ?? 0} Rules
                      </div>
                      <div className="pt-2 space-y-1 max-h-48 overflow-y-auto">
                        <div className="font-semibold text-slate-500">Objects in {snapScene?.name}:</div>
                        {(snapScene?.objects ?? []).map((o) => (
                          <div key={o.id} className="flex items-center justify-between py-1 border-b border-slate-200/60 dark:border-slate-800 last:border-0">
                            <span className="flex items-center gap-2">
                              <span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: o.color }} />
                              <span>{o.name}</span>
                            </span>
                            <span className="text-slate-400">{o.behavior}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#192030] border border-slate-200 dark:border-slate-700 space-y-2">
                      <div className="font-display font-bold text-sm">Scene Layout Preview (Read-Only)</div>
                      <svg
                        viewBox="0 0 960 520"
                        className="w-full h-44 rounded-lg border border-slate-300 dark:border-slate-700"
                        style={{ backgroundColor: snapScene?.backgroundColor || "#0f172a" }}
                      >
                        {(snapScene?.objects ?? []).map((o) => {
                          const rx = snapProj.dimension === "2d" ? o.x : 480 + o.x * 16;
                          const ry = snapProj.dimension === "2d" ? o.y : 260 + o.z * 16;
                          const rw = snapProj.dimension === "2d" ? Math.max(12, o.width) : 22;
                          const rh = snapProj.dimension === "2d" ? Math.max(12, o.height) : 22;
                          return (
                            <rect
                              key={o.id}
                              x={Math.max(4, Math.min(930, rx))}
                              y={Math.max(4, Math.min(490, ry))}
                              width={rw}
                              height={rh}
                              rx={4}
                              fill={o.color}
                              opacity={0.9}
                            />
                          );
                        })}
                      </svg>
                      <div className="text-slate-500 dark:text-slate-400">
                        Rules ({snapScene?.rules.length ?? 0}):{" "}
                        {(snapScene?.rules ?? []).map((r) => `${r.when} -> ${r.then}`).join(", ") || "None"}
                      </div>
                    </div>
                  </div>
                );
              })()}
            </div>
          ) : snapshots.length === 0 ? (
            <div className="py-12 text-center rounded-xl border border-dashed border-slate-300 dark:border-slate-700 text-xs text-slate-500">
              {t("historyEmpty")}
            </div>
          ) : (
            <div className="space-y-2">
              <div className="text-xs text-slate-500 dark:text-slate-400 mb-2">
                Showing {snapshots.length} / 30 saved snapshots for &ldquo;{project.title}&rdquo;
              </div>
              {snapshots.map((snap) => {
                const sc =
                  snap.project.scenes.find((s) => s.id === snap.project.activeSceneId) ?? snap.project.scenes[0];
                return (
                  <div
                    key={snap.id}
                    data-testid={`history-row-${snap.id}`}
                    className="p-3 rounded-xl bg-slate-50 dark:bg-[#192030] border border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="font-display font-bold text-sm text-slate-900 dark:text-white truncate">
                        {snap.label}
                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-slate-500 dark:text-slate-400 tabular-nums">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {formatTime(snap.createdAt)}
                        </span>
                        <span>·</span>
                        <span>{sc?.objects.length ?? 0} objects</span>
                        <span>·</span>
                        <span>{sc?.rules.length ?? 0} rules</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setPreviewSnap(snap)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 font-semibold hover:bg-slate-200/70 dark:hover:bg-slate-800"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        {t("historyPreview")}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmSnap(snap)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-500 text-slate-950 font-semibold hover:bg-amber-400"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        {t("historyRestore")}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
