"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Loader2, MapPin, Search, X } from "lucide-react";
import { MotifIcon } from "@/components/directory/ListingArt";
import { initialsOf } from "@/components/directory/ListingCard";
import { listingHref, useListings, type Listing } from "@/lib/listings";
import { themeFor } from "@/lib/listingThemes";
import { FAMILIES, FAMILY_ORDER, familyOf, type ArtFamily } from "@/lib/artForms";
import { cn } from "@/lib/utils";

const KINDS = ["artist", "dancer", "musician"] as const;

/** One artist: their photo in a temple arch framed in their art's colours, the art, the name and the city. */
function ArtistCard({ item }: { item: Listing }) {
  const theme = themeFor(item);
  return (
    <Link
      href={listingHref(item)}
      className="group relative flex min-w-0 flex-col items-center overflow-hidden rounded-[28px] bg-white px-5 pb-6 pt-7 text-center shadow-[0_10px_30px_rgba(62,24,21,0.08)] ring-1 ring-black/5 transition-all duration-500 hover:-translate-y-2 hover:shadow-[0_26px_50px_rgba(62,24,21,0.18)]"
    >
      {/* the art's colour washing down from the top */}
      <span aria-hidden className="absolute inset-x-0 top-0 h-32 opacity-90" style={{ background: `linear-gradient(180deg, ${theme.soft}, transparent)` }} />
      <span aria-hidden className="absolute -right-6 -top-6 h-24 w-24 rounded-full opacity-20 blur-2xl transition-opacity group-hover:opacity-40" style={{ background: theme.glow }} />
      <div className="relative h-[200px] w-[160px] rounded-b-[22px] rounded-t-full p-[4px] shadow-[0_16px_30px_rgba(0,0,0,0.22)] transition-transform duration-500 group-hover:scale-[1.03]" style={{ background: `linear-gradient(160deg, ${theme.gold}, ${theme.glow} 55%, ${theme.main})` }}>
        {item.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={item.image} alt={item.name} loading="lazy" className="h-full w-full rounded-b-[18px] rounded-t-full object-cover" />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-3 rounded-b-[18px] rounded-t-full" style={{ background: `linear-gradient(170deg, ${theme.main}, ${theme.deep})`, color: theme.gold }}>
            <MotifIcon motif={theme.motif} className="h-12 w-12" />
            <span className="notranslate font-serif text-3xl font-bold" translate="no">
              {initialsOf(item.name)}
            </span>
          </div>
        )}
        <span className="absolute -bottom-3 left-1/2 flex h-9 w-9 -translate-x-1/2 items-center justify-center rounded-full text-white shadow-lg ring-4 ring-white" style={{ background: theme.main }}>
          <MotifIcon motif={theme.motif} className="h-4 w-4" />
        </span>
      </div>
      <p className="relative mt-6 text-[11px] font-bold uppercase tracking-[0.16em]" style={{ color: theme.ink }}>
        {item.tag}
      </p>
      <h3 className="notranslate relative mt-1.5 line-clamp-2 font-serif text-[21px] font-bold leading-snug text-[#3e1815]" translate="no">
        {item.name}
      </h3>
      {item.location && (
        <p className="relative mt-1.5 flex items-center gap-1 text-[13px] text-[#7a6a5e]">
          <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden />
          {item.location}
        </p>
      )}
      {item.badge && (
        <span className="relative mt-3 rounded-full px-3 py-1 text-[11px] font-bold" style={{ background: theme.soft, color: theme.ink }}>
          {item.badge}
        </span>
      )}
      <span className="relative mt-4 flex items-center gap-1.5 text-sm font-bold" style={{ color: theme.ink }}>
        {"View profile"} <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" aria-hidden />
      </span>
    </Link>
  );
}

/**
 * The Artists page's list: a search, then one section per art (singers, musicians, rhythm, dancers ...), each with its own
 * heading and cards. Chips at the top jump to a section.
 */
