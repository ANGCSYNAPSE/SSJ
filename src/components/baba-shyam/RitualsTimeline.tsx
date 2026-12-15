"use client";

import { useEffect, useId, useState } from "react";
import Link from "next/link";
import { AARTI_TIMES, SEASONS, currentSeason, type Season } from "@/lib/data/darshan";

/** What each of the five aartis is, in a line (the names are the temple's own). */
const MEANING: Record<string, string> = {
  mangala: "The first aarti of the day. Baba Shyam is woken and greeted at dawn.",
  shringar: "After the morning adornment (shringar), the aarti is offered to Baba Shyam in his decorated form.",
  bhog: "The midday aarti, when the bhog, the offering of food, is presented to Baba Shyam.",
  sandhya: "The evening aarti at dusk, sung with lamps as the day turns to night.",
  shayan: "The last aarti of the day, before Baba Shyam is put to rest for the night.",
};

/**
 * The five aartis of every day at Shri Shyam Mandir, in order, each with its winter and its summer time (the one in force today
 * is marked). The times come from the same timetable as the Darshan page (lib/data/darshan.ts), so they can never differ.
 */
export default function RitualsTimeline() {
  const [season, setSeason] = useState<Season>("winter");
  useEffect(() => setSeason(currentSeason()), []);
  const other: Season = season === "winter" ? "summer" : "winter";

  return (
    <div className="flex flex-col gap-12">
      <ol className="grid grid-cols-2 gap-x-2 gap-y-6 sm:gap-10 lg:grid-cols-5 lg:gap-0">
        {AARTI_TIMES.map((a, i) => (
          <li key={a.key} className="flex flex-col items-center gap-3 sm:gap-6">
            <div className="flex w-full items-center">
              <span className={`h-px flex-1 ${i === 0 ? "bg-transparent" : "bg-[#d4a017]/50"}`} />
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-[3px] border-white bg-maroon text-xs font-bold text-white">{i + 1}</span>
              <span className={`h-px flex-1 ${i === AARTI_TIMES.length - 1 ? "bg-transparent" : "bg-[#d4a017]/50"}`} />
            </div>
            <div className="flex flex-col items-center gap-2 px-1 sm:gap-3 sm:px-2">
              <div className="flex h-12 w-12 sm:h-16 sm:w-16 items-center justify-center rounded-xl bg-white shadow-[0_4px_5px_rgba(0,0,0,0.05)]">
                <DiyaFlame className="h-8 w-8 sm:h-11 sm:w-11" />
              </div>
              <p className="text-center font-serif text-base font-bold leading-tight text-[#6b1f1f] sm:text-xl">{a.name}</p>
              <p className="notranslate hindi-sub -mt-1.5 text-sm text-[#e87722]" translate="no">{a.hindi}</p>

              {/* the time in force now, and the other season's */}
              <div className="flex flex-col items-center gap-1.5">
                <p className="rounded-full bg-[#e87722] px-3.5 py-1 text-sm font-bold text-white">{a[season]}</p>
                <p className="text-[11px] text-[#6b4f4f]/80">
                  {SEASONS[season].label}{" time, now · "}
                  <span className="whitespace-nowrap">{SEASONS[other].label}: {a[other]}</span>
                </p>
              </div>
              <p className="max-w-[190px] text-center text-[12px] leading-snug sm:text-[13px] sm:leading-relaxed text-[#6b4f4f]">{MEANING[a.key]}</p>
            </div>
          </li>
        ))}
      </ol>

      <div className="mx-auto flex max-w-[760px] flex-col items-center gap-2 text-center">
        <p className="text-[13px] leading-relaxed text-[#6b4f4f]">
          {`${SEASONS.winter.label} timings run ${SEASONS.winter.months}; ${SEASONS.summer.label} timings run ${SEASONS.summer.months}.`}
        </p>
        <Link href="/aarti/darshan" className="text-sm font-bold text-[#e47105] hover:underline">
          {"See the full timetable and the aarti darshan"}
        </Link>
      </div>
    </div>
  );
}

/** A lit clay diya: a gold flame over a maroon lamp, the symbol of every aarti. */
function DiyaFlame({ className }: { className?: string }) {
  // each lamp gets its own gradient names: the same id twice on a page is invalid
  const key = useId().replace(/:/g, "");
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden>
      <defs>
        <radialGradient id={`diya-glow-${key}`} cx="50%" cy="40%" r="50%">
          <stop offset="0%" stopColor="#ffd56b" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#ffd56b" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`diya-flame-${key}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffe27a" />
          <stop offset="55%" stopColor="#ff9f1c" />
          <stop offset="100%" stopColor="#e8590c" />
        </linearGradient>
        <linearGradient id={`diya-bowl-${key}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#b5462a" />
          <stop offset="100%" stopColor="#6b1f1f" />
        </linearGradient>
      </defs>
      <circle cx="24" cy="17" r="14" fill={`url(#diya-glow-${key})`} />
      <path d="M24 4c4.200 5 6 8 6 11.200a6 6 0 0 1-12 0C18 12 19.800 9 24 4z" fill={`url(#diya-flame-${key})`} />
      <path d="M24 11.500c1.600 2 2.300 3.300 2.300 4.500a2.300 2.300 0 0 1-4.600 0c0-1.200.7-2.500 2.300-4.500z" fill="#fff3c4" />
      <path d="M24 21v3" stroke="#6b1f1f" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M5 26h38c-1.200 7.500-8.600 12.500-19 12.500S6.200 33.500 5 26z" fill={`url(#diya-bowl-${key})`} />
      <path d="M5 26h38" stroke="#d4a017" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M12 31.500c3.500 1.800 7.400 2.600 12 2.600s8.500-.8 12-2.600" fill="none" stroke="#f6dc8c" strokeOpacity="0.7" strokeWidth="1.2" strokeLinecap="round" />
      <path d="M17 42h14" stroke="#6b1f1f" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
