"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, HandHeart, Heart, Images } from "lucide-react";
import SevaArt from "@/components/seva/SevaArt";
import SevaDialog from "@/components/seva/SevaDialog";
import { Diya } from "@/components/seva/SevaPetals";
import { API_URL } from "@/lib/api";
import { INITIATIVES } from "@/lib/data/initiatives";
import { SEVA_TYPES, findSeva, type SevaType } from "@/lib/data/seva";
import { asWritten, shortDate, useCopy, useHindiWords } from "@/lib/hindi";
import { cn } from "@/lib/utils";

/**
 * "Sevas by our devotees": a small band on the home page where visitors see what others have given. It is a row of little
 * cards that moves along by itself and can be swiped:
 *  - each offering that has been paid for (the public donations feed; a giver who chose to stay private shows as "A devotee");
 *  - photographs members shared of their seva, once the team has approved them;
 *  - while there are few of those, invitations to the sevas nobody has given yet. Nothing here is made up.
 */

interface Offering {
  name: string;
  amount: number;
  cause: string | null;
  sevaType: string | null;
  wish: string | null;
  time: string;
}

interface Photo {
  id: string;
  folder: string;
  kind: "photo" | "video";
  url: string;
  caption: string | null;
}

type Card = { key: string } & ({ kind: "offering"; offering: Offering } | { kind: "photo"; photo: Photo } | { kind: "invite"; seva: SevaType });

const EN = {
  title: "Sevas by our devotees",
  subtitle: "Offered with love by the Shyam family",
  first: "No seva is listed yet. Yours could be the first.",
  give: "Offer your seva",
  anonymous: "A devotee",
  offered: "Offered this seva",
  invite: "Be the first to offer this seva",
  offer: "Offer",
  photo: "Shared by a devotee",
  today: "today",
  yesterday: "yesterday",
  days: (n: number) => `${n} days ago`,
  previous: "Earlier sevas",
  next: "More sevas",
};

const HI: typeof EN = {
  title: "भक्तों की सेवा",
  subtitle: "श्याम परिवार द्वारा प्रेम से अर्पित",
  first: "अभी तक कोई सेवा दर्ज नहीं है। पहली सेवा आपकी हो सकती है।",
  give: "आप भी सेवा करें",
  anonymous: "एक भक्त",
  offered: "यह सेवा अर्पित की",
  invite: "इस सेवा में सबसे पहले आप जुड़ें",
  offer: "सेवा करें",
  photo: "एक भक्त द्वारा साझा",
  today: "आज",
  yesterday: "कल",
  days: (n) => `${n} दिन पहले`,
  previous: "पहले की सेवाएँ",
  next: "और सेवाएँ",
};

const OWN = SEVA_TYPES.find((s) => s.special) as SevaType;

/** How many cards the row has at least: invitations make up the number. */
const AT_LEAST = 8;

const rupees = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;

/** Reads a public list; an empty one if it cannot be had. */
const read = <T,>(path: string): Promise<T[]> =>
  fetch(`${API_URL}/api/v1${path}`)
    .then((r) => (r.ok ? r.json() : null))
    .then((payload) => (Array.isArray(payload?.data) ? (payload.data as T[]) : []))
    .catch(() => []);

/** Offerings with a shared photograph after every second one, then invitations to the sevas not given yet. */
function cardsFrom(offerings: Offering[], photos: Photo[]): Card[] {
  const cards: Card[] = [];
  const pictures = [...photos];
  const addPhoto = () => {
    const photo = pictures.shift();
    if (photo) cards.push({ key: `p-${photo.id}`, kind: "photo", photo });
  };
  offerings.forEach((offering, i) => {
    cards.push({ key: `o-${offering.time}-${i}`, kind: "offering", offering });
    if (i % 2 === 1) addPhoto();
  });
  while (pictures.length) addPhoto();
  const given = new Set(offerings.map((o) => o.sevaType));
  const open = SEVA_TYPES.filter((s) => !given.has(s.slug));
  const wanted = cards.length === 0 ? open.length : Math.max(0, AT_LEAST - cards.length);
  return [...cards, ...open.slice(0, wanted).map((seva): Card => ({ key: `i-${seva.slug}`, kind: "invite", seva }))];
}

const frame = "group relative flex h-[132px] w-[286px] shrink-0 snap-start overflow-hidden rounded-2xl border border-[#e0b94f]/60 bg-white text-left shadow-[0_8px_20px_rgba(107,31,31,0.1)] transition-all hover:-translate-y-1 hover:border-[#e47105] hover:shadow-[0_14px_28px_rgba(107,31,31,0.18)]";

