"use client";

import React, { createContext, useContext, useEffect, useState } from "react";

export type Lang = "en" | "bn";

interface LangContextValue {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (en: string, bn: string) => string;
}

const LangContext = createContext<LangContextValue>({
  lang: "en",
  setLang: () => {},
  t: (en) => en,
});

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>("en");

  useEffect(() => {
    try {
      const saved = localStorage.getItem("moto-bae-lang");
      if (saved === "bn" || saved === "en") {
        setLangState(saved);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  function setLang(next: Lang) {
    setLangState(next);
    try {
      localStorage.setItem("moto-bae-lang", next);
    } catch {
      // ignore storage errors
    }
  }

  function t(en: string, bn: string) {
    return lang === "bn" ? bn : en;
  }

  return (
    <LangContext.Provider value={{ lang, setLang, t }}>
      {children}
    </LangContext.Provider>
  );
}

export function useLang() {
  return useContext(LangContext);
}