export default function ArtistDirectory() {
  const { items, state, retry } = useListings(KINDS);
  const [query, setQuery] = useState("");

  const groups = useMemo(() => {
    const q = query.trim().toLowerCase();
    const shown = q ? items.filter((i) => [i.name, i.tag, i.location, i.about ?? ""].join(" ").toLowerCase().includes(q)) : items;
    const by = new Map<ArtFamily, Listing[]>();
    shown.forEach((i) => by.set(familyOf(i), [...(by.get(familyOf(i)) ?? []), i]));
    return FAMILY_ORDER.filter((f) => by.has(f)).map((f) => ({ family: f, items: by.get(f)! }));
  }, [items, query]);

  return (
    <section className="relative -mt-12 bg-cream px-5 pb-20 sm:px-8 lg:px-20">
      <div className="relative mx-auto flex max-w-[1240px] flex-col gap-12">
        <div className="mx-auto flex w-full max-w-[760px] flex-col items-center gap-4 rounded-[28px] bg-white p-4 shadow-[0_18px_40px_rgba(62,24,21,0.12)] sm:p-5">
          <label className="relative flex w-full items-center">
            <Search className="pointer-events-none absolute left-4 h-5 w-5 text-maroon" aria-hidden />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search an artist, an art or a city"
              className="w-full rounded-full border border-[rgba(212,175,55,0.4)] bg-cream-light py-3.5 pl-12 pr-11 text-[15px] text-[#3e1815] placeholder:text-[#9a8a7e] focus:border-primary focus:outline-none"
            />
            {query && (
              <button type="button" aria-label="Clear the search" onClick={() => setQuery("")} className="absolute right-3 rounded-full p-1.5 text-[#7a6a5e] hover:bg-black/5">
                <X className="h-4 w-4" />
              </button>
            )}
          </label>
          {groups.length > 1 && (
            <nav aria-label="Arts" className="flex flex-wrap justify-center gap-2">
              {groups.map(({ family, items: list }) => (
                <a key={family} href={`#art-${family}`} className="flex items-center gap-1.5 rounded-full border border-[rgba(212,175,55,0.4)] bg-cream-light px-3.5 py-1.5 text-[13px] font-semibold text-maroon transition-colors hover:bg-maroon hover:text-white">
                  <MotifIcon motif={FAMILIES[family].motif} className="h-3.5 w-3.5" />
                  {FAMILIES[family].title}
                  <span className="rounded-full bg-black/5 px-1.5 text-[11px]">{list.length}</span>
                </a>
              ))}
            </nav>
          )}
        </div>

        {state === "loading" && (
          <div className="flex justify-center py-16">
            <Loader2 className="h-8 w-8 animate-spin text-primary" aria-label="Loading" />
          </div>
        )}
        {state === "error" && (
          <div className="flex flex-col items-center gap-3 py-12 text-center">
            <p className="text-[#595656]">{"The artists could not be loaded."}</p>
            <button type="button" onClick={retry} className="rounded-full bg-primary px-6 py-2.5 text-sm font-bold text-white">
              {"Try again"}
            </button>
          </div>
        )}
        {state === "ready" && groups.length === 0 && (
          <div className="flex flex-col items-center gap-4 py-12 text-center">
            <p className="font-serif text-2xl font-bold text-maroon">{query ? "No artist matches your search" : "Artists will be listed here soon"}</p>
            <Link href="/signup?register=artist" className="rounded-full bg-primary px-6 py-3 text-sm font-bold text-white">
              {"Register as an artist"}
            </Link>
          </div>
        )}

        {groups.map(({ family, items: list }, n) => {
          const f = FAMILIES[family];
          return (
            <section key={family} id={`art-${family}`} className="scroll-mt-32">
              <div className={cn("mb-7 flex flex-col items-center gap-2 text-center", n > 0 && "border-t border-[rgba(212,175,55,0.3)] pt-12")}>
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-maroon to-primary text-[#ffe08a] shadow-[0_10px_24px_rgba(107,31,31,0.3)]">
                  <MotifIcon motif={f.motif} className="h-6 w-6" />
                </span>
                <p className="text-sm font-semibold text-[#c2570c]">{f.hindi}</p>
                <h2 className="font-serif text-3xl font-bold text-[#3e1815] sm:text-4xl">{f.title}</h2>
                <p className="text-[15px] text-[#6b5a50]">{f.line}</p>
              </div>
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {list.map((item) => (
                  <ArtistCard key={item.id} item={item} />
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </section>
  );
}
