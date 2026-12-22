import React, { createContext, useContext, useEffect, useState } from 'react';
import { uiStrings, type Language } from '../i18n/translations';

interface LanguageContextValue {
  lang: Language;
  setLang: (lang: Language) => void;
  toggleLang: () => void;
  t: (typeof uiStrings)[Language];
}

const STORAGE_KEY = 'sddgh_language';

const LanguageContext = createContext<LanguageContextValue | null>(null);

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLangState] = useState<Language>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved === 'hi' ? 'hi' : 'en';
    } catch {
      return 'en';
    }
  });

  const setLang = (next: Language) => {
    setLangState(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // ignore storage quota errors
    }
  };

  const toggleLang = () => setLang(lang === 'en' ? 'hi' : 'en');

  useEffect(() => {
    document.documentElement.lang = lang;
    if (lang === 'hi') {
      document.title = 'श्री दाऊ दादा गेस्ट हाउस | गोवर्धन परिक्रमा मार्ग, आन्यौर, ब्रज भूमि';
    } else {
      document.title =
        'Shri Dau Dada Guest House | Govardhan Parikrama Marg, Anyor, Braj Bhoomi';
    }

    const siteOrigin = (import.meta.env.VITE_SITE_URL || window.location.origin).replace(/\/$/, '');
    const pageUrl = `${siteOrigin}${window.location.pathname === '/' ? '/' : window.location.pathname}`;
    let canonical = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    canonical.href = pageUrl;

    let ogUrl = document.querySelector('meta[property="og:url"]') as HTMLMetaElement | null;
    if (!ogUrl) {
      ogUrl = document.createElement('meta');
      ogUrl.setAttribute('property', 'og:url');
      document.head.appendChild(ogUrl);
    }
    ogUrl.content = pageUrl;
  }, [lang]);

  return (
    <LanguageContext.Provider value={{ lang, setLang, toggleLang, t: uiStrings[lang] }}>
      {children}
    </LanguageContext.Provider>
  );
};

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return ctx;
}
