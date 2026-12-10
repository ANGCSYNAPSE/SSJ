import Link from "next/link";
import { ArrowLeft, MapPin } from "lucide-react";
import ListingArt from "@/components/directory/ListingArt";
import { seedOf } from "@/lib/listingThemes";
import type { Mandir } from "@/lib/mandirs";

/** Temple bells hung on cords of different lengths along the top of the banner: [how far across, cord length]. */
const BELLS: [string, number][] = [["50%", 34], ["57%", 62], ["94%", 48]];

function Bell({ left, cord, gold }: { left: string; cord: number; gold: string }) {
  return (
    <svg aria-hidden className="pointer-events-none absolute top-[112px] hidden lg:block" style={{ left }} width="26" height={cord + 34} viewBox={`0 0 26 ${cord + 34}`}>
      <path d={`M13 0 V${cord}`} stroke={gold} strokeWidth="1.5" strokeDasharray="4 3" opacity="0.8" />
      <g transform={`translate(13 ${cord})`} fill={gold}>
        <circle r="3" />
        <path d="M-3 2 C -9 6 -7 16 -11 22 H11 C 7 16 9 6 3 2 Z" />
        <circle cy="25" r="3" />
      </g>
    </svg>
  );
}

/**
 * The banner of a mandir's own page: its name over temple artwork in the mandir's colours.
 */
export default function MandirBanner({ mandir: m }: { mandir: Mandir }) {
  const { theme } = m;
  return (
    <section className="relative isolate -mt-[112px] overflow-hidden pt-[112px]" style={{ background: theme.deep }}>
      <ListingArt theme={theme} seed={seedOf(m.slug)} className="absolute inset-0 -z-10 h-full w-full" />
      {/* darkens the side the words are on, so they read clearly over the artwork */}
      <div aria-hidden className="absolute inset-0 -z-10" style={{ background: `linear-gradient(90deg, ${theme.deep} 0%, ${theme.deep}cc 45%, transparent 85%)` }} />
      {BELLS.map(([left, cord]) => (
        <Bell key={left} left={left} cord={cord} gold={theme.gold} />
      ))}

      <div className="mx-auto flex min-h-[340px] max-w-[1200px] flex-col justify-center px-6 py-12 lg:min-h-[420px] lg:px-10 lg:py-16">
        <div className="flex min-w-0 flex-col items-start gap-4">
          <Link href="/mandir" className="flex items-center gap-1.5 rounded-full bg-white/15 px-3.5 py-1.5 text-sm font-semibold text-white backdrop-blur-sm transition hover:bg-white/25">
            <ArrowLeft className="h-4 w-4" aria-hidden /> {"All mandirs"}
          </Link>
          <h1 className="font-serif text-4xl font-bold leading-[1.1] text-white sm:text-5xl lg:text-[60px]">{m.name}</h1>
          <p className="text-2xl font-semibold" style={{ color: theme.gold }}>
            {m.hindi}
          </p>
          <span aria-hidden className="h-[3px] w-24 rounded-full" style={{ background: `linear-gradient(90deg, ${theme.gold}, transparent)` }} />
          <p className="max-w-[560px] text-base leading-relaxed text-white/90 sm:text-lg">{m.tagline}</p>
          <p className="flex items-center gap-2 text-sm font-semibold text-white/90">
            <MapPin className="h-4 w-4 shrink-0" style={{ color: theme.gold }} aria-hidden />
            {`${m.district}, ${m.state}`}
          </p>
        </div>
      </div>
      <span aria-hidden className="absolute inset-x-0 bottom-0 h-1.5" style={{ background: `linear-gradient(90deg, ${theme.main}, ${theme.gold}, ${theme.main})` }} />
    </section>
  );
}
