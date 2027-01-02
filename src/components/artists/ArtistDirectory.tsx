"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, CalendarDays, ChevronLeft, ChevronRight, Heart, Loader2, MapPin, Search, Trophy, Video, X } from "lucide-react";
import { initialsOf } from "@/components/directory/ListingCard";
import { Countdown, VideoTile } from "@/components/artists/ArtistMedia";
import { useArtistLikes } from "@/lib/artistLikes";
import { dayLabel, kindsOf, lookOf, tint, useRoles, type ArtistLook } from "@/lib/artistLook";
import { isUpcoming, listingHref, useListings, videoOf, type Listing } from "@/lib/listings";
import { cn } from "@/lib/utils";

const KINDS = ["artist", "dancer", "musician"] as const;

type Row = { item: Listing; look: ArtistLook; kinds: string[] };

/** The pictures on an artist's card: the ones they picked, else their photo and their gallery. */
export function cardPicturesOf(item: Listing) {
  const picked = [...(item.cardPhotos ?? [])];
  const list = picked.length ? picked : [item.image, ...item.gallery, ...(item.show?.photos.map((p) => p.url) ?? [])];
  return [...new Set(list.filter((u): u is string => Boolean(u)))].slice(0, 6);
}

/** Their pictures, swiped or stepped through, with dots under them. */
function Pictures({ item, look, href }: { item: Listing; look: ArtistLook; href: string }) {
  const pictures = cardPicturesOf(item);
  const [at, setAt] = useState(0);
  const strip = useRef<HTMLDivElement>(null);
  const go = (i: number) => {
    const n = (i + pictures.length) % pictures.length;
    strip.current?.scrollTo({ left: n * strip.current.clientWidth, behavior: "smooth" });
    setAt(n);
  };
  if (!pictures.length) {
    return (
      <Link href={href} tabIndex={-1} className="flex aspect-[5/4] w-full items-center justify-center rounded-[20px] font-serif text-5xl font-bold" style={{ background: `linear-gradient(150deg, ${tint(look.theme.accent, 70)}, #fff)`, color: look.theme.deep }}>
        <span className="notranslate" translate="no">
          {initialsOf(item.name)}
        </span>
      </Link>
    );
  }
  return (
    <div className="group/pics relative">
      <div
        ref={strip}
        onScroll={(e) => setAt(Math.round(e.currentTarget.scrollLeft / Math.max(1, e.currentTarget.clientWidth)))}
        className="flex aspect-[5/4] w-full snap-x snap-mandatory overflow-x-auto rounded-[20px] bg-white [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {pictures.map((src, i) => (
          <Link key={src} href={href} tabIndex={-1} className="block h-full w-full shrink-0 snap-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} alt={i === 0 ? item.name : ""} loading="lazy" draggable={false} className="h-full w-full object-cover object-top" />
          </Link>
        ))}
      </div>
      {pictures.length > 1 && (
        <>
          <button type="button" onClick={() => go(at - 1)} aria-label="Previous photo" className="absolute left-2 top-1/2 hidden h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-[#19191b] shadow group-hover/pics:flex">
            <ChevronLeft className="h-4 w-4" aria-hidden />
          </button>
          <button type="button" onClick={() => go(at + 1)} aria-label="Next photo" className="absolute right-2 top-1/2 hidden h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-[#19191b] shadow group-hover/pics:flex">
            <ChevronRight className="h-4 w-4" aria-hidden />
          </button>
          <div className="mt-3 flex justify-center gap-1.5">
            {pictures.map((src, i) => (
              <button key={src} type="button" onClick={() => go(i)} aria-label={`Photo ${i + 1}`} className={cn("h-1.5 rounded-full transition-all", i === at ? "w-5 bg-[#19191b]" : "w-1.5 bg-[#b9bac2]")} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

/** One artist, as a card: their name and role on top, their pictures, what they do and where, and View profile and Like. */
function ArtistCard({ row, likes, liked, onLike, top }: { row: Row; likes: number; liked: boolean; onLike: () => void; top: boolean }) {
  const { item, look, kinds } = row;
  const { theme, Icon } = look;
  const next = item.show?.events.filter((e) => e.when === "upcoming" && isUpcoming(e.date)).length ?? 0;
  const href = listingHref(item);
  return (
    <article className="gs-rise flex flex-col rounded-[28px] border border-[#ece6dc] bg-[#f6f3ee] p-2 shadow-[0_6px_18px_-10px_rgba(60,30,10,0.25)] transition duration-300 hover:-translate-y-1 hover:shadow-[0_18px_36px_-16px_rgba(60,30,10,0.35)]">
      <header className="flex items-center justify-between gap-3 px-4 pb-2.5 pt-3">
        <Link href={href} className="notranslate min-w-0 truncate text-[13px] font-semibold uppercase tracking-[0.08em] text-[#4b4c55] hover:text-[#19191b]" translate="no">
          {item.name}
        </Link>
        <span className="flex shrink-0 items-center gap-1.5 text-[13px] font-semibold" style={{ color: theme.deep }}>
          <Icon className="h-3.5 w-3.5" aria-hidden /> {look.name}
        </span>
      </header>

      <div className="flex flex-1 flex-col rounded-[22px] bg-white p-3 shadow-[0_1px_3px_rgba(0,0,0,0.05)]">
        <div className="relative">
          <Pictures item={item} look={look} href={href} />
          {top && (
            <span className="absolute left-3 top-3 flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-bold text-[#a16207] shadow">
              <Trophy className="h-3.5 w-3.5" aria-hidden /> {"Most liked"}
            </span>
          )}
          {next > 0 && (
            <span className="absolute right-3 top-3 flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-bold text-green-700 shadow">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-green-500" aria-hidden /> {`${next} upcoming`}
            </span>
          )}
        </div>

        <div className="mt-3 flex items-start justify-between gap-3 px-1">
          <div className="min-w-0">
            <p className="truncate text-[22px] font-bold leading-tight tracking-[-0.5px] text-[#19191b]">{kinds[0] ?? look.name}</p>
            {item.location && (
              <p className="mt-1 flex items-center gap-1 truncate text-[13.5px] text-[#5b5d68]">
                <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden /> {item.location}
              </p>
            )}
          </div>
          <span className="shrink-0 rounded-lg border border-[#f3c6cf] bg-[#fff1f3] px-2.5 py-1 text-[13px] font-semibold text-[#c0264a]" aria-label={`${likes} likes`}>
            {`${likes} ${likes === 1 ? "like" : "likes"}`}
          </span>
        </div>

        <div className="mt-4 flex items-center gap-3">
          <Link href={href} className="flex h-12 flex-1 items-center justify-center gap-2 rounded-[14px] bg-[#19191b] text-[15px] font-semibold text-white transition-opacity hover:opacity-85">
            {"View profile"} <ArrowUpRight className="h-4 w-4" aria-hidden />
          </Link>
          <button
            type="button"
            onClick={onLike}
            aria-pressed={liked}
            aria-label={liked ? `You liked ${item.name}. Take your like back` : `Give ${item.name} a like`}
            title={liked ? "You liked this" : "Give a like"}
            className={cn("flex h-12 w-12 shrink-0 items-center justify-center rounded-[14px] border transition active:scale-90", liked ? "border-[#f3c6cf] bg-[#fff1f3] text-[#e11d48]" : "border-[#e3e3e8] text-[#4b4c55] hover:text-[#e11d48]")}
          >
            <Heart className="h-5 w-5" fill={liked ? "currentColor" : "none"} aria-hidden />
          </button>
        </div>
      </div>
    </article>
  );
}

/**
 * The Artists page, on the site's cream: a short heading with the search beside it, then every artist as a card (the most
 * liked first, likes live), and below them the coming events and their latest videos.
 */
export default function ArtistDirectory() {
  const { items, state, retry } = useListings(KINDS);
  const roles = useRoles();
  const { counts, mine, toggle } = useArtistLikes();
  const [query, setQuery] = useState("");
  const [note, setNote] = useState<string | null>(null);
  async function like(id: string) {
    const problem = await toggle(id);
    if (problem) {
      setNote(problem);
      window.setTimeout(() => setNote(null), 4000);
    }
  }

  const rows = useMemo<Row[]>(() => items.map((item) => ({ item, look: lookOf(item, roles), kinds: kindsOf(item) })), [items, roles]);
  // the most liked first; with the same likes, the newest
  const ranked = useMemo(() => [...rows].sort((a, b) => (counts[b.item.id] ?? 0) - (counts[a.item.id] ?? 0) || b.item.createdAt.localeCompare(a.item.createdAt)), [rows, counts]);
  const topId = ranked[0] && (counts[ranked[0].item.id] ?? 0) > 0 ? ranked[0].item.id : null;

  const q = query.trim().toLowerCase();
  const shown = ranked.filter((r) => !q || [r.item.name, r.look.name, r.item.location, r.item.about ?? "", ...r.kinds].join(" ").toLowerCase().includes(q));

  const upcoming = useMemo(
    () =>
      rows
        .flatMap((r) => (r.item.show?.events ?? []).filter((e) => e.when === "upcoming" && isUpcoming(e.date)).map((e) => ({ ...e, row: r })))
        .sort((a, b) => a.date.localeCompare(b.date))
        .slice(0, 12),
    [rows],
  );
  const videos = useMemo(
    () =>
      rows
        .flatMap((r) => [...(r.item.show?.videos ?? []).map((v) => ({ url: v.url, title: v.title })), ...r.item.videos.map((url) => ({ url, title: undefined as string | undefined }))].map((v) => ({ ...v, row: r })))
        .filter((v) => videoOf(v.url).kind !== "link")
        .slice(0, 6),
    [rows],
  );

  return (
    <div className="bg-cream-light text-[#1f2433]">
      {/* a short heading, and the search beside it */}
      <section className="px-5 pb-5 pt-8 sm:px-8 lg:px-20">
        <div className="mx-auto flex max-w-[1240px] flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="min-w-0">
            <p className="notranslate text-[11px] font-semibold tracking-[0.3em] text-[#b4530f]" translate="no">
              {"|| जय श्री श्याम ||"}
            </p>
            <h1 className="mt-1 font-serif text-2xl font-bold leading-tight text-[#3e1815] sm:text-[28px]">{"Artists of Baba Shyam’s darbar"}</h1>
            <p className="mt-1 text-[13.5px] text-[#6b5d52]">{state === "ready" && rows.length ? `${rows.length} ${rows.length === 1 ? "artist" : "artists"} · the most liked first` : "Singers, musicians and dancers of every jagran."}</p>
          </div>
          <label className="relative flex w-full items-center md:w-80">
            <Search className="pointer-events-none absolute left-3.5 h-4 w-4 text-[#8a7f76]" aria-hidden />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name, art or city"
              aria-label="Search artists"
              className="h-11 w-full rounded-full border border-[rgba(212,175,55,0.45)] bg-white pl-10 pr-9 text-[14px] text-[#1f2433] placeholder:text-[#9a8f86] focus:border-primary focus:outline-none"
            />
            {query && (
              <button type="button" aria-label="Clear the search" onClick={() => setQuery("")} className="absolute right-2.5 rounded-full p-1 text-[#8a7f76] hover:bg-black/5">
                <X className="h-4 w-4" />
              </button>
            )}
          </label>
        </div>
      </section>

      {/* the artists */}
      <section className="px-5 pb-14 sm:px-8 lg:px-20">
        <div className="mx-auto max-w-[1240px]">
          {state === "loading" && (
            <div className="flex justify-center py-16">
              <Loader2 className="h-8 w-8 animate-spin text-primary" aria-label="Loading" />
            </div>
          )}
          {state === "error" && (
            <div className="flex flex-col items-center gap-3 py-12 text-center">
              <p className="text-[#5b6075]">{"The artists could not be loaded."}</p>
              <button type="button" onClick={retry} className="rounded-full bg-primary px-6 py-2.5 text-sm font-bold text-white">
                {"Try again"}
              </button>
            </div>
          )}
          {state === "ready" && shown.length === 0 && (
            <div className="mx-auto flex max-w-md flex-col items-center gap-4 rounded-[24px] border border-dashed border-[rgba(212,175,55,0.6)] bg-white px-8 py-10 text-center">
              <p className="font-serif text-xl font-bold text-[#3e1815]">{rows.length ? "No artist matches" : "Artists will be listed here soon"}</p>
              {rows.length > 0 ? (
                <button type="button" onClick={() => setQuery("")} className="rounded-full bg-[#19191b] px-5 py-2.5 text-sm font-bold text-white">
                  {"Show all artists"}
                </button>
              ) : (
                <Link href="/signup?register=artist" className="rounded-full bg-primary px-6 py-3 text-sm font-bold text-white">
                  {"Register as an artist"}
                </Link>
              )}
            </div>
          )}
          {shown.length > 0 && (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {shown.map((row) => (
                <ArtistCard key={row.item.id} row={row} likes={counts[row.item.id] ?? 0} liked={mine.has(row.item.id)} onLike={() => void like(row.item.id)} top={row.item.id === topId} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* where they perform next */}
      {upcoming.length > 0 && !q && (
        <section className="px-5 pb-14 sm:px-8 lg:px-20">
          <div className="mx-auto max-w-[1240px]">
            <h2 className="mb-4 flex items-center gap-2 font-serif text-2xl font-bold text-[#3e1815]">
              <CalendarDays className="h-5 w-5 text-primary" aria-hidden /> {"Upcoming events"}
            </h2>
            <div className="-mx-5 flex snap-x gap-4 overflow-x-auto px-5 pb-3 [scrollbar-width:thin] sm:mx-0 sm:px-0">
              {upcoming.map((e) => {
                const { theme } = e.row.look;
                return (
                  <Link key={`${e.row.item.id}${e.id}`} href={`${listingHref(e.row.item)}#events`} className="group flex w-[270px] shrink-0 snap-start flex-col overflow-hidden rounded-[22px] border border-[#ece6dc] bg-white transition hover:-translate-y-1">
                    <span className="relative h-32 overflow-hidden" style={{ background: `linear-gradient(135deg, ${tint(theme.accent, 90)}, #ffffff)` }}>
                      {e.poster && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={e.poster} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
                      )}
                      <span className="absolute left-3 top-3 flex flex-col items-center rounded-2xl px-2.5 py-1.5 leading-none shadow-lg" style={{ background: theme.accent, color: theme.on }}>
                        <span className="font-serif text-xl font-bold">{dayLabel(e.date, { day: "numeric" })}</span>
                        <span className="text-[9.5px] font-bold uppercase">{dayLabel(e.date, { month: "short" })}</span>
                      </span>
                    </span>
                    <span className="flex flex-1 flex-col gap-1.5 p-4">
                      <span className="line-clamp-1 text-[15px] font-bold">{e.name}</span>
                      <span className="flex items-center gap-1 text-[12px] text-[#6b7085]">
                        <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden /> <span className="truncate">{e.place}</span>
                      </span>
                      <span className="mt-auto flex items-center justify-between gap-2 pt-2">
                        <span className="notranslate truncate text-[12px] font-semibold" style={{ color: theme.deep }} translate="no">
                          {e.row.item.name}
                        </span>
                        <Countdown date={e.date} accent={theme.deep} light />
                      </span>
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* their latest videos */}
      {videos.length > 0 && !q && (
        <section className="px-5 pb-16 sm:px-8 lg:px-20">
          <div className="mx-auto max-w-[1240px]">
            <h2 className="mb-5 flex items-center gap-2 font-serif text-2xl font-bold text-[#3e1815]">
              <Video className="h-5 w-5 text-primary" aria-hidden /> {"Latest videos"}
            </h2>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {videos.map((v, i) => (
                <figure key={`${v.row.item.id}${i}`} className="flex flex-col gap-3 rounded-[22px] border border-[#ece6dc] bg-white p-3">
                  <VideoTile url={v.url} title={v.title} accent={v.row.look.theme.accent} />
                  <figcaption className="flex items-center gap-2.5 px-1 pb-1">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full" style={{ background: tint(v.row.look.theme.accent, 45), color: v.row.look.theme.deep }}>
                      <v.row.look.Icon className="h-4 w-4" aria-hidden />
                    </span>
                    <Link href={listingHref(v.row.item)} className="notranslate truncate text-sm font-bold hover:underline" translate="no">
                      {v.row.item.name}
                    </Link>
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>
      )}
      {note && (
        <div role="status" className="fixed bottom-6 left-1/2 z-[95] max-w-[90vw] -translate-x-1/2 rounded-full bg-[#222] px-5 py-3 text-[14px] text-white shadow-lg">
          {note}
        </div>
      )}
    </div>
  );
}
