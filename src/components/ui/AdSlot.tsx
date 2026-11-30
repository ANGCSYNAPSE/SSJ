"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { API_URL } from "@/lib/api";
import AdCreative, { SHAPE_HEIGHT, type AdCreativeData, type AdShape, type AdSize } from "@/components/ui/AdCreative";
import { cn } from "@/lib/utils";

interface Ad extends AdCreativeData {
  id: string;
  placement: AdSize;
  page: string | null;
  /** The 1st, 2nd... spot of its size on the page (top to bottom); empty = any spot. */
  slotPosition?: number | null;
  advertiser?: string | null;
  priority?: "low" | "medium" | "high";
}

/** How the slots rotate; set by the admin (Advertisement page). */
interface Rotation {
  seconds: number;
  /** tiles: the row slides along by one card; fade: the row fades over to the next. */
  transition: "tiles" | "fade";
  pauseOnHover: boolean;
  /** A page with only a few ads of its own is topped up with ads booked on other pages, so its rows can move. */
  fill?: boolean;
}
const DEFAULT_ROTATION: Rotation = { seconds: 6, transition: "tiles", pauseOnHover: true, fill: true };

/**
 * Where each placement area chosen in the admin panel is shown. An ad whose
 * area is missing, "All Pages" or "Site-wide Popup" is eligible everywhere.
 */
const pageRoutes: Record<string, string[]> = {
  Homepage: ["/"],
  "Home Page Hero": ["/"],
  "Home Page Sidebar": ["/"],
  "Knowledge Hub": ["/baba-shyam", "/blog"],
  "Blog Listing": ["/blog"],
  "Events Page": ["/events"],
  "Temple Directory": ["/temple-directory"],
  "Donation Page": ["/donation"],
  "Initiatives Page": ["/initiatives"],
  "About Page": ["/about"],
  "Dharamshala Page": ["/dharamshala"],
  "Artists Page": ["/artists"],
  "Organisations Page": ["/organisations"],
  "Baba Shyam Page": ["/baba-shyam"],
  "Seva Page": ["/seva"],
  "Contact Page": ["/contact"],
  "Aarti & Darshan Page": ["/aarti"],
  "Team Pages": ["/team"],
  "Registration Pages": ["/artist-registration", "/dancer-registration", "/musician-registration", "/temple-registration", "/dharamshala-registration", "/mandal-registration"],
};

const priorityRank = { high: 0, medium: 1, low: 2 } as const;

/** The footer's own spot, which is on every page. Its ads go there and nowhere else. */
const FOOTER_AREA = "Footer (all pages)";

function matchesPage(ad: Ad, pathname: string, footer: boolean): boolean {
  if (ad.page === FOOTER_AREA) return footer;
  if (footer) return false;
  if (!ad.page || ad.page === "All Pages" || ad.page === "Site-wide Popup") return true;
  const routes = pageRoutes[ad.page];
  // An area the site does not know about is treated as site-wide rather than hidden.
  if (!routes) return true;
  return routes.some((route) => (route === "/" ? pathname === "/" : pathname === route || pathname.startsWith(`${route}/`)));
}

function resolveImage(url?: string | null): string | null {
  if (!url) return null;
  return url.startsWith("http") ? url : `${API_URL}${url}`;
}

/** The most ads one spot is given when a page is topped up with ads from other pages. */
const PER_SPOT = 3;

/** The same artwork booked on several pages or in several sizes is one ad: a page never shows it twice. */
const creativeOf = (ad: Ad) => ad.imageUrl || [ad.headline, ad.linkUrl].join("|");

const byPriority = (a: Ad, b: Ad) => priorityRank[a.priority ?? "medium"] - priorityRank[b.priority ?? "medium"] || a.id.localeCompare(b.id);

function uniqueAds(list: Ad[], taken = new Set<string>()): Ad[] {
  return [...list].sort(byPriority).filter((ad) => {
    const key = creativeOf(ad);
    if (taken.has(key)) return false;
    taken.add(key);
    return true;
  });
}

const hashOf = (text: string) => Array.from(text).reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

/**
 * Shares a page's ads between its spots (from the top of the page), so that no ad appears twice on one page and every spot
 * that shows has at least two to move between.
 *
 * The ads booked for the page come first. If there are not enough to give each spot a few, the row is topped up with ads
 * booked on other pages (the admin can switch this off). A page with nothing booked shows nothing. When there are still too
 * few ads for every spot, some spots, spread down the page, stay empty.
 */
