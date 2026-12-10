"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowUpDown, ChevronDown, ChevronLeft, ChevronRight, Grid3X3, List, Loader2, MapPin, Search, SlidersHorizontal, Tag, X } from "lucide-react";
import ListingCard from "@/components/directory/ListingCard";
import { KIND_LABEL, useListings, type Listing, type ListingKind } from "@/lib/listings";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 12;
/** The search and the filters appear once there are more listings than this. */
const SEARCH_ABOVE = 5;
const SORTS = { newest: "Newest first", name: "Name (A to Z)" } as const;
type Sort = keyof typeof SORTS;

function Select({ icon: Icon, label, value, onChange, options }: { icon: typeof Tag; label: string; value: string; onChange: (v: string) => void; options: { value: string; label: string }[] }) {
  return (
    <label className="relative flex min-w-0 items-center rounded-full border border-[rgba(212,175,55,0.35)] bg-cream-light">
      <Icon className="pointer-events-none absolute left-3.5 h-4 w-4 text-maroon" aria-hidden />
      <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} className="w-full appearance-none bg-transparent py-3 pl-10 pr-9 text-sm font-medium text-maroon focus:outline-none">
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-3.5 h-4 w-4 text-maroon" aria-hidden />
    </label>
  );
}

const unique = (values: (string | null)[]) => [...new Set(values.filter((v): v is string => Boolean(v)))].sort((a, b) => a.localeCompare(b));

export interface BrowserWords {
  /** "Artists", "Temples" ... */
  plural: string;
  searchPlaceholder: string;
  /** What to say while nothing is listed; left out, the whole list stays hidden until something is. */
  emptyTitle?: string;
  emptyText?: string;
  register: { href: string; label: string };
}

/**
 * A directory: search and filters (made from what is actually listed), the cards, and pages. The choices are kept in the page's
 * address, so coming Back from a profile finds the list as it was left.
 */
