import { createContext, useContext, useState, useEffect, ReactNode } from "react";

// Language configuration
export const LANGUAGES = {
  en: { code: "en", name: "English", flag: "🇺🇸" },
  es: { code: "es", name: "Español", flag: "🇪🇸" },
  hi: { code: "hi", name: "हिन्दी", flag: "🇮🇳" },
  pt: { code: "pt", name: "Português", flag: "🇧🇷" },
  zh: { code: "zh", name: "中文", flag: "🇨🇳" },
  fr: { code: "fr", name: "Français", flag: "🇫🇷" },
  de: { code: "de", name: "Deutsch", flag: "🇩🇪" },
  ar: { code: "ar", name: "العربية", flag: "🇸🇦" },
  sw: { code: "sw", name: "Kiswahili", flag: "🇰🇪" },
} as const;

export type LanguageCode = keyof typeof LANGUAGES;

interface LanguageContextType {
  currentLanguage: LanguageCode;
  setLanguage: (language: LanguageCode) => void;
  getLanguage: (code: LanguageCode) => typeof LANGUAGES[LanguageCode];
  getAllLanguages: () => typeof LANGUAGES;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

interface LanguageProviderProps {
  children: ReactNode;
}

export function LanguageProvider({ children }: LanguageProviderProps) {
  const [currentLanguage, setCurrentLanguage] = useState<LanguageCode>(() => {
    // Try to get language from localStorage, URL params, or browser preference
    const saved = localStorage.getItem("animus-language");
    if (saved && saved in LANGUAGES) {
      return saved as LanguageCode;
    }
    
    // Try URL params
    const urlParams = new URLSearchParams(window.location.search);
    const langParam = urlParams.get("lang");
    if (langParam && langParam in LANGUAGES) {
      return langParam as LanguageCode;
    }
    
    // Try browser language
    const browserLang = navigator.language.split("-")[0];
    if (browserLang in LANGUAGES) {
      return browserLang as LanguageCode;
    }
    
    // Default to English
    return "en";
  });

  const setLanguage = (language: LanguageCode) => {
    setCurrentLanguage(language);
    localStorage.setItem("animus-language", language);
    
    // Update URL param for sharing
    const url = new URL(window.location.href);
    url.searchParams.set("lang", language);
    window.history.replaceState({}, "", url.toString());
  };

  const getLanguage = (code: LanguageCode) => LANGUAGES[code];
  
  const getAllLanguages = () => LANGUAGES;

  // Set HTML lang attribute for accessibility
  useEffect(() => {
    document.documentElement.lang = currentLanguage;
  }, [currentLanguage]);

  const value: LanguageContextType = {
    currentLanguage,
    setLanguage,
    getLanguage,
    getAllLanguages,
  };

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (context === undefined) {
    throw new Error("useLanguage must be used within a LanguageProvider");
  }
  return context;
}