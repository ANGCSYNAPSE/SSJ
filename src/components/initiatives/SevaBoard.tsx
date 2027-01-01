"use client";

import { useCallback, useState } from "react";
import Image from "next/image";
import { ArrowRight, Hourglass } from "lucide-react";
import { useHindi } from "@/lib/hindi";
import InitiativeDialog from "@/components/initiatives/InitiativeDialog";
import { ACTIVE_ROWS, initiativesBySlug, isLive, upcomingInitiatives, type Initiative } from "@/lib/data/initiatives";
import { cn } from "@/lib/utils";

/** Said under a switched-off card and over the boards: the sevas begin one after another. */
export const STEP_BY_STEP = "चरणबद्ध तरीके से";

/** Under a card whose seva has not started yet: it will begin soon, in the reader's language. */
function StartingSoon() {
  const hindi = useHindi();
  return (
    <span key={String(hindi)} className="notranslate" translate="no">
      {hindi ? "जल्द शुरू होगा" : "Will start soon"}
    </span>
  );
}

/** "Step by step", in the reader's language: English words in English, the Hindi phrase in Hindi (kept as written). */
function StepByStep({ end = "", capital = false }: { end?: string; capital?: boolean }) {
  const hindi = useHindi();
  return (
    <span key={String(hindi)} className="notranslate" translate="no">
      {hindi ? `${STEP_BY_STEP}${end ? "।" : ""}` : `${capital ? "Step" : "step"} by step${end}`}
    </span>
  );
}

const shell =
  "group flex w-full overflow-hidden rounded-[22px] border border-[#e0b94f]/40 bg-white text-left shadow-[0_12px_28px_-10px_rgba(62,24,21,0.18)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_22px_40px_-12px_rgba(62,24,21,0.28)] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#e87722]/50";

/** A card that is switched off: its picture stays clear to see, but without colour, and it does not open. */
const offShell = "relative flex w-full cursor-default select-none overflow-hidden rounded-[22px] border border-[#d9cfc2] bg-[#f4f0ea] text-left";

function Words({ item, large = false, off = false }: { item: Initiative; large?: boolean; off?: boolean }) {
  return (
    <span className={cn("flex flex-1 flex-col items-start gap-1.5 sm:gap-2.5", large ? "justify-center p-4 sm:p-7 lg:p-10" : "p-3 sm:p-5")}>
      <span className={cn("rounded-full px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-wide sm:px-3 sm:py-1 sm:text-[11px]", off ? "bg-[#e6dfd5] text-[#7a6f66]" : "bg-[#fdf0d5] text-[#8a4b00]")}>
        {item.tag}
      </span>
      <span className={cn("font-serif font-bold leading-[1.25]", off ? "text-[#6f6259]" : "text-[#3e1815]", large ? "text-[20px] sm:text-[28px] lg:text-[36px]" : "text-[15px] sm:text-[21px]")}>{item.title}</span>
      <span className={cn("notranslate hindi-sub text-xs font-semibold sm:text-sm", off ? "text-[#9a8b7e]" : "text-[#c2570c]")} translate="no">
        {item.hindi}
      </span>
      <span className={cn("leading-relaxed", off ? "text-[#8a8078]" : "text-[#595656]", large ? "max-w-[460px] text-[13px] sm:text-base" : "line-clamp-3 text-[12px] sm:line-clamp-none sm:text-sm")}>{large ? item.intro : item.desc}</span>
      {off ? (
        <span className="mt-auto flex items-center gap-1.5 pt-1 text-xs font-bold text-[#8a8078] sm:text-sm">
          <Hourglass className="h-3.5 w-3.5" aria-hidden />
          <StartingSoon />
        </span>
      ) : (
        <span className="mt-auto flex items-center gap-1.5 pt-1 text-xs font-bold text-[#e47105] sm:text-sm">
          {"Learn more"}
          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden />
        </span>
      )}
    </span>
  );
}

