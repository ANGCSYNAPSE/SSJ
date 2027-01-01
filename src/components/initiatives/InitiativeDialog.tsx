"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import Link from "next/link";
import {
  Bath, BedDouble, CookingPot, Droplets, Footprints, HandHeart, Handshake, HeartPulse, Home, MessageCircleMore, School, Sparkles, Soup, Users, X, type LucideIcon,
} from "lucide-react";
import SevaDialog from "@/components/seva/SevaDialog";
import { useSevas } from "@/components/seva/SevaCatalogue";
import { type Initiative } from "@/lib/data/initiatives";
import { sevaForInitiative, type SevaType } from "@/lib/data/seva";

/** The mark beside each seva's label. */
const MARKS: Record<string, LucideIcon> = {
  annadan: Soup, "pani-ki-pyau": Droplets, shauchalay: Bath, "juta-seva": Footprints, dharamshala: BedDouble, "rain-basera": Home,
  health: HeartPulse, education: School, "swachh-vahini": Sparkles,
};
/** The marks of "How we serve", in order (phones show the second set). */
const WIDE_POINTS = [CookingPot, Soup, Users];
const PHONE_POINTS = [CookingPot, Users, Handshake];

/**
 * One seva, opened from its card. On a wide screen the picture stands on the left and the words on the right; on a phone the
 * picture is on top and the words come up over it as a sheet. Closes on Escape, a click outside, or the cross.
 */
