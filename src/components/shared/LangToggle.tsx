"use client";

import { useLang } from "@/lib/i18n";

export function LangToggle() {
  const { lang, setLang } = useLang();

  return (
    <div
      className="no-print inline-flex items-center rounded-full border border-zinc-200 bg-zinc-100 p-0.5 text-[11px] font-semibold"
      role="group"
      aria-label="Language"
    >
      <button
        type="button"
        onClick={() => setLang("en")}
        className={`rounded-full px-2.5 py-1 transition-colors cursor-pointer ${
          lang === "en"
            ? "bg-white text-zinc-950 shadow-2xs"
            : "text-zinc-500 hover:text-zinc-900"
        }`}
      >
        EN
      </button>
      <button
        type="button"
        onClick={() => setLang("bn")}
        className={`rounded-full px-2.5 py-1 transition-colors cursor-pointer ${
          lang === "bn"
            ? "bg-orange-500 text-white shadow-2xs"
            : "text-zinc-500 hover:text-zinc-900"
        }`}
      >
        বাংলা
      </button>
    </div>
  );
}