function Picture({ item, className, sizes, off = false }: { item: Initiative; className: string; sizes: string; off?: boolean }) {
  return (
    <span className={cn("relative block overflow-hidden bg-[#f7efe0]", className)}>
      <Image
        src={item.images[0]}
        alt={item.title}
        fill
        sizes={sizes}
        style={item.focus ? { objectPosition: item.focus } : undefined}
        className={cn("object-cover", !off && "transition-transform duration-500 group-hover:scale-105")}
      />
      {/* the seva running now: a green ribbon across the corner, with a light that pulses */}
      {!off && (
        <span className="pointer-events-none absolute right-0 top-0 h-[96px] w-[96px] overflow-hidden sm:h-[120px] sm:w-[120px]">
          <span className="absolute right-[-38px] top-[18px] flex w-[150px] rotate-45 items-center justify-center gap-1.5 bg-gradient-to-r from-[#15803d] to-[#22a152] py-1 text-[9px] font-bold uppercase tracking-[0.14em] text-white shadow-[0_3px_8px_rgba(10,60,30,0.35)] sm:right-[-34px] sm:top-[24px] sm:text-[10.5px]">
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white opacity-75" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-white" />
            </span>
            {"Active now"}
          </span>
        </span>
      )}
      {/* a seva not started yet keeps its picture in full colour, with a small ribbon across the corner */}
      {off && (
        <span className="pointer-events-none absolute right-0 top-0 h-[96px] w-[96px] overflow-hidden sm:h-[120px] sm:w-[120px]">
          <span className="absolute right-[-38px] top-[18px] w-[150px] rotate-45 bg-gradient-to-r from-[#c2570c] to-[#e87722] py-1 text-center text-[9px] font-bold uppercase tracking-[0.14em] text-white shadow-[0_3px_8px_rgba(62,24,21,0.3)] sm:right-[-34px] sm:top-[24px] sm:text-[10.5px]">
            {"Coming soon"}
          </span>
        </span>
      )}
    </span>
  );
}

/** One card: the live seva opens to read; a switched-off one only shows itself. */
function Card({ item, onOpen, className, children }: { item: Initiative; onOpen: (i: Initiative) => void; className: string; children: (off: boolean) => React.ReactNode }) {
  const off = !isLive(item.slug);
  return off ? (
    <div className={cn(offShell, className)} aria-label={`${item.title}: will start soon`}>
      {children(true)}
    </div>
  ) : (
    <button type="button" onClick={() => onOpen(item)} aria-label={`${item.title}: read more`} className={cn(shell, className)}>
      {children(false)}
    </button>
  );
}

/** The shape of the pictures in a row, by how many cards share it. */
const ROW_STYLE: Record<number, { grid: string; picture: string; sizes: string }> = {
  // two to a row on a phone, so the cards stay small
  3: { grid: "grid-cols-2 lg:grid-cols-3", picture: "aspect-[4/3]", sizes: "(min-width: 1024px) 33vw, 50vw" },
  2: { grid: "grid-cols-2", picture: "aspect-[4/3] sm:aspect-[1400/764]", sizes: "50vw" },
};

/** The note over the boards: which seva runs now, and that the rest begin one by one. */
export function SevaStepNote() {
  return (
    <p className="mx-auto flex max-w-[720px] flex-wrap items-center justify-center gap-x-2 gap-y-1 rounded-2xl border border-[#e0b94f]/40 bg-white/70 px-4 py-2.5 text-center text-sm text-[#6b4a4a]">
      <span className="flex items-center gap-1.5 font-bold text-[#1e7b3a]">
        <span className="h-2 w-2 rounded-full bg-[#1e7b3a]" aria-hidden />
        {"Annadan is running now."}
      </span>
      <span>{"The other sevas will be started,"}</span>
      <span className="font-bold text-[#c2570c]">
        <StepByStep end="." />
      </span>
    </p>
  );
}

/**
 * The sevas: three cards in the first row, two in the second, and Swachh Vahini across the third. Only the live seva
 * (Annadan) is in colour and opens; the rest are shown switched off, with their pictures still clear.
 */