export function sharePageAds(all: Ad[], pathname: string, spots: number, fill: boolean): Ad[][] {
  const groups: Ad[][] = Array.from({ length: spots }, () => []);
  const taken = new Set<string>();
  const booked = uniqueAds(all.filter((a) => matchesPage(a, pathname, false)), taken);
  if (spots === 0 || booked.length === 0) return groups;

  const others = fill ? uniqueAds(all.filter((a) => a.page !== FOOTER_AREA), taken) : [];
  // Different pages start the borrowed ads at different places.
  const start = others.length ? hashOf(pathname) % others.length : 0;
  const borrowed = [...others.slice(start), ...others.slice(0, start)].slice(0, Math.max(0, spots * PER_SPOT - booked.length));
  const pool = [...booked, ...borrowed];

  const used = Math.min(spots, Math.max(1, Math.floor(pool.length / 2)));
  const where = Array.from({ length: used }, (_, i) => (used === 1 ? 0 : Math.round((i * (spots - 1)) / (used - 1))));
  pool.forEach((ad, i) => groups[where[i % used]].push(ad));
  return groups;
}

/** The spots now on the page, so each knows which one it is, counting from the top. */
const pageSpots = new Set<Element>();
const watchers = new Set<() => void>();
let telling = 0;
function tellSpots() {
  window.clearTimeout(telling);
  telling = window.setTimeout(() => watchers.forEach((w) => w()), 0);
}

function useSpot(counted: boolean) {
  const [element, ref] = useState<HTMLElement | null>(null);
  const [place, setPlace] = useState({ index: -1, total: 0 });
  useEffect(() => {
    if (!element || !counted) return;
    pageSpots.add(element);
    const read = () => {
      const order = [...pageSpots].sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
      const next = { index: order.indexOf(element), total: order.length };
      setPlace((now) => (now.index === next.index && now.total === next.total ? now : next));
    };
    watchers.add(read);
    tellSpots();
    return () => {
      pageSpots.delete(element);
      watchers.delete(read);
      tellSpots();
    };
  }, [element, counted]);
  return { ref, ...place };
}

// One request each, shared by every slot on the page (and across navigations).
let adsRequest: Promise<Ad[]> | null = null;
function loadAds(): Promise<Ad[]> {
  if (!adsRequest) {
    adsRequest = fetch(`${API_URL}/api/v1/ads`)
      .then((res) => (res.ok ? res.json() : null))
      .then((payload) => (Array.isArray(payload?.data) ? (payload.data as Ad[]) : []))
      .catch(() => {
        adsRequest = null;
        return [];
      });
  }
  return adsRequest;
}

let rotationRequest: Promise<Rotation> | null = null;
function loadRotation(): Promise<Rotation> {
  if (!rotationRequest) {
    rotationRequest = fetch(`${API_URL}/api/v1/ads/rotation`)
      .then((res) => (res.ok ? res.json() : null))
      .then((payload) => {
        const data = payload?.data ?? {};
        // An older saved value ("slide") means nothing now: slide the cards.
        return { ...DEFAULT_ROTATION, ...data, transition: data.transition === "fade" ? "fade" : "tiles" } as Rotation;
      })
      .catch(() => {
        rotationRequest = null;
        return DEFAULT_ROTATION;
      });
  }
  return rotationRequest;
}

/** Counts a click for the admin's numbers. Fire and forget: it must never hold up the visitor's navigation. */
function reportClick(id: string) {
  const url = `${API_URL}/api/v1/ads/${id}/click`;
  try {
    if (navigator.sendBeacon?.(url)) return;
    void fetch(url, { method: "POST", keepalive: true });
  } catch {
    /* counting is optional */
  }
}

/** How wide one card is on a phone, a tablet and a computer. The gap between cards is 16px. */
const CARD_WIDTH: Record<AdShape, string> = {
  billboard: "w-[86%] sm:w-[calc((100%-16px)/2)] lg:w-[calc((100%-32px)/3)]",
  spotlight: "w-[92%] lg:w-[calc((100%-16px)/2)]",
  poster: "w-[74%] sm:w-[calc((100%-16px)/2)] lg:w-[calc((100%-32px)/3)]",
  strip: "w-[86%] sm:w-[calc((100%-16px)/2)] lg:w-[calc((100%-32px)/3)]",
};
/** With only two ads, two cards share the width: three places would show one of them twice. */
const PAIR_WIDTH: Record<AdShape, string> = {
  billboard: "w-[86%] sm:w-[calc((100%-16px)/2)]",
  spotlight: "w-[92%] lg:w-[calc((100%-16px)/2)]",
  poster: "w-[74%] sm:w-[calc((100%-16px)/2)]",
  strip: "w-[86%] sm:w-[calc((100%-16px)/2)]",
};

