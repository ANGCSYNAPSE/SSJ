"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown, Globe } from "lucide-react";
import { LOCALES, saveLocale, switchLanguage, type LocaleCode } from "@/lib/gtranslate";
import { useLocale } from "@/lib/useLocale";
import { cn } from "@/lib/utils";

/** The two languages that are always one press away; every other one is in the list behind the arrow. */
const MAIN: LocaleCode[] = ["hi", "en"];

const label = (code: LocaleCode) => LOCALES.find((l) => l.code === code)!.nativeLabel;
const OTHERS = LOCALES.filter((l) => !MAIN.includes(l.code));

/**
 * The language choice at the top of a page: हिंदी and English side by side, and the other languages in a list. A phone has
 * room for one of the two, so it offers the one not being read: English while reading Hindi, and Hindi otherwise.
 * `tone` suits it to a dark bar or a light one.
 */
export default function LanguageMenu({ tone = "light", className }: { tone?: "dark" | "light"; className?: string }) {
  const active = useLocale();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    const escape = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", away);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("mousedown", away);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  const choose = (code: LocaleCode) => {
    saveLocale(code);
    switchLanguage(code);
    setOpen(false);
  };

  const dark = tone === "dark";
  const other: LocaleCode = active === "hi" ? "en" : "hi";
  const inList = !MAIN.includes(active);
  // a deeper orange than the brand one: white text on it is easy to read (contrast 5.2:1, above the 4.5:1 needed)
  const on = "bg-pf-b34f00 text-white shadow";
  const off = dark ? "text-white/85 hover:bg-white/15 hover:text-white" : "text-pf-6b1f1f hover:bg-pf-fde9c4";
  const pill = "items-center whitespace-nowrap rounded-full px-3 text-xs font-bold transition-colors";
  const height = dark ? "h-7" : "h-8";

  return (
    <div ref={box} translate="no" className={cn("notranslate relative flex shrink-0 items-center", className)}>
      <div role="group" aria-label="Language" className={cn("flex items-center gap-0.5 rounded-full border p-0.5", dark ? "border-white/25 bg-white/10" : "border-pf-e0b94f bg-[#fff8ec]")}>
        {/* a tablet and a computer: both, with the one being read filled in */}
        {MAIN.map((code) => (
          <button key={code} type="button" onClick={() => choose(code)} aria-pressed={active === code} className={cn("hidden sm:flex", pill, height, active === code ? on : off)}>
            {label(code)}
          </button>
        ))}
        {/* a phone: the one not being read */}
        <button type="button" onClick={() => choose(other)} className={cn("flex sm:hidden", pill, height, off)}>
          {label(other)}
        </button>
        <button type="button" onClick={() => setOpen((v) => !v)} aria-label="More languages" aria-haspopup="menu" aria-expanded={open} className={cn("flex items-center gap-1 rounded-full px-2 text-xs font-bold transition-colors", height, inList ? on : off)}>
          {inList ? <span className="whitespace-nowrap">{label(active)}</span> : <Globe className="h-3.5 w-3.5" aria-hidden />}
          <ChevronDown className={cn("h-3.5 w-3.5 transition-transform", open && "rotate-180")} aria-hidden />
        </button>
      </div>

      {open && (
        <div role="menu" className={cn("absolute top-[calc(100%+6px)] z-[70] w-[160px] overflow-hidden rounded-lg border border-pf-d4af37/40 bg-white py-1 text-pf-3e1815 shadow-[0px_12px_28px_-8px_rgba(0,0,0,0.3)]", dark ? "left-0" : "right-0")}>
          {OTHERS.map((option) => (
            <button key={option.code} type="button" role="menuitemradio" aria-checked={active === option.code} onClick={() => choose(option.code)} className={cn("flex h-9 w-full items-center px-4 text-sm transition-colors hover:bg-[#f7f1e8]", active === option.code ? "bg-[#f7f1e8] font-bold text-pf-e87722" : "font-medium")}>
              {option.nativeLabel}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
