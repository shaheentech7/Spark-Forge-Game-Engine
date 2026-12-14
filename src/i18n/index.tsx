import React, { createContext, useContext } from "react";
import { Globe } from "lucide-react";
import { LanguageCode } from "../types/game";
import { LANGUAGE_OPTIONS, TranslationDict, TranslationKey } from "./types";
import { en } from "./en";
import { hi } from "./hi";
import { ur } from "./ur";
import { bn } from "./bn";
import { ta } from "./ta";
import { es } from "./es";
import { ar } from "./ar";

export { LANGUAGE_OPTIONS, type LanguageOption, type TranslationKey, type TranslationDict } from "./types";

const DICTIONARIES: Record<LanguageCode, Partial<TranslationDict>> = {
  en,
  hi,
  ur,
  bn,
  ta,
  es,
  ar,
};

export function getLanguageDirection(lang: LanguageCode): "ltr" | "rtl" {
  const found = LANGUAGE_OPTIONS.find((opt) => opt.code === lang);
  return found?.dir ?? "ltr";
}

export function translate(
  lang: LanguageCode,
  key: TranslationKey,
  vars?: Record<string, string | number>,
): string {
  const dict = DICTIONARIES[lang] ?? en;
  let raw = dict[key] ?? en[key] ?? key;
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      raw = raw.split(`{${k}}`).join(String(v));
    }
  }
  return raw;
}

interface I18nContextValue {
  language: LanguageCode;
  dir: "ltr" | "rtl";
  t: (key: TranslationKey, vars?: Record<string, string | number>) => string;
  setLanguage: (lang: LanguageCode) => void;
}

const I18nContext = createContext<I18nContextValue>({
  language: "en",
  dir: "ltr",
  t: (key, vars) => translate("en", key, vars),
  setLanguage: () => {},
});

export const I18nProvider: React.FC<{
  language: LanguageCode;
  onChangeLanguage: (lang: LanguageCode) => void;
  children: React.ReactNode;
}> = ({ language, onChangeLanguage, children }) => {
  const dir = getLanguageDirection(language);
  const t = (key: TranslationKey, vars?: Record<string, string | number>) =>
    translate(language, key, vars);

  return (
    <I18nContext.Provider value={{ language, dir, t, setLanguage: onChangeLanguage }}>
      {children}
    </I18nContext.Provider>
  );
};

export function useI18n(): I18nContextValue {
  return useContext(I18nContext);
}

export const LanguageSelector: React.FC<{
  compact?: boolean;
  className?: string;
}> = ({ compact = false, className = "" }) => {
  const { language, setLanguage, t } = useI18n();

  return (
    <label
      title={t("languageLabel")}
      className={`inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 shrink-0 ${className}`}
    >
      <Globe className="w-3.5 h-3.5 text-sky-500 shrink-0" />
      <select
        data-testid="language-selector"
        aria-label={t("languageLabel")}
        value={language}
        onChange={(e) => setLanguage(e.target.value as LanguageCode)}
        className={`bg-transparent focus:outline-none cursor-pointer ${
          compact ? "max-w-[78px]" : "max-w-[125px]"
        }`}
      >
        {LANGUAGE_OPTIONS.map((opt) => (
          <option key={opt.code} value={opt.code} className="bg-white dark:bg-slate-900">
            {opt.nativeName}
          </option>
        ))}
      </select>
    </label>
  );
};