const SHAPES: Record<AdSize, AdShape> = { leaderboard: "billboard", banner: "spotlight", rectangle: "poster" };
const MAX_WIDTH: Record<AdShape, number> = { billboard: 1280, spotlight: 1280, poster: 1120, strip: 1280 };
const PAIR_MAX_WIDTH: Record<AdShape, number> = { billboard: 880, spotlight: 1280, poster: 760, strip: 880 };

function AdLink({ ad, shape, hidden }: { ad: Ad; shape: AdShape; hidden?: boolean }) {
  const creative = <AdCreative ad={ad} shape={shape} src={resolveImage(ad.imageUrl)} />;
  const card = "group block h-full w-full overflow-hidden rounded-2xl shadow-[0_10px_24px_rgba(40,15,10,0.18)] ring-1 ring-black/5 transition-shadow hover:shadow-[0_16px_32px_rgba(40,15,10,0.28)]";
  return ad.linkUrl ? (
    <a href={ad.linkUrl} target="_blank" rel="noopener noreferrer sponsored" tabIndex={hidden ? -1 : 0} aria-label={ad.headline ?? ad.title ?? "Advertisement"} onClick={() => reportClick(ad.id)} className={card}>
      {creative}
    </a>
  ) : (
    <div className={card}>{creative}</div>
  );
}

/**
 * The looping row: two or three cards in view (one and a bit on a phone) that move along by one every few seconds and go round
 * for ever. It can be swiped, scrolled or stepped with the arrows; it waits while someone is reading or touching it, while it is
 * off the screen, and for visitors who ask for reduced motion. The row holds the set three times over and quietly steps back to
 * the middle copy, which is what makes it endless.
 */
function Carousel({ ads, shape, rotation }: { ads: Ad[]; shape: AdShape; rotation: Rotation }) {
  const count = ads.length;
  const track = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [faded, setFaded] = useState(false);
  const hold = useRef({ hover: false, focus: false, touchedAt: 0, seen: false });

  /** The distance from one card to the next. */
  const step = () => {
    const el = track.current;
    return el && el.children.length > 1 ? (el.children[1] as HTMLElement).offsetLeft - (el.children[0] as HTMLElement).offsetLeft : 0;
  };

  // Start on the middle copy, and stay on it when the window changes size.
  useEffect(() => {
    const el = track.current;
    if (!el) return;
    let index = count;
    const place = () => {
      el.scrollLeft = step() * index;
    };
    place();
    let settle = 0;
    const onScroll = () => {
      const size = step();
      if (!size) return;
      setActive(((Math.round(el.scrollLeft / size) % count) + count) % count);
      window.clearTimeout(settle);
      settle = window.setTimeout(() => {
        let at = Math.round(el.scrollLeft / size);
        if (at < count || at >= count * 2) {
          at = (((at % count) + count) % count) + count;
          el.scrollLeft = size * at;
        }
        index = at;
      }, 140);
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    const resize = new ResizeObserver(place);
    resize.observe(el);
    const seen = new IntersectionObserver(([entry]) => (hold.current.seen = entry.isIntersecting), { threshold: 0.35 });
    seen.observe(el);
    return () => {
      window.clearTimeout(settle);
      el.removeEventListener("scroll", onScroll);
      resize.disconnect();
      seen.disconnect();
    };
  }, [count]);

  const move = useCallback((cards: number) => {
    const el = track.current;
    if (el) el.scrollBy({ left: cards * step(), behavior: "smooth" });
  }, []);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let swap = 0;
    const timer = window.setInterval(() => {
      const h = hold.current;
      if (document.hidden || !h.seen || h.focus || (h.hover && rotation.pauseOnHover) || Date.now() - h.touchedAt < 8000) return;
      if (rotation.transition === "fade") {
        setFaded(true);
        swap = window.setTimeout(() => {
          track.current?.scrollBy({ left: step(), behavior: "auto" });
          setFaded(false);
        }, 350);
      } else {
        move(1);
      }
    }, rotation.seconds * 1000);
    return () => {
      window.clearInterval(timer);
      window.clearTimeout(swap);
    };
  }, [move, rotation.seconds, rotation.transition, rotation.pauseOnHover]);

  const touched = () => (hold.current.touchedAt = Date.now());
  // On a phone the row is swiped; arrows there would only sit on top of the words.
  const arrow = "absolute top-1/2 z-10 hidden h-9 w-9 sm:flex -translate-y-1/2 items-center justify-center rounded-full border border-[#e0b94f]/60 bg-white/95 text-[#6b1f1f] shadow-lg transition hover:scale-110 hover:bg-white";

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label="Advertisements"
      onMouseEnter={() => (hold.current.hover = true)}
      onMouseLeave={() => (hold.current.hover = false)}
      onFocus={() => (hold.current.focus = true)}
      onBlur={() => (hold.current.focus = false)}
    >
      <div className="relative">
        <div
          ref={track}
          onPointerDown={touched}
          onTouchMove={touched}
          onWheel={touched}
          className={cn("relative flex snap-x snap-mandatory gap-4 overflow-x-auto pb-5 pt-1 transition-opacity duration-300 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden", faded && "opacity-0")}
        >
          {[0, 1, 2].map((copy) =>
            ads.map((ad) => (
              <div key={`${copy}-${ad.id}`} aria-hidden={copy !== 1} className={cn("shrink-0 snap-start", (count === 2 ? PAIR_WIDTH : CARD_WIDTH)[shape], SHAPE_HEIGHT[shape])}>
                <AdLink ad={ad} shape={shape} hidden={copy !== 1} />
              </div>
            )),
          )}
        </div>
        <button type="button" aria-label="Previous advertisement" onClick={() => { touched(); move(-1); }} className={cn(arrow, "left-1 lg:-left-3")}>
          <ChevronLeft className="h-5 w-5" aria-hidden />
        </button>
        <button type="button" aria-label="Next advertisement" onClick={() => { touched(); move(1); }} className={cn(arrow, "right-1 lg:-right-3")}>
          <ChevronRight className="h-5 w-5" aria-hidden />
        </button>
      </div>
      <div className="flex justify-center gap-1.5">
        {ads.map((ad, i) => (
          <button
            key={ad.id}
            type="button"
            aria-label={`Show advertisement ${i + 1}`}
            aria-current={i === active}
            onClick={() => { touched(); move(i - active); }}
            className={cn("h-1.5 rounded-full transition-all duration-300", i === active ? "w-6 bg-[#e47105]" : "w-1.5 bg-[#cdbfa8] hover:bg-[#b8a585]")}
          />
        ))}
      </div>
    </div>
  );
}