export function ActiveSeva() {
  const [open, setOpen] = useState<Initiative | null>(null);
  const close = useCallback(() => setOpen(null), []);
  return (
    <>
      <div className="flex flex-col gap-3 sm:gap-6">
        {ACTIVE_ROWS.map((slugs) => {
          const items = initiativesBySlug(slugs);
          const row = ROW_STYLE[items.length];
          // A row of one is a wide card: the picture beside the words.
          return row ? (
            <div key={slugs.join()} className={cn("grid gap-3 sm:gap-6", row.grid)}>
              {items.map((item, i) => {
                // on a phone the third of three would sit alone: it takes the whole row, its picture beside its words
                const alone = items.length === 3 && i === 2;
                return (
                  <Card key={item.slug} item={item} onOpen={setOpen} className={alone ? "col-span-2 flex-row sm:col-span-1 sm:flex-col" : "flex-col"}>
                    {(off) => (
                      <>
                        <Picture item={item} off={off} className={cn(alone ? "w-[44%] shrink-0 sm:w-full" : "w-full", row.picture)} sizes={row.sizes} />
                        <Words item={item} off={off} />
                      </>
                    )}
                  </Card>
                );
              })}
            </div>
          ) : (
            items.map((item) => (
              <Card key={item.slug} item={item} onOpen={setOpen} className="flex-col lg:flex-row">
                {(off) => (
                  <>
                    <Picture item={item} off={off} className="aspect-[1400/764] w-full lg:w-[60%] lg:shrink-0" sizes="(min-width: 1024px) 60vw, 100vw" />
                    <Words item={item} large off={off} />
                  </>
                )}
              </Card>
            ))
          );
        })}
      </div>
      <InitiativeDialog item={open} onClose={close} />
    </>
  );
}

/**
 * The sevas still to begin, switched off like the others: their pictures clear but without colour, and they do not open.
 * `more`: other plans still to begin, listed in the same phone box (on larger screens the page shows them itself).
 */
export function UpcomingSeva({ more = [] }: { more?: { title: string; hindi: string }[] }) {
  const items = upcomingInitiatives();
  return (
    <>
      {/* On a phone: two to a row, each a small switched-off card */}
      <div className="grid grid-cols-2 gap-3 sm:hidden">
        {items.map((item) => (
          <div key={item.slug} className={cn(offShell, "flex-col")}>
            <Picture item={item} off className="aspect-[4/3] w-full" sizes="50vw" />
            <div className="flex flex-col gap-0.5 p-3">
              <p className="font-serif text-[14px] font-bold leading-tight text-[#6f6259]">{item.title}</p>
              <p className="notranslate hindi-sub text-[11px] font-semibold text-[#9a8b7e]" translate="no">
                {item.hindi}
              </p>
            </div>
          </div>
        ))}
        {more.map((item) => (
          <div key={item.title} className={cn(offShell, "flex-col p-3")}>
            <p className="font-serif text-[14px] font-bold leading-tight text-[#6f6259]">{item.title}</p>
            <p className="notranslate hindi-sub text-[11px] font-semibold text-[#9a8b7e]" translate="no">
              {item.hindi}
            </p>
          </div>
        ))}
      </div>
      <div className="hidden gap-6 sm:grid sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => (
          <div key={item.slug} className={cn(offShell, "flex-col")}>
            <Picture item={item} off className="aspect-[16/10] w-full" sizes="(min-width: 1024px) 33vw, 50vw" />
            <div className="flex flex-col gap-1 p-5">
              <h3 className="font-serif text-xl font-bold leading-tight text-[#6f6259]">{item.title}</h3>
              <p className="notranslate hindi-sub text-sm font-semibold text-[#9a8b7e]" translate="no">
                {item.hindi}
              </p>
              <p className="mt-1 flex items-center gap-1.5 text-xs font-bold text-[#8a8078]">
                <Hourglass className="h-3.5 w-3.5" aria-hidden />
                <StartingSoon />
              </p>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