export default function DevoteeSevas() {
  const { t, hindi } = useCopy(EN, HI);
  const [cards, setCards] = useState<Card[] | null>(null);
  const [near, setNear] = useState(false);
  const [giving, setGiving] = useState<SevaType | null>(null);
  const section = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const hold = useRef({ over: false, touched: 0, seen: false });

  // Asked for only when the visitor comes near it, so a quick look at the top of the page costs the server nothing.
  useEffect(() => {
    const el = section.current;
    if (!el) return;
    const watch = new IntersectionObserver(
      ([entry]) => {
        hold.current.seen = entry.isIntersecting;
        if (entry.isIntersecting) setNear(true);
      },
      { rootMargin: "300px 0px" },
    );
    watch.observe(el);
    return () => watch.disconnect();
  }, []);

  useEffect(() => {
    if (!near) return;
    let cancelled = false;
    void Promise.all([read<Offering>("/donations/feed"), read<Photo>("/gallery?gallery=initiatives"), read<Photo>("/gallery?gallery=own-wish")]).then(([offerings, services, wishes]) => {
      if (cancelled) return;
      const photos = [...services, ...wishes].filter((p) => p.kind === "photo").slice(0, 8);
      setCards(cardsFrom(offerings.slice(0, 16), photos));
    });
    return () => {
      cancelled = true;
    };
  }, [near]);

  const step = useCallback((direction: 1 | -1) => {
    const el = track.current;
    const card = el?.firstElementChild as HTMLElement | null;
    if (!el || !card) return;
    const end = el.scrollWidth - el.clientWidth - 4;
    // at an end, go round to the other one
    if (direction === 1 && el.scrollLeft >= end) el.scrollTo({ left: 0, behavior: "smooth" });
    else if (direction === -1 && el.scrollLeft <= 4) el.scrollTo({ left: end, behavior: "smooth" });
    else el.scrollBy({ left: direction * (card.offsetWidth + 12), behavior: "smooth" });
  }, []);

  // Moves along by itself; waits while someone points at it or has just touched it.
  useEffect(() => {
    if (!cards || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => {
      const h = hold.current;
      if (!document.hidden && h.seen && !h.over && !giving && Date.now() - h.touched > 5000) step(1);
    }, 3000);
    return () => window.clearInterval(timer);
  }, [cards, giving, step]);

  const offerings = cards?.flatMap((c) => (c.kind === "offering" ? [c.offering] : [])) ?? [];
  const say = useHindiWords(
    offerings.flatMap((o) => [o.name, o.wish, findSeva(o.sevaType) ? null : o.cause]).concat(cards?.flatMap((c) => (c.kind === "photo" ? [c.photo.caption] : [])) ?? []),
    hindi,
  );

  const ago = (iso: string) => {
    const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
    return days <= 0 ? t.today : days === 1 ? t.yesterday : days < 30 ? t.days(days) : shortDate(iso, hindi);
  };
  const nameOfSeva = (seva: SevaType) => (hindi ? seva.hindi : seva.title);
  const touched = () => (hold.current.touched = Date.now());

  function draw(card: Card) {
    if (card.kind === "invite") {
      return (
        <button key={card.key} type="button" onClick={() => setGiving(card.seva)} className={cn(frame, "border-dashed")}>
          <SevaArt seva={card.seva} float={false} className="h-full w-[88px] shrink-0" />
          <span className="flex min-w-0 flex-1 flex-col justify-center gap-1.5 px-3">
            <span className="truncate font-serif text-[15px] font-bold text-[#6b1f1f]">{nameOfSeva(card.seva)}</span>
            <span className="line-clamp-2 text-xs leading-snug text-[#6b4f4f]">{t.invite}</span>
            <span className="inline-flex w-fit items-center gap-1 rounded-full bg-[#e47105] px-3 py-1 text-[11px] font-bold text-white transition-colors group-hover:bg-[#6b1f1f]">
              <Heart className="h-3 w-3" aria-hidden />
              {t.offer}
            </span>
          </span>
        </button>
      );
    }
    if (card.kind === "photo") {
      const { photo } = card;
      const seva = findSeva(photo.folder) ?? OWN;
      const initiative = INITIATIVES.find((i) => i.slug === photo.folder);
      const title = initiative ? (hindi ? initiative.hindi : initiative.title.split(" (")[0]) : nameOfSeva(seva);
      return (
        <button key={card.key} type="button" onClick={() => setGiving(seva)} className={frame}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photo.url} alt={photo.caption ?? title} loading="lazy" className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
          <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />
          <span className="relative mt-auto flex w-full flex-col gap-0.5 p-3 text-white">
            <span className="truncate font-serif text-[15px] font-bold">{title}</span>
            <span className="flex items-center gap-1.5 truncate text-[11px] text-white/85">
              <Images className="h-3 w-3 shrink-0" aria-hidden />
              <span className="truncate">{photo.caption ? say(photo.caption) : t.photo}</span>
            </span>
          </span>
        </button>
      );
    }
    const { offering } = card;
    const seva = findSeva(offering.sevaType) ?? OWN;
    const named = offering.name && offering.name !== "Anonymous";
    const name = named ? say(offering.name) : t.anonymous;
    return (
      <button key={card.key} type="button" onClick={() => setGiving(seva)} className={frame}>
        <SevaArt seva={seva} float={false} className="h-full w-[64px] shrink-0" />
        <span className="flex min-w-0 flex-1 flex-col px-3 py-2.5">
          <span className="flex items-center justify-between gap-2">
            <span className="truncate font-serif text-[14.5px] font-bold text-[#6b1f1f]">{findSeva(offering.sevaType) ? nameOfSeva(seva) : say(offering.cause ?? seva.title)}</span>
            <span className="shrink-0 rounded-full bg-[#fdf0d5] px-2 py-0.5 text-[11px] font-extrabold text-[#9a4b06]">{rupees(offering.amount)}</span>
          </span>
          <span className={cn("mt-1 line-clamp-2 text-xs leading-snug text-[#595656]", offering.wish && "italic")}>{offering.wish ? `“${say(offering.wish)}”` : t.offered}</span>
          <span className="mt-auto flex items-center gap-2">
            <span aria-hidden className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#f9e29c] to-[#c9962a] font-serif text-[11px] font-bold text-[#4a0e0e]">{name.trim().charAt(0)}</span>
            <span className="min-w-0 truncate text-xs font-bold text-[#3e1815]">{name}</span>
            <span className="ml-auto shrink-0 text-[10.5px] text-[#9a7a52]">{ago(offering.time)}</span>
          </span>
        </span>
      </button>
    );
  }

  const arrow = "absolute top-1/2 z-10 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-[#e0b94f] bg-white text-[#6b1f1f] shadow-lg transition hover:scale-110 sm:flex";

  return (
    <section ref={section} aria-label={t.title} className="relative overflow-hidden border-y border-[#e0b94f]/50 bg-gradient-to-r from-[#fdeccb] via-[#fff8ec] to-[#fdeccb] py-7">
      <span aria-hidden className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#e47105] via-[#ffd04f] to-[#e47105]" />
      <div key={String(hindi)} {...asWritten(hindi, "mx-auto flex max-w-[1240px] flex-wrap items-center justify-between gap-3 px-5 sm:px-14")}>
        <div className="flex min-w-0 items-center gap-3">
          <Diya className="h-10 w-10 shrink-0 drop-shadow-[0_0_10px_rgba(255,160,50,0.7)]" />
          <div className="min-w-0">
            <h2 className="font-serif text-2xl font-bold leading-tight text-[#6b1f1f] sm:text-[28px]">{t.title}</h2>
            <p className="text-[13px] text-[#7a5a3a]">{cards && offerings.length === 0 && !cards.some((c) => c.kind === "photo") ? t.first : t.subtitle}</p>
          </div>
        </div>
        <a href="#give-seva" className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#f47700] to-[#ff9417] px-5 py-2.5 text-sm font-bold text-white shadow-[0_10px_22px_rgba(244,119,0,0.35)] transition-transform hover:-translate-y-0.5">
          <HandHeart className="h-4 w-4" aria-hidden />
          {t.give}
        </a>
      </div>

      <div
        className="relative mx-auto mt-4 max-w-[1240px] px-5 sm:px-14"
        onMouseEnter={() => (hold.current.over = true)}
        onMouseLeave={() => (hold.current.over = false)}
        onFocus={() => (hold.current.over = true)}
        onBlur={() => (hold.current.over = false)}
      >
        <div key={String(hindi)} ref={track} onTouchStart={touched} onTouchMove={touched} onWheel={touched} {...asWritten(hindi, "flex snap-x snap-mandatory gap-3 overflow-x-auto pb-3 pt-1.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden")}>
          {cards ? cards.map(draw) : Array.from({ length: 5 }, (_, i) => <span key={i} aria-hidden className="h-[132px] w-[286px] shrink-0 animate-pulse rounded-2xl bg-white/70" />)}
        </div>
        <button type="button" onClick={() => { touched(); step(-1); }} aria-label={t.previous} className={cn(arrow, "left-2")}>
          <ChevronLeft className="h-5 w-5" aria-hidden />
        </button>
        <button type="button" onClick={() => { touched(); step(1); }} aria-label={t.next} className={cn(arrow, "right-2")}>
          <ChevronRight className="h-5 w-5" aria-hidden />
        </button>
      </div>

      <SevaDialog seva={giving} onClose={() => setGiving(null)} />
    </section>
  );
}