/**
 * Advertisement placement: one spot on a page, drawn in the shape that goes with its size, as a looping row of the ads this
 * spot has been given (see sharePageAds). The footer's spot shows only the ads booked for the footer.
 */
export default function AdSlot({ size, area }: { size: AdSize; area?: "footer"; cta?: string }) {
  const pathname = usePathname() ?? "/";
  const [ads, setAds] = useState<Ad[]>([]);
  const [rotation, setRotation] = useState<Rotation>(DEFAULT_ROTATION);
  const footer = area === "footer";
  const { ref, index, total } = useSpot(!footer);

  useEffect(() => {
    let cancelled = false;
    void Promise.all([loadAds(), loadRotation()]).then(([list, rules]) => {
      if (cancelled) return;
      setAds(list);
      setRotation(rules);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const running = footer ? uniqueAds(ads.filter((a) => matchesPage(a, pathname, true))) : index < 0 ? [] : (sharePageAds(ads, pathname, total, rotation.fill !== false)[index] ?? []);
  // An empty spot still marks its place on the page, and takes no room.
  if (running.length === 0) return <div ref={ref} aria-hidden />;

  const single = running.length === 1;
  const shape: AdShape = footer ? "strip" : SHAPES[size];
  // Shyam Jagat's own appeals (made by the team) are not paid advertising, so they are not labelled as such. Anyone else's
  // ad keeps the "ADVERTISEMENT" label that readers and advertising rules expect.
  const own = running.every((a) => a.advertiser?.trim().toLowerCase().startsWith("shyam jagat"));
  const width = single ? 640 : (running.length === 2 ? PAIR_MAX_WIDTH : MAX_WIDTH)[shape];

  return (
    <aside ref={ref} className="w-full border-y border-[#e8dfce] bg-[#f8f4ec] px-4 py-7 sm:px-8">
      <p className="mb-3 flex items-center justify-center gap-3 text-[10px] font-semibold tracking-[2px] text-[#9c8f7a]">
        <span aria-hidden className="h-px w-8 bg-[#d8ccb4]" />
        {own ? "SEVA APPEAL" : "ADVERTISEMENT"}
        <span aria-hidden className="h-px w-8 bg-[#d8ccb4]" />
      </p>
      <div className="mx-auto" style={{ maxWidth: width }}>
        {single ? (
          <div className="aspect-[2/1]">
            <AdLink ad={running[0]} shape={shape === "poster" ? "spotlight" : shape} />
          </div>
        ) : (
          // A different set of ads (another page) starts the row afresh.
          <Carousel key={`${pathname}|${running.map((a) => a.id).join(",")}`} ads={running} shape={shape} rotation={rotation} />
        )}
      </div>
    </aside>
  );
}