export default function InitiativeDialog({ item, onClose }: { item: Initiative | null; onClose: () => void }) {
  const { sevas } = useSevas();
  // the seva form, opened from this service ("Give this seva")
  const [giving, setGiving] = useState<{ seva: SevaType; wish?: string } | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!item) return;
    const previous = document.activeElement as HTMLElement | null;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    // The page behind stays where it is while the window is open.
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      previous?.focus?.();
    };
  }, [item, onClose]);

  if (!item && !giving) return null;
  if (!item) return <SevaDialog seva={giving!.seva} initialWish={giving!.wish} onClose={() => setGiving(null)} />;

  const name = item.title.split(" (")[0];
  const Mark = MARKS[item.slug] ?? HandHeart;
  const [wideLead, phoneLead] = item.lead ?? [item.intro, item.desc];
  const points = item.serve ?? item.aims.map((a) => [a, a] as [string, string]);
  const give = () => {
    setGiving(sevaForInitiative(item.slug, name, sevas));
    onClose();
  };
  const hindi = (
    <span className="notranslate" translate="no">
      {item.hindi}
    </span>
  );
  const giveButton = (
    <button type="button" onClick={give} className="flex w-full items-center justify-center gap-3 rounded-2xl bg-gradient-to-b from-[#e8711f] to-[#d4560f] py-3.5 text-[18px] font-bold text-white md:py-3 md:text-[17px] shadow-[0_10px_24px_-10px_rgba(212,86,15,0.8)] transition hover:-translate-y-0.5 hover:brightness-105 sm:text-[22px]">
      <HandHeart className="h-6 w-6" strokeWidth={1.6} aria-hidden /> {"Give this seva"}
    </button>
  );

  return (
    <>
      {createPortal(
        <div className="fixed inset-0 z-[90] flex items-end justify-center bg-black/55 p-3 backdrop-blur-[2px] sm:items-center sm:p-6" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
          <div role="dialog" aria-modal="true" aria-label={item.title} className="gs-pop relative flex max-h-[92vh] w-full max-w-[440px] flex-col overflow-hidden rounded-[26px] bg-white shadow-2xl md:max-h-[min(88vh,600px)] md:max-w-[840px] md:flex-row">
            <button
              ref={closeRef}
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="absolute right-3.5 top-3.5 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-white text-[#2b1a14] shadow-md transition hover:bg-[#fdf0e6] md:right-4 md:top-4 md:h-9 md:w-9 md:bg-[#f6f1ed] md:shadow-none"
            >
              <X className="h-5 w-5" />
            </button>

            {/* the picture: on top on a phone, on the left on a wide screen */}
            <div className="relative aspect-[4/3] w-full shrink-0 bg-[#f7efe0] md:aspect-auto md:w-[42%]">
              <Image src={item.images[0]} alt={item.title} fill sizes="(min-width: 768px) 460px, 100vw" className="object-cover" style={item.focus ? { objectPosition: item.focus } : undefined} priority />
            </div>

            {/* the words: a sheet over the picture on a phone */}
            <div className="relative -mt-7 flex min-h-0 flex-1 flex-col overflow-y-auto rounded-t-[28px] bg-white px-5 pb-5 pt-3 [scrollbar-width:none] md:mt-0 md:rounded-none md:px-8 md:pb-7 md:pt-9 [&::-webkit-scrollbar]:hidden">
              <span aria-hidden className="mx-auto mb-4 h-1.5 w-12 shrink-0 rounded-full bg-[#e5e0dc] md:hidden" />

              <p className="flex items-center gap-3 text-[13px] font-bold uppercase tracking-[0.16em] text-[#e0621a] md:text-[13px]">
                <Mark className="hidden h-7 w-7 md:block" strokeWidth={1.5} aria-hidden />
                {item.tag}
              </p>
              <h2 className="mt-1 font-serif text-[40px] font-bold leading-[1.05] text-[#3a1712] md:mt-1.5 md:flex md:items-center md:gap-3 md:text-[42px]">
                {name}
                <span className="hidden h-8 w-px bg-[#d9cfc9] md:block" aria-hidden />
                <span className="hidden font-sans text-[40px] font-normal text-[#5b5250] md:inline md:text-[28px]">{hindi}</span>
              </h2>
              <p className="mt-1 text-[26px] text-[#6f6461] md:hidden">{hindi}</p>

              <p className="mt-3 text-[15.5px] leading-relaxed text-[#4a4443] md:mt-3 md:text-[15.5px]">
                <span className="hidden md:inline">{wideLead}</span>
                <span className="md:hidden">{phoneLead}</span>
              </p>

              <hr className="my-4 hidden border-[#eadfd9] md:block" />
              <h3 className="hidden font-serif text-[21px] font-bold text-[#3a1712] md:block">{"How we serve"}</h3>

              <ul className="mt-5 flex flex-col gap-3 md:mt-3 md:gap-2.5">
                {points.map(([wide, phone], i) => {
                  const Wide = WIDE_POINTS[i] ?? HandHeart;
                  const Phone = PHONE_POINTS[i] ?? HandHeart;
                  return (
                    <li key={wide} className="flex items-center gap-4">
                      <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#fdf0e6] text-[#e0621a] md:h-11 md:w-11 md:rounded-full">
                        <Wide className="hidden h-5 w-5 md:block" strokeWidth={1.6} aria-hidden />
                        <Phone className="h-8 w-8 md:hidden" strokeWidth={1.6} aria-hidden />
                      </span>
                      <span className="text-[17px] font-semibold text-[#2b1a14] md:text-[15px] md:font-normal">
                        <span className="hidden md:inline">{wide}</span>
                        <span className="md:hidden">{phone}</span>
                      </span>
                    </li>
                  );
                })}
              </ul>

              <hr className="my-5 border-[#eadfd9] md:hidden" />
              <div className="md:mt-5">{giveButton}</div>

              {/* phones: two outlined buttons; wide screens: two links with a line between */}
              <div className="mt-3 grid grid-cols-2 gap-3 md:mt-4 md:flex md:items-center md:justify-center md:gap-0">
                <Link href="/events" onClick={onClose} className="flex items-center justify-center gap-2 rounded-2xl border border-[#e6d6cc] py-3.5 text-[15px] font-semibold text-[#2b1a14] transition hover:bg-[#fdf6f1] md:rounded-none md:border-0 md:whitespace-nowrap md:px-5 md:py-1 md:text-center md:text-[15px] md:font-bold md:text-[#7a1e26] md:hover:bg-transparent md:hover:underline">
                  <Users className="h-5 w-5 md:hidden" strokeWidth={1.6} aria-hidden /> {"Volunteer with us"}
                </Link>
                <span aria-hidden className="hidden h-5 w-px bg-[#d9cfc9] md:block" />
                <Link href="/contact" onClick={onClose} className="flex items-center justify-center gap-2 rounded-2xl border border-[#e6d6cc] py-3.5 text-[15px] font-semibold text-[#2b1a14] transition hover:bg-[#fdf6f1] md:rounded-none md:border-0 md:whitespace-nowrap md:px-5 md:py-1 md:text-center md:text-[15px] md:font-bold md:text-[#7a1e26] md:hover:bg-transparent md:hover:underline">
                  <MessageCircleMore className="h-5 w-5 md:hidden" strokeWidth={1.6} aria-hidden /> {"Ask a question"}
                </Link>
              </div>
            </div>
          </div>
        </div>,
        document.body,
      )}
      {giving && <SevaDialog seva={giving.seva} initialWish={giving.wish} onClose={() => setGiving(null)} />}
    </>
  );
}