export default function ListingBrowser({ kinds, words, lift = false }: { kinds: readonly ListingKind[]; words: BrowserWords; lift?: boolean }) {
  const { items, state, retry } = useListings(kinds);
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState("all");
  const [tag, setTag] = useState("all");
  const [region, setRegion] = useState("all");
  const [sort, setSort] = useState<Sort>("newest");
  const [view, setView] = useState<"grid" | "list">("grid");
  const [page, setPage] = useState(1);
  const [showFilters, setShowFilters] = useState(false);
  const restored = useRef(false);
  const top = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const saved = new URLSearchParams(window.location.search);
    setQuery(saved.get("q") ?? "");
    setKind(saved.get("kind") ?? "all");
    setTag(saved.get("type") ?? "all");
    setRegion(saved.get("in") ?? "all");
    setSort(saved.get("sort") === "name" ? "name" : "newest");
    setView(saved.get("view") === "list" ? "list" : "grid");
    setPage(Math.max(1, Number(saved.get("page")) || 1));
  }, []);

  useEffect(() => {
    // The first run is before the saved choices are in place.
    if (!restored.current) {
      restored.current = true;
      return;
    }
    const url = new URL(window.location.href);
    const set = (key: string, value: string, plain: string) => (value === plain ? url.searchParams.delete(key) : url.searchParams.set(key, value));
    set("q", query, "");
    set("kind", kind, "all");
    set("type", tag, "all");
    set("in", region, "all");
    set("sort", sort, "newest");
    set("view", view, "grid");
    set("page", String(page), "1");
    window.history.replaceState(window.history.state, "", url);
  }, [query, kind, tag, region, sort, view, page]);

  const ofKind = useMemo(() => items.filter((i) => kind === "all" || i.kind === kind), [items, kind]);
  const tags = useMemo(() => unique(ofKind.map((i) => i.tag)), [ofKind]);
  const regions = useMemo(() => unique(items.map((i) => i.state)), [items]);

  const searchable = items.length > SEARCH_ABOVE;

  const found = useMemo(() => {
    if (!searchable) return items; // with no search on the page, an old link's search must not hide anything
    const q = query.trim().toLowerCase();
    const matches = ofKind.filter(
      (i: Listing) =>
        (tag === "all" || i.tag === tag) &&
        (region === "all" || i.state === region) &&
        (!q || [i.name, i.tag, i.location, i.deity, i.about].some((v) => v?.toLowerCase().includes(q))),
    );
    return sort === "name" ? [...matches].sort((a, b) => a.name.localeCompare(b.name)) : matches;
  }, [searchable, items, ofKind, tag, region, query, sort]);

  const pages = Math.max(1, Math.ceil(found.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const shown = found.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);
  const filters = [kind, tag, region].filter((v) => v !== "all").length;
  const filtering = searchable && (Boolean(query) || filters > 0);

  const change = (set: (v: string) => void) => (value: string) => {
    set(value);
    setPage(1);
  };
  const clear = () => {
    setQuery("");
    setKind("all");
    setTag("all");
    setRegion("all");
    setPage(1);
  };
  const turn = (next: number) => {
    setPage(next);
    top.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <>
      {searchable && (
        <div className={cn("relative z-10 px-6 lg:px-20", lift ? "-mt-7" : "pt-8")}>
          <div className="mx-auto flex max-w-[640px] items-center gap-3">
            <label className="flex h-14 min-w-0 flex-1 items-center gap-3 rounded-full bg-[#1c1a19] px-5 shadow-[0_12px_28px_rgba(62,24,21,0.28)] ring-primary focus-within:ring-2">
              <Search className="h-5 w-5 shrink-0 text-white" aria-hidden />
              <input type="search" value={query} onChange={(e) => change(setQuery)(e.target.value)} placeholder={words.searchPlaceholder} aria-label={words.searchPlaceholder} className="w-full min-w-0 bg-transparent text-[15px] text-white placeholder:text-white/70 focus:outline-none" />
            </label>
            <button
              type="button"
              onClick={() => setShowFilters((v) => !v)}
              aria-expanded={showFilters}
              aria-label="Filters"
              className={cn("relative flex h-14 w-14 shrink-0 items-center justify-center rounded-full text-white shadow-[0_12px_28px_rgba(62,24,21,0.28)] transition", showFilters ? "bg-primary" : "bg-[#3a3736] hover:bg-[#4a4645]")}
            >
              <SlidersHorizontal className="h-5 w-5" aria-hidden />
              {filters > 0 && <span className="absolute -right-0.5 -top-0.5 flex h-5 w-5 items-center justify-center rounded-full border-2 border-white bg-primary text-[10px] font-bold">{filters}</span>}
            </button>
          </div>
          {showFilters && (
            <div className={cn("mx-auto mt-3 grid max-w-[900px] gap-3 rounded-3xl border border-[rgba(212,175,55,0.25)] bg-white p-4 shadow-[0px_14px_30px_rgba(62,24,21,0.1)] sm:grid-cols-2", kinds.length > 1 ? "lg:grid-cols-4" : "lg:grid-cols-3")}>
              {kinds.length > 1 && (
                <Select
                  icon={SlidersHorizontal}
                  label="Kind"
                  value={kind}
                  onChange={(v) => {
                    change(setKind)(v);
                    setTag("all");
                  }}
                  options={[{ value: "all", label: "Everyone" }, ...kinds.map((k) => ({ value: k, label: `${KIND_LABEL[k]}s` }))]}
                />
              )}
              <Select icon={Tag} label="Type" value={tags.includes(tag) ? tag : "all"} onChange={change(setTag)} options={[{ value: "all", label: "All types" }, ...tags.map((t) => ({ value: t, label: t }))]} />
              <Select icon={MapPin} label="State" value={regions.includes(region) ? region : "all"} onChange={change(setRegion)} options={[{ value: "all", label: "All India" }, ...regions.map((r) => ({ value: r, label: r }))]} />
              <Select icon={ArrowUpDown} label="Order" value={sort} onChange={(v) => change(() => setSort(v as Sort))(v)} options={Object.entries(SORTS).map(([value, label]) => ({ value, label }))} />
            </div>
          )}
        </div>
      )}

      {!(state === "ready" && items.length === 0 && !words.emptyTitle) && (
      <section ref={top} className="scroll-mt-28 bg-white px-6 py-12 lg:px-20 lg:py-16">
        <div className="mx-auto max-w-[1280px]">
          {state === "ready" && items.length > 0 && (
            <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <p className="text-base font-semibold text-[#3e1815]">
                  {/* A new element for each count, so the translated page never keeps an old number. */}
                  <span key={found.length}>{`Showing ${found.length} ${words.plural}`}</span>
                </p>
                {filtering && (
                  <button type="button" onClick={clear} className="flex items-center gap-1 rounded-full border border-[rgba(212,175,55,0.4)] px-3 py-1.5 text-[13px] font-semibold text-primary hover:bg-cream">
                    <X className="h-3 w-3" aria-hidden />
                    {"Clear filters"}
                  </button>
                )}
              </div>
              <div className="flex gap-2">
                {(["grid", "list"] as const).map((mode) => {
                  const Icon = mode === "grid" ? Grid3X3 : List;
                  return (
                    <button key={mode} type="button" onClick={() => setView(mode)} aria-pressed={view === mode} aria-label={`Show as a ${mode}`} className={cn("rounded-md border p-2", view === mode ? "border-primary bg-white" : "border-transparent bg-cream-light")}>
                      <Icon className="h-4 w-4 text-maroon" aria-hidden />
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {state === "loading" && (
            <div className="flex justify-center py-20">
              <Loader2 className="h-8 w-8 animate-spin text-primary" aria-label="Loading" />
            </div>
          )}

          {state === "error" && (
            <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-[#d4af37]/50 px-6 py-14 text-center">
              <p className="text-base text-[#595656]">{"We could not load this list. Please check your connection."}</p>
              <button type="button" onClick={retry} className="rounded-lg bg-primary px-6 py-3 text-sm font-bold text-white">{"Try again"}</button>
            </div>
          )}

          {state === "ready" && items.length === 0 && (
            <div className="flex flex-col items-center gap-4 rounded-[28px] border border-[#e0b94f]/40 bg-gradient-to-br from-[#fffdf8] to-[#fdf0d5] px-6 py-16 text-center">
              <h2 className="font-serif text-3xl font-bold text-maroon">{words.emptyTitle}</h2>
              <p className="max-w-[520px] text-base leading-relaxed text-[#595656]">{words.emptyText}</p>
              <Link href={words.register.href} className="mt-2 rounded-lg bg-primary px-7 py-3.5 text-base font-semibold text-white transition hover:bg-primary-dark">{words.register.label}</Link>
            </div>
          )}

          {state === "ready" && items.length > 0 && found.length === 0 && (
            <p className="py-14 text-center text-base text-[#8c8c8c]">{"Nothing matches your search."}</p>
          )}

          {state === "ready" && shown.length > 0 && (
            <div className={cn("grid gap-6", view === "grid" ? "sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4" : "grid-cols-1")}>
              {shown.map((item) => (
                <ListingCard key={item.id} item={item} wide={view === "list"} />
              ))}
            </div>
          )}

          {state === "ready" && pages > 1 && (
            <nav aria-label="Pages" className="mt-12 flex flex-wrap items-center justify-center gap-2">
              <button type="button" aria-label="Previous page" disabled={current === 1} onClick={() => turn(current - 1)} className="rounded-lg border border-[rgba(212,175,55,0.35)] bg-white p-2.5 disabled:opacity-40">
                <ChevronLeft className="h-4 w-4 text-maroon" />
              </button>
              {Array.from({ length: pages }, (_, i) => i + 1)
                .filter((n) => n === 1 || n === pages || Math.abs(n - current) <= 1)
                .map((n, i, all) => (
                  <span key={n} className="flex items-center gap-2">
                    {i > 0 && n - all[i - 1] > 1 && <span className="text-sm text-[#6b4a4a]">…</span>}
                    <button type="button" onClick={() => turn(n)} aria-current={n === current ? "page" : undefined} className={cn("rounded-lg px-4 py-2.5 text-sm font-semibold", n === current ? "bg-primary text-white" : "border border-[rgba(212,175,55,0.35)] bg-white text-[#444]")}>
                      {n}
                    </button>
                  </span>
                ))}
              <button type="button" aria-label="Next page" disabled={current === pages} onClick={() => turn(current + 1)} className="rounded-lg border border-[rgba(212,175,55,0.35)] bg-white p-2.5 disabled:opacity-40">
                <ChevronRight className="h-4 w-4 text-maroon" />
              </button>
            </nav>
          )}
        </div>
      </section>
      )}
    </>
  );
}
