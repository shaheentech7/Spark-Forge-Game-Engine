import React, { useEffect, useState } from "react";
import { CheckCircle2, MessageSquarePlus, Send, X } from "lucide-react";
import { FeedbackType } from "../types/game";
import { useI18n } from "../i18n";
import { getBrowserLabel, submitFeedbackReport } from "./feedbackService";

interface FeedbackWidgetProps {
  page: "home" | "editor";
  uid?: string | null;
}

export const FeedbackWidget: React.FC<FeedbackWidgetProps> = ({ page, uid }) => {
  const { t, language, dir } = useI18n();
  const [open, setOpen] = useState(false);
  const [type, setType] = useState<FeedbackType>("bug");
  const [message, setMessage] = useState("");
  const [screenshotNote, setScreenshotNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const resetAndClose = () => {
    setOpen(false);
    setSubmitted(false);
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (message.trim().length < 5) {
      setError(t("feedbackValidationMin"));
      return;
    }

    setSubmitting(true);
    try {
      await submitFeedbackReport({
        type,
        message,
        screenshotNote,
        language,
        page,
        uid,
      });
      setSubmitted(true);
      setMessage("");
      setScreenshotNote("");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "";
      if (msg.startsWith("RATE_LIMIT:")) {
        setError(t("feedbackRateLimit"));
      } else {
        setError("Could not send feedback right now. Please try again in a moment.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <button
        type="button"
        data-testid="floating-feedback-btn"
        onClick={() => {
          setSubmitted(false);
          setError(null);
          setOpen(true);
        }}
        title={t("feedbackTitle")}
        aria-label={t("feedbackBtn")}
        className={`fixed bottom-3 ${
          dir === "rtl" ? "left-4" : "right-4"
        } z-40 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-950 border border-slate-700 dark:border-slate-300 shadow-xl text-xs font-semibold hover:opacity-95 transition-opacity`}
      >
        <MessageSquarePlus className="w-4 h-4 text-amber-500" />
        <span>{t("feedbackBtn")}</span>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/75 flex items-center justify-center p-4"
          onClick={resetAndClose}
        >
          <div
            role="dialog"
            aria-label={t("feedbackTitle")}
            data-testid="feedback-modal"
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-[#141A26] text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-md shadow-2xl overflow-hidden"
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <MessageSquarePlus className="w-5 h-5 text-amber-500" />
                <h2 className="font-display text-base font-bold">{t("feedbackTitle")}</h2>
              </div>
              <button
                type="button"
                onClick={resetAndClose}
                aria-label={t("close")}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 text-xs">
              {submitted ? (
                <div data-testid="feedback-success" className="py-6 text-center space-y-3">
                  <div className="w-11 h-11 rounded-full bg-emerald-500/15 text-emerald-500 flex items-center justify-center mx-auto">
                    <CheckCircle2 className="w-6 h-6" />
                  </div>
                  <div className="font-display text-base font-bold">{t("feedbackSuccessTitle")}</div>
                  <p className="text-slate-600 dark:text-slate-400">{t("feedbackSuccessBody")}</p>
                  <button
                    type="button"
                    onClick={resetAndClose}
                    className="px-4 py-2 rounded-lg bg-amber-500 text-slate-950 font-semibold hover:bg-amber-400"
                  >
                    {t("close")}
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="space-y-1.5">
                    <span className="font-semibold text-slate-600 dark:text-slate-300 block">
                      {t("feedbackTypeLabel")}
                    </span>
                    <div className="grid grid-cols-3 gap-2">
                      {(
                        [
                          ["bug", t("feedbackTypeBug")],
                          ["idea", t("feedbackTypeIdea")],
                          ["other", t("feedbackTypeOther")],
                        ] as const
                      ).map(([val, label]) => (
                        <button
                          key={val}
                          type="button"
                          onClick={() => setType(val)}
                          className={`py-2 px-2 rounded-lg border font-semibold transition-colors ${
                            type === val
                              ? "bg-amber-500 text-slate-950 border-amber-500"
                              : "bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700"
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <label className="block space-y-1.5">
                    <span className="font-semibold text-slate-600 dark:text-slate-300">
                      {t("feedbackMessageLabel")}
                    </span>
                    <textarea
                      data-testid="feedback-message-input"
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      rows={4}
                      maxLength={1000}
                      placeholder={t("feedbackMessagePlaceholder")}
                      className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                  </label>

                  <label className="block space-y-1.5">
                    <span className="font-semibold text-slate-600 dark:text-slate-300">
                      {t("feedbackNoteLabel")}
                    </span>
                    <input
                      type="text"
                      value={screenshotNote}
                      onChange={(e) => setScreenshotNote(e.target.value)}
                      maxLength={300}
                      placeholder={t("feedbackNotePlaceholder")}
                      className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                  </label>

                  <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400">
                    {t("feedbackContextLabel")}: {getBrowserLabel()} · {language.toUpperCase()} · {page}
                  </div>

                  {error && (
                    <div className="text-rose-500 font-semibold" data-testid="feedback-error">
                      {error}
                    </div>
                  )}

                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={resetAndClose}
                      className="px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 font-semibold"
                    >
                      {t("cancel")}
                    </button>
                    <button
                      type="submit"
                      data-testid="feedback-submit-btn"
                      disabled={submitting}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-amber-500 text-slate-950 font-bold hover:bg-amber-400 disabled:opacity-50"
                    >
                      <Send className="w-3.5 h-3.5" />
                      {submitting ? t("feedbackSubmitting") : t("feedbackSubmit")}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
