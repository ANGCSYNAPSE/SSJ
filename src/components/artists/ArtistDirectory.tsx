"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, CalendarDays, LayoutGrid, Loader2, MapPin, Search, Video, X } from "lucide-react";
import { initialsOf } from "@/components/directory/ListingCard";
import { Countdown, VideoTile } from "@/components/artists/ArtistMedia";
import { dayLabel, kindsOf, lookOf, tint, useRoles, type ArtistLook } from "@/lib/artistLook";
import { isUpcoming, listingHref, useListings, videoOf, type Listing } from "@/lib/listings";
import { cn } from "@/lib/utils";

const KINDS = ["artist", "dancer", "musician"] as const;

type Row = { item: Listing; look: ArtistLook; kinds: string[] };

/** One artist: their photo in a round frame of their role's colour, and under it their name, kind and city. */
function ArtistCard({ row, index }: { row: Row; index: number }) {
  const { item, look, kinds } = row;
  const { theme, Icon } = look;
  const next = item.show?.events.filter((e) => e.when === "upcoming" && isUpcoming(e.date)).length ?? 0;
  return (
    <Link
      href={listingHref(item)}
      style={{ animationDelay: `${Math.min(index, 10) * 50}ms`, ["--glow" as string]: tint(theme.accent, 90) } as React.CSSProperties}
      className="ru-glass ru-mirror gs-rise group flex flex-col items-center rounded-[28px] px-4 pb-5 pt-6 text-center transition duration-500 hover:-translate-y-1.5 hover:shadow-[0_26px_50px_-18px_var(--glow)]"
    >
      <span className="relative">
        {/* a ring of the role's colour, glowing on hover */}
        <span aria-hidden className="absolute -inset-2 rounded-full opacity-0 blur-lg transition-opacity duration-500 group-hover:opacity-70" style={{ background: theme.accent }} />
        <span className="relative block h-28 w-28 rounded-full p-[3px] shadow-[0_12px_28px_-10px_rgba(30,40,80,0.45)] sm:h-32 sm:w-32" style={{ background: `conic-gradient(from 210deg, ${theme.accent}, #ffffff, ${theme.accent})` }}>
          <span className="block h-full w-full overflow-hidden rounded-full border-[3px] border-white bg-white">
            {item.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={item.image} alt={item.name} loading="lazy" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110" />
            ) : (
              <span className="flex h-full w-full items-center justify-center font-serif text-3xl font-bold" style={{ background: `linear-gradient(150deg, ${tint(theme.accent, 60)}, #fff)`, color: theme.deep }}>
                <span className="notranslate" translate="no">
                  {initialsOf(item.name)}
                </span>
              </span>
            )}
          </span>
          {/* the glass catching the light on the top of the photo */}
          <span aria-hidden className="pointer-events-none absolute inset-[6px] rounded-full bg-gradient-to-b from-white/35 via-transparent to-transparent" />
        </span>
        <span className="absolute -bottom-1 right-0 flex h-9 w-9 items-center justify-center rounded-full border-[3px] border-white shadow-md" style={{ background: theme.accent, color: theme.on }} title={look.name}>
          <Icon className="h-4 w-4" aria-hidden />
        </span>
        {next > 0 && (
          <span className="absolute -top-1 left-0 flex items-center gap-1 rounded-full border border-white bg-white/90 px-2 py-0.5 text-[10px] font-bold text-green-700 shadow">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-green-500" aria-hidden />
            {`${next} upcoming`}
          </span>
        )}
      </span>

      <span className="notranslate mt-4 line-clamp-2 font-serif text-[17px] font-bold leading-snug text-[#1f2433]" translate="no">
        {item.name}
      </span>
      <span className="mt-1 text-[12px] font-semibold" style={{ color: theme.deep }}>
        {kinds[0] ?? look.name}
        {kinds.length > 1 && <span className="opacity-60">{` +${kinds.length - 1}`}</span>}
      </span>
      {item.location && (
        <span className="mt-1.5 flex max-w-full items-center gap-1 text-[11.5px] text-[#6b7085]">
          <MapPin className="h-3 w-3 shrink-0" aria-hidden /> <span className="truncate">{item.location}</span>
        </span>
      )}
    </Link>
  );
}

