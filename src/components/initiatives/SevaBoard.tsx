"use client";

import { useCallback, useState } from "react";
import Image from "next/image";
import { ArrowRight, Clock } from "lucide-react";
import InitiativeDialog from "@/components/initiatives/InitiativeDialog";
import { ACTIVE_ROWS, initiativesBySlug, upcomingInitiatives, type Initiative } from "@/lib/data/initiatives";
import { cn } from "@/lib/utils";

const shell =
  "group flex w-full overflow-hidden rounded-[22px] border border-[#e0b94f]/40 bg-white text-left shadow-[0_12px_28px_-10px_rgba(62,24,21,0.18)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_22px_40px_-12px_rgba(62,24,21,0.28)] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#e87722]/50";

function Words({ item, large = false }: { item: Initiative; large?: boolean }) {
  return (
    <span className={cn("flex flex-1 flex-col items-start gap-1.5 sm:gap-2.5", large ? "justify-center p-4 sm:p-7 lg:p-10" : "p-3 sm:p-5")}>
      <span className="rounded-full bg-[#fdf0d5] px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-wide text-[#8a4b00] sm:px-3 sm:py-1 sm:text-[11px]">{item.tag}</span>
      <span className={cn("font-serif font-bold leading-[1.25] text-[#3e1815]", large ? "text-[20px] sm:text-[28px] lg:text-[36px]" : "text-[15px] sm:text-[21px]")}>{item.title}</span>
      <span className="notranslate hindi-sub text-xs font-semibold text-[#c2570c] sm:text-sm" translate="no">{item.hindi}</span>
      <span className={cn("leading-relaxed text-[#595656]", large ? "max-w-[460px] text-[13px] sm:text-base" : "line-clamp-3 text-[12px] sm:line-clamp-none sm:text-sm")}>{large ? item.intro : item.desc}</span>
      <span className="mt-auto flex items-center gap-1.5 pt-1 text-xs font-bold text-[#e47105] sm:text-sm">
        {"Learn more"}
        <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden />
      </span>
    </span>
  );
}

function Picture({ item, className, sizes }: { item: Initiative; className: string; sizes: string }) {
  return (
    <span className={cn("relative block overflow-hidden bg-[#f7efe0]", className)}>
      <Image src={item.images[0]} alt={item.title} fill sizes={sizes} style={item.focus ? { objectPosition: item.focus } : undefined} className="object-cover transition-transform duration-500 group-hover:scale-105" />
    </span>
  );
}

/** The shape of the pictures in a row, by how many cards share it. */
const ROW_STYLE: Record<number, { grid: string; picture: string; sizes: string }> = {
  // two to a row on a phone, so the cards stay small
  3: { grid: "grid-cols-2 lg:grid-cols-3", picture: "aspect-[4/3]", sizes: "(min-width: 1024px) 33vw, 50vw" },
  2: { grid: "grid-cols-2", picture: "aspect-[4/3] sm:aspect-[1400/764]", sizes: "50vw" },
};

/**
 * The seva now under way: three cards in the first row, two in the second, and Swachh Vahini across the third. Pressing a card
 * opens it.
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
                <button key={item.slug} type="button" onClick={() => setOpen(item)} aria-label={`${item.title}: read more`} className={cn(shell, alone ? "col-span-2 flex-row sm:col-span-1 sm:flex-col" : "flex-col")}>
                  <Picture item={item} className={cn(alone ? "w-[44%] shrink-0 sm:w-full" : "w-full", row.picture)} sizes={row.sizes} />
                  <Words item={item} />
                </button>
                );
              })}
            </div>
          ) : (
            items.map((item) => (
              <button key={item.slug} type="button" onClick={() => setOpen(item)} aria-label={`${item.title}: read more`} className={cn(shell, "flex-col lg:flex-row")}>
                <Picture item={item} className="aspect-[1400/764] w-full lg:w-[60%] lg:shrink-0" sizes="(min-width: 1024px) 60vw, 100vw" />
                <Words item={item} large />
              </button>
            ))
          );
        })}
      </div>
      <InitiativeDialog item={open} onClose={close} />
    </>
  );
}

/** The seva still to begin: their pictures blurred, marked "Coming soon", and not yet open to read. */
/** `more`: other plans still to begin, listed in the same phone box (on larger screens the page shows them itself). */
export function UpcomingSeva({ more = [] }: { more?: { title: string; hindi: string }[] }) {
  const items = upcomingInitiatives();
  return (
    <>
      {/* On a phone: one box, with every seva still to begin listed inside it */}
      <div className="relative overflow-hidden rounded-[22px] border border-dashed border-[#d4af37]/60 sm:hidden">
        {items[0] && <Image src={items[0].images[0]} alt="" aria-hidden fill sizes="100vw" className="scale-110 object-cover blur-[7px] saturate-50" />}
        <span aria-hidden className="absolute inset-0 bg-gradient-to-b from-[#3e1815]/70 via-[#3e1815]/80 to-[#3e1815]/90" />
        <div className="relative flex flex-col items-center gap-3 px-4 py-5 text-center text-white">
          <span className="flex items-center gap-1.5 rounded-full bg-[#ffd04f] px-3.5 py-1 text-[11px] font-extrabold uppercase tracking-wider text-[#4a0e0e] shadow-lg">
            <Clock className="h-3 w-3" aria-hidden />
            {"Coming soon"}
          </span>
          <ul className="grid w-full grid-cols-2 gap-2">
            {items.map((item) => (
              <li key={item.slug} className="rounded-xl border border-white/15 bg-white/10 px-2.5 py-2 backdrop-blur-sm">
                <p className="font-serif text-[14px] font-bold leading-tight">{item.title}</p>
                <p className="notranslate hindi-sub mt-0.5 text-[11px] font-semibold text-[#ffe08f]" translate="no">{item.hindi}</p>
              </li>
            ))}
            {more.map((item) => (
              <li key={item.title} className="rounded-xl border border-white/15 bg-white/10 px-2.5 py-2 backdrop-blur-sm">
                <p className="font-serif text-[14px] font-bold leading-tight">{item.title}</p>
                <p className="notranslate hindi-sub mt-0.5 text-[11px] font-semibold text-[#ffe08f]" translate="no">{item.hindi}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    <div className="hidden gap-6 sm:grid sm:grid-cols-2 lg:grid-cols-3">
      {items.map((item) => (
        <div key={item.slug} className="relative h-[300px] overflow-hidden rounded-[22px] border border-dashed border-[#d4af37]/60">
          <Image src={item.images[0]} alt="" aria-hidden fill sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" className="scale-110 object-cover blur-[7px] saturate-50" />
          <span aria-hidden className="absolute inset-0 bg-gradient-to-b from-[#3e1815]/35 via-[#3e1815]/55 to-[#3e1815]/80" />
          <div className="relative flex h-full flex-col items-center justify-center gap-3 px-6 text-center text-white">
            <span className="flex items-center gap-1.5 rounded-full bg-[#ffd04f] px-4 py-1.5 text-xs font-extrabold uppercase tracking-wider text-[#4a0e0e] shadow-lg">
              <Clock className="h-3.5 w-3.5" aria-hidden />
              {"Coming soon"}
            </span>
            <h3 className="font-serif text-2xl font-bold leading-tight [text-shadow:0_2px_10px_rgba(0,0,0,0.5)]">{item.title}</h3>
            <p className="notranslate hindi-sub text-sm font-semibold text-[#ffe08f]" translate="no">{item.hindi}</p>
          </div>
        </div>
      ))}
    </div>
    </>
  );
}
