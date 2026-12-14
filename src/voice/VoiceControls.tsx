import React, { useEffect, useRef, useState } from "react";
import { Check, HelpCircle, Mic, MicOff, X } from "lucide-react";
import {
  ParsedVoiceCommand,
  SUPPORTED_VOICE_EXAMPLES,
  parseVoiceCommand,
} from "./voiceParser";
import { useI18n } from "../i18n";

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

interface VoiceControlsProps {
  disabled?: boolean;
  onExecuteCommand: (cmd: ParsedVoiceCommand) => void;
}

export const VoiceControls: React.FC<VoiceControlsProps> = ({
  disabled = false,
  onExecuteCommand,
}) => {
  const { t, language } = useI18n();
  const speechSupported = Boolean(getSpeechRecognitionCtor());
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState<string | null>(null);
  const [pendingCmd, setPendingCmd] = useState<ParsedVoiceCommand | null>(null);
  const [unrecognized, setUnrecognized] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const recRef = useRef<SpeechRecognitionLike | null>(null);

  useEffect(() => {
    return () => {
      try {
        recRef.current?.stop();
      } catch {
        // ignore
      }
    };
  }, []);

  const startListening = () => {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) return;
    if (listening) {
      recRef.current?.stop();
      setListening(false);
      return;
    }

    setTranscript(null);
    setPendingCmd(null);
    setUnrecognized(false);

    const rec = new Ctor();
    rec.lang = language === "hi" ? "hi-IN" : "en-US";
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onresult = (ev) => {
      const heard = ev.results?.[0]?.[0]?.transcript?.trim() ?? "";
      setTranscript(heard);
      const parsed = parseVoiceCommand(heard);
      if (parsed) {
        setPendingCmd(parsed);
        setUnrecognized(false);
      } else {
        setPendingCmd(null);
        setUnrecognized(true);
      }
    };
    rec.onerror = () => {
      setListening(false);
    };
    rec.onend = () => {
      setListening(false);
    };

    recRef.current = rec;
    setListening(true);
    try {
      rec.start();
    } catch {
      setListening(false);
    }
  };

  return (
    <div className="relative flex items-center gap-1 shrink-0">
      {speechSupported && (
        <button
          type="button"
          data-testid="voice-mic-btn"
          disabled={disabled}
          onClick={startListening}
          title={t("voiceBtn")}
          aria-label={t("voiceBtn")}
          className={`inline-flex items-center gap-1 px-2 py-1.5 rounded-lg border text-xs font-semibold transition-colors disabled:opacity-40 whitespace-nowrap ${
            listening
              ? "bg-rose-500 text-white border-rose-500 animate-pulse"
              : "border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
          }`}
        >
          {listening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5 text-sky-500" />}
          <span className="hidden xl:inline">{t("voiceBtn")}</span>
        </button>
      )}

      <button
        type="button"
        data-testid="voice-help-btn"
        onClick={() => setShowHelp((v) => !v)}
        title={speechSupported ? t("voiceHelpTitle") : t("voiceUnsupported")}
        aria-label={t("voiceHelpTitle")}
        className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
      >
        {!speechSupported && <MicOff className="w-3.5 h-3.5 text-slate-400" />}
        <HelpCircle className="w-3.5 h-3.5 text-amber-500" />
        <span className="hidden 2xl:inline">{t("voiceBtn")}</span>
      </button>

      {/* Listening / Confirmation / Unrecognized Banner */}
      {(listening || pendingCmd || unrecognized) && (
        <div
          data-testid="voice-status-popover"
          className="fixed top-20 left-1/2 -translate-x-1/2 z-50 w-[min(92vw,440px)] rounded-xl bg-white dark:bg-[#141A26] border border-slate-200 dark:border-slate-700 shadow-2xl p-3.5 text-xs space-y-2.5"
        >
          {listening && (
            <div className="flex items-center justify-between gap-2 text-amber-500 font-semibold">
              <span className="inline-flex items-center gap-2">
                <Mic className="w-4 h-4 animate-pulse" />
                {t("voiceListening")}
              </span>
              <button
                type="button"
                onClick={() => {
                  recRef.current?.stop();
                  setListening(false);
                }}
                className="p-1 text-slate-400 hover:text-slate-800 dark:hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {pendingCmd && transcript && (
            <div className="space-y-2">
              <p className="font-semibold text-slate-900 dark:text-white">
                {t("voiceHeardPrompt", { transcript, action: pendingCmd.label })}
              </p>
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setPendingCmd(null);
                    setTranscript(null);
                  }}
                  className="px-3 py-1 rounded-lg border border-slate-300 dark:border-slate-700 font-semibold"
                >
                  {t("voiceCancel")}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onExecuteCommand(pendingCmd);
                    setPendingCmd(null);
                    setTranscript(null);
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-emerald-500 text-slate-950 font-bold hover:bg-emerald-400"
                >
                  <Check className="w-3.5 h-3.5" />
                  {t("voiceConfirmApply")}
                </button>
              </div>
            </div>
          )}

          {unrecognized && transcript && (
            <div className="space-y-2">
              <p className="font-semibold text-rose-500">
                {t("voiceUnknownCommand", { transcript })}
              </p>
              <p className="text-slate-600 dark:text-slate-300">{t("voiceCommandsListHint")}</p>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setUnrecognized(false);
                    setTranscript(null);
                  }}
                  className="px-3 py-1 rounded-lg border border-slate-300 dark:border-slate-700 font-semibold"
                >
                  {t("close")}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Supported Voice Commands Help Modal */}
      {showHelp && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/70 flex items-center justify-center p-4"
          onClick={() => setShowHelp(false)}
        >
          <div
            role="dialog"
            aria-label={t("voiceHelpTitle")}
            data-testid="voice-help-modal"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-2xl bg-white dark:bg-[#141A26] border border-slate-200 dark:border-slate-800 shadow-2xl p-5 space-y-3 text-xs"
          >
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <h3 className="font-display text-base font-bold">{t("voiceHelpTitle")}</h3>
              <button
                type="button"
                onClick={() => setShowHelp(false)}
                aria-label={t("close")}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-800 dark:hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {!speechSupported && (
              <div
                data-testid="voice-unsupported-note"
                className="p-3 rounded-xl bg-amber-500/15 border border-amber-500/40 text-amber-700 dark:text-amber-300 font-medium"
              >
                {t("voiceUnsupported")}
              </div>
            )}

            <div className="space-y-2">
              {SUPPORTED_VOICE_EXAMPLES.map((row, i) => (
                <div
                  key={i}
                  className="p-2.5 rounded-xl bg-slate-50 dark:bg-[#192030] border border-slate-200 dark:border-slate-700 space-y-1"
                >
                  <div className="font-semibold text-slate-900 dark:text-white">EN: {row.en}</div>
                  <div className="text-slate-500 dark:text-slate-400">HI: {row.hi}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