/**
 * The Artists page, light and frosted: a short heading, one glass bar with the roles (and their kinds) and a search, the
 * coming events, the artists in round frames of their role's colour, and their latest videos.
 */
export default function ArtistDirectory() {
  const { items, state, retry } = useListings(KINDS);
  const roles = useRoles();
  const [query, setQuery] = useState("");
  const [roleKey, setRoleKey] = useState<string | null>(null);
  const [kind, setKind] = useState<string | null>(null);

  const rows = useMemo<Row[]>(() => items.map((item) => ({ item, look: lookOf(item, roles), kinds: kindsOf(item) })), [items, roles]);

  // the roles that have someone listed, in the Role Manager's order, with how many
  const chips = useMemo(() => {
    const by = new Map<string, { look: ArtistLook; count: number }>();
    rows.forEach(({ look }) => by.set(look.key, { look, count: (by.get(look.key)?.count ?? 0) + 1 }));
    const order = (key: string) => {
      const i = roles.findIndex((r) => r.id === key);
      return i < 0 ? 999 : i;
    };
    return [...by.entries()].sort(([a], [b]) => order(a) - order(b)).map(([key, v]) => ({ key, ...v }));
  }, [rows, roles]);

  const kindsHere = useMemo(() => {
    if (!roleKey) return [];
    const counts = new Map<string, number>();
    rows.filter((r) => r.look.key === roleKey).forEach((r) => r.kinds.forEach((k) => counts.set(k, (counts.get(k) ?? 0) + 1)));
    return [...counts.entries()].sort((a, b) => b[1] - a[1]);
  }, [rows, roleKey]);

  const q = query.trim().toLowerCase();
  const shown = rows.filter(
    (r) =>
      (!roleKey || r.look.key === roleKey) &&
      (!kind || r.kinds.includes(kind)) &&
      (!q || [r.item.name, r.look.name, r.item.location, r.item.about ?? "", ...r.kinds].join(" ").toLowerCase().includes(q)),
  );
  const grouped = !roleKey && !q && chips.length > 1;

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

  function pick(key: string | null) {
    setRoleKey(key);
    setKind(null);
  }

  const grid = "grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-5 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6";

  return (
    <div className="relative isolate overflow-hidden bg-gradient-to-br from-[#e9f0fb] via-[#f4f0fa] to-[#fdf3ec] text-[#1f2433]">
      {/* soft light behind the glass */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <span className="ru-drift absolute -left-40 top-0 h-[34rem] w-[34rem] rounded-full bg-[#9ec3ff]/50 blur-[120px]" />
        <span className="ru-drift-slow absolute right-[-12rem] top-[20rem] h-[36rem] w-[36rem] rounded-full bg-[#ffc2dc]/45 blur-[130px]" />
        <span className="ru-drift absolute bottom-0 left-[30%] h-[30rem] w-[30rem] rounded-full bg-[#ffd9b3]/45 blur-[120px]" />
      </div>

      {/* a short heading */}
      <section className="px-5 pb-6 pt-12 sm:px-8 lg:px-20 lg:pt-14">
        <div className="mx-auto flex max-w-[760px] flex-col items-center gap-2 text-center">
          <p className="gs-rise notranslate text-xs font-semibold tracking-[0.3em] text-[#b4530f]" translate="no">
            {"|| जय श्री श्याम ||"}
          </p>
          <h1 className="gs-rise font-serif text-3xl font-bold leading-tight sm:text-4xl">
            {"Artists of "}
            <span className="bg-gradient-to-r from-[#e87722] via-[#d94c8a] to-[#5b6ee8] bg-clip-text text-transparent">{"Baba Shyam’s darbar"}</span>
          </h1>
          <p className="gs-rise max-w-[560px] text-sm leading-relaxed text-[#5b6075] sm:text-[15px]">{"Singers, musicians, dancers and the teams behind every jagran. See where they perform next, and invite them to yours."}</p>
        </div>
      </section>

      {/* one glass bar: the roles, and the search */}
      <nav aria-label="Roles" className="sticky top-[112px] z-20 px-5 sm:px-8 lg:px-20">
        <div className="ru-glass mx-auto flex max-w-[1240px] flex-col gap-2 rounded-[24px] p-2 sm:flex-row sm:items-center">
          <div className="flex min-w-0 flex-1 gap-1.5 overflow-x-auto [scrollbar-width:none]">
            <button type="button" onClick={() => pick(null)} aria-pressed={!roleKey} className={cn("flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-[13px] font-bold transition", !roleKey ? "bg-[#1f2433] text-white shadow" : "text-[#3b3f55] hover:bg-white/70")}>
              <LayoutGrid className="h-3.5 w-3.5" aria-hidden /> {"All"}
              <span className={cn("rounded-full px-1.5 text-[10.5px]", !roleKey ? "bg-white/20" : "bg-black/5")}>{rows.length}</span>
            </button>
            {chips.map(({ key, look, count }) => {
              const on = roleKey === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => pick(on ? null : key)}
                  aria-pressed={on}
                  className={cn("flex shrink-0 items-center gap-1.5 rounded-full py-1 pl-1 pr-3 text-[13px] font-bold transition", !on && "text-[#3b3f55] hover:bg-white/70")}
                  style={on ? { background: look.theme.accent, color: look.theme.on, boxShadow: `0 8px 20px -8px ${look.theme.accent}` } : undefined}
                >
                  <span className="flex h-7 w-7 items-center justify-center rounded-full" style={on ? { background: "rgba(0,0,0,0.12)" } : { background: tint(look.theme.accent, 40), color: look.theme.deep }}>
                    <look.Icon className="h-3.5 w-3.5" aria-hidden />
                  </span>
                  {look.name}
                  <span className="rounded-full bg-black/5 px-1.5 text-[10.5px]">{count}</span>
                </button>
              );
            })}
          </div>
          <label className="relative flex shrink-0 items-center sm:w-60">
            <Search className="pointer-events-none absolute left-3 h-4 w-4 text-[#7a7f95]" aria-hidden />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name, art or city"
              aria-label="Search artists"
              className="h-9 w-full rounded-full border border-white/90 bg-white/70 pl-9 pr-8 text-[13px] text-[#1f2433] placeholder:text-[#8a8fa3] focus:border-[#9ab0e8] focus:outline-none"
            />
            {query && (
              <button type="button" aria-label="Clear the search" onClick={() => setQuery("")} className="absolute right-2 rounded-full p-1 text-[#7a7f95] hover:bg-black/5">
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </label>
        </div>
        {kindsHere.length > 1 && (
          <div className="gs-slide mx-auto mt-2 flex max-w-[1240px] flex-wrap justify-center gap-1.5">
            {kindsHere.map(([k, n]) => (
              <button key={k} type="button" onClick={() => setKind(kind === k ? null : k)} aria-pressed={kind === k} className={cn("ru-glass rounded-full px-3 py-1 text-[12px] font-semibold transition", kind === k ? "!bg-[#1f2433] text-white" : "text-[#3b3f55] hover:bg-white")}>
                {k} <span className="opacity-60">{n}</span>
              </button>
            ))}
          </div>
        )}
      </nav>

      {/* where they perform next */}
      {upcoming.length > 0 && !roleKey && !q && (
        <section className="px-5 pt-10 sm:px-8 lg:px-20">
          <div className="mx-auto max-w-[1240px]">
            <h2 className="mb-4 flex items-center gap-2 font-serif text-2xl font-bold">
              <CalendarDays className="h-5 w-5 text-[#d94c8a]" aria-hidden /> {"Upcoming events"}
            </h2>
            <div className="-mx-5 flex snap-x gap-4 overflow-x-auto px-5 pb-3 [scrollbar-width:thin] sm:mx-0 sm:px-0">
              {upcoming.map((e) => {
                const { theme } = e.row.look;
                return (
                  <Link key={`${e.row.item.id}${e.id}`} href={`${listingHref(e.row.item)}#events`} className="ru-glass ru-mirror group flex w-[270px] shrink-0 snap-start flex-col overflow-hidden rounded-[24px] transition hover:-translate-y-1">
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

      {/* the artists */}
      <section className="px-5 pb-16 pt-10 sm:px-8 lg:px-20">
        <div className="mx-auto flex max-w-[1240px] flex-col gap-10">
          {state === "loading" && (
            <div className="flex justify-center py-16">
              <Loader2 className="h-8 w-8 animate-spin text-[#5b6ee8]" aria-label="Loading" />
            </div>
          )}
          {state === "error" && (
            <div className="flex flex-col items-center gap-3 py-12 text-center">
              <p className="text-[#5b6075]">{"The artists could not be loaded."}</p>
              <button type="button" onClick={retry} className="rounded-full bg-[#1f2433] px-6 py-2.5 text-sm font-bold text-white">
                {"Try again"}
              </button>
            </div>
          )}
          {state === "ready" && shown.length === 0 && (
            <div className="ru-glass mx-auto flex flex-col items-center gap-4 rounded-[28px] px-8 py-10 text-center">
              <p className="font-serif text-xl font-bold">{rows.length ? "No artist matches" : "Artists will be listed here soon"}</p>
              {rows.length > 0 ? (
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    pick(null);
                  }}
                  className="rounded-full bg-[#1f2433] px-5 py-2.5 text-sm font-bold text-white"
                >
                  {"Show all artists"}
                </button>
              ) : (
                <Link href="/signup?register=artist" className="rounded-full bg-[#e87722] px-6 py-3 text-sm font-bold text-white">
                  {"Register as an artist"}
                </Link>
              )}
            </div>
          )}

          {grouped
            ? chips.map(({ key, look }) => {
                const list = shown.filter((r) => r.look.key === key);
                if (!list.length) return null;
                return (
                  <div key={key} className="flex flex-col gap-5">
                    <div className="flex items-center gap-3">
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl shadow-md" style={{ background: look.theme.accent, color: look.theme.on }}>
                        <look.Icon className="h-5 w-5" aria-hidden />
                      </span>
                      <div className="min-w-0 flex-1">
                        <h2 className="font-serif text-2xl font-bold leading-tight">{look.name}</h2>
                        {look.nameHi && (
                          <p className="notranslate text-[13px] font-semibold" style={{ color: look.theme.deep }} translate="no">
                            {look.nameHi}
                          </p>
                        )}
                      </div>
                      {list.length > 6 && (
                        <button type="button" onClick={() => pick(key)} className="ru-glass flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-[13px] font-bold transition hover:bg-white">
                          {`All ${list.length}`} <ArrowRight className="h-4 w-4" aria-hidden />
                        </button>
                      )}
                    </div>
                    <div className={grid}>
                      {list.slice(0, 12).map((row, i) => (
                        <ArtistCard key={row.item.id} row={row} index={i} />
                      ))}
                    </div>
                  </div>
                );
              })
            : shown.length > 0 && (
                <div className={grid}>
                  {shown.map((row, i) => (
                    <ArtistCard key={row.item.id} row={row} index={i} />
                  ))}
                </div>
              )}
        </div>
      </section>

      {/* their latest videos */}
      {videos.length > 0 && !roleKey && !q && (
        <section className="px-5 pb-16 sm:px-8 lg:px-20">
          <div className="mx-auto max-w-[1240px]">
            <h2 className="mb-5 flex items-center gap-2 font-serif text-2xl font-bold">
              <Video className="h-5 w-5 text-[#5b6ee8]" aria-hidden /> {"Latest videos"}
            </h2>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {videos.map((v, i) => (
                <figure key={`${v.row.item.id}${i}`} className="ru-glass ru-mirror flex flex-col gap-3 rounded-[24px] p-3">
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
    </div>
  );
}
