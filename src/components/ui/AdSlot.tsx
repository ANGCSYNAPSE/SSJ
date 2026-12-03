"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { API_URL } from "@/lib/api";
import AdCreative, { type AdCreativeData, type AdShape, type AdSize } from "@/components/ui/AdCreative";
import { cn } from "@/lib/utils";

export interface Ad extends AdCreativeData {
  id: string;
  placement: AdSize;
  page: string | null;
  /** The 1st, 2nd... spot of its size on the page (top to bottom); empty = any spot. */
  slotPosition?: number | null;
  advertiser?: string | null;
  priority?: "low" | "medium" | "high";
}

/** How the slots rotate; set by the admin (Advertisement page). */
export interface Rotation {
  seconds: number;
  /** tiles: the row slides along by one card; fade: the row fades over to the next. */
  transition: "tiles" | "fade";
  pauseOnHover: boolean;
  /** A page with only a few ads of its own is topped up with ads booked on other pages, so its rows can move. */
  fill?: boolean;
}
export const DEFAULT_ROTATION: Rotation = { seconds: 2.5, transition: "tiles", pauseOnHover: true, fill: true };

/** Ads move on every two to three seconds: a longer time saved earlier is brought within that. */
const quick = (seconds: number) => Math.min(3, Math.max(2, Number(seconds) || DEFAULT_ROTATION.seconds));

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

export function resolveImage(url?: string | null): string | null {
  if (!url) return null;
  return url.startsWith("http") ? url : `${API_URL}${url}`;
}

/** How many ads are side by side in one row, on a screen wide enough for them. */
const IN_VIEW = 3;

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

/** Every different ad for a page (not the footer's own): the page's own first, then, if `fill`, other pages' ads. */
export function adsFor(all: Ad[], pathname: string, fill: boolean): Ad[] {
  const taken = new Set<string>();
  const booked = uniqueAds(all.filter((a) => matchesPage(a, pathname, false)), taken);
  if (!fill) return booked;
  const others = uniqueAds(all.filter((a) => a.page !== FOOTER_AREA), taken);
  // Different pages start the borrowed ads at different places.
  const start = others.length ? hashOf(pathname) % others.length : 0;
  return [...booked, ...others.slice(start), ...others.slice(0, start)];
}

/**
 * Gives a page's ads to its spots (from the top of the page). Every spot gets all of them, so its row is full and has more
 * waiting to scroll in; each spot starts three further along than the one above, so neighbouring rows show different ads.
 * No ad is ever shown twice within one row.
 *
 * The ads booked for the page come first. The row is topped up with ads booked on other pages (the admin can switch this
 * off, and then a page with nothing booked shows nothing).
 */
export function sharePageAds(all: Ad[], pathname: string, spots: number, fill: boolean): Ad[][] {
  const pool = adsFor(all, pathname, fill);
  return Array.from({ length: spots }, (_, i) => {
    if (pool.length === 0) return [];
    const from = (i * IN_VIEW) % pool.length;
    return [...pool.slice(from), ...pool.slice(0, from)];
  });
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
export function loadAds(): Promise<Ad[]> {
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
export function loadRotation(): Promise<Rotation> {
  if (!rotationRequest) {
    rotationRequest = fetch(`${API_URL}/api/v1/ads/rotation`)
      .then((res) => (res.ok ? res.json() : null))
      .then((payload) => {
        const data = payload?.data ?? {};
        // An older saved value ("slide") means nothing now: slide the cards.
        return { ...DEFAULT_ROTATION, ...data, seconds: quick(data.seconds), transition: data.transition === "fade" ? "fade" : "tiles" } as Rotation;
      })
      .catch(() => {
        rotationRequest = null;
        return DEFAULT_ROTATION;
      });
  }
  return rotationRequest;
}

/** Counts a click for the admin's numbers. Fire and forget: it must never hold up the visitor's navigation. */
export function reportClick(id: string) {
  const url = `${API_URL}/api/v1/ads/${id}/click`;
  try {
    if (navigator.sendBeacon?.(url)) return;
    void fetch(url, { method: "POST", keepalive: true });
  } catch {
    /* counting is optional */
  }
}

/** The kinds of row a spot on a page can be. Each page mixes them, so its ads are not one repeated strip. */
export type AdFormat = "cards" | "boxes" | "slim" | "tall" | "footer";

/** A phone shows one wide card at a time (never a tall one); a tablet and a computer show three side by side. */
type Screen = "phone" | "tablet" | "desktop";

interface Look {
  shape: AdShape;
  height: string;
}

const LOOKS: Record<Screen, Record<AdFormat, Look>> = {
  desktop: {
    cards: { shape: "card", height: "h-[190px] xl:h-[210px]" },
    // "h-auto": the card is as tall as its picture (the whole width of it) and its words need, so nothing is left blank
    boxes: { shape: "box", height: "h-auto" },
    slim: { shape: "leader", height: "h-[100px]" },
    tall: { shape: "poster", height: "h-auto" },
    footer: { shape: "leader", height: "h-[112px]" },
  },
  tablet: {
    cards: { shape: "box", height: "h-auto" },
    boxes: { shape: "box", height: "h-auto" },
    slim: { shape: "box", height: "h-auto" },
    tall: { shape: "box", height: "h-auto" },
    footer: { shape: "box", height: "h-auto" },
  },
  // small on a phone: an ad should not take a whole screen
  phone: {
    cards: { shape: "card", height: "h-[118px]" },
    boxes: { shape: "card", height: "h-[124px]" },
    slim: { shape: "leader", height: "h-[84px]" },
    tall: { shape: "card", height: "h-[124px]" },
    footer: { shape: "leader", height: "h-[80px]" },
  },
};

/** One card's width: on a phone one card with the next peeking in; otherwise a third of the row (half, with only two). */
const cardWidth = (screen: Screen, count: number) => {
  if (screen === "phone") return count === 1 ? "w-full" : "w-[88%]";
  return count >= IN_VIEW ? "w-[calc((100%-32px)/3)]" : count === 2 ? "w-[calc((100%-16px)/2)]" : "w-full";
};

function useScreen(): Screen {
  const [screen, setScreen] = useState<Screen>("desktop");
  useEffect(() => {
    const phone = window.matchMedia("(max-width: 767px)");
    const tablet = window.matchMedia("(max-width: 1023px)");
    const read = () => setScreen(phone.matches ? "phone" : tablet.matches ? "tablet" : "desktop");
    read();
    phone.addEventListener("change", read);
    tablet.addEventListener("change", read);
    return () => {
      phone.removeEventListener("change", read);
      tablet.removeEventListener("change", read);
    };
  }, []);
  return screen;
}

const ORDER: AdFormat[] = ["cards", "boxes", "slim", "tall"];

/** The kind of a page's `index`th row: a wide one at the top, then the others in turn. Pages start at different kinds. */
function formatFor(pathname: string, index: number): AdFormat {
  const first: AdFormat = hashOf(pathname) % 2 ? "cards" : "slim";
  const rest = ORDER.filter((f) => f !== first);
  return index <= 0 ? first : rest[(index - 1) % rest.length];
}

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
 * The looping row: three cards in view (one and a bit on a phone) that move along by one every few seconds and go round
 * for ever. It can be swiped, scrolled or stepped with the arrows; it waits while someone is reading or touching it, while it is
 * off the screen, and for visitors who ask for reduced motion. The row holds the set three times over and quietly steps back to
 * the middle copy, which is what makes it endless.
 */
function Carousel({ ads, look, width, rotation }: { ads: Ad[]; look: Look; width: string; rotation: Rotation }) {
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
      if (document.hidden || !h.seen || h.focus || (h.hover && rotation.pauseOnHover) || Date.now() - h.touchedAt < 5000) return;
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
      {/* the arrows stand beside the cards, not on their words */}
      <div className="relative sm:px-11">
        <div
          ref={track}
          onPointerDown={touched}
          onTouchMove={touched}
          onWheel={touched}
          className={cn("relative flex snap-x snap-mandatory gap-4 overflow-x-auto pb-5 pt-1 transition-opacity duration-300 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden", faded && "opacity-0")}
        >
          {[0, 1, 2].map((copy) =>
            ads.map((ad) => (
              <div key={`${copy}-${ad.id}`} aria-hidden={copy !== 1} className={cn("shrink-0 snap-start", width, look.height)}>
                <AdLink ad={ad} shape={look.shape} hidden={copy !== 1} />
              </div>
            )),
          )}
        </div>
        <button type="button" aria-label="Previous advertisement" onClick={() => { touched(); move(-1); }} className={cn(arrow, "left-0")}>
          <ChevronLeft className="h-5 w-5" aria-hidden />
        </button>
        <button type="button" aria-label="Next advertisement" onClick={() => { touched(); move(1); }} className={cn(arrow, "right-0")}>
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
 * Advertisement placement: one spot on a page, as a looping row of ads, three in view (see sharePageAds). `format` fixes
 * the kind of row; without it the page's own mix decides. The footer's spot shows only the ads booked for the footer.
 */
export default function AdSlot({ area, format }: { size?: AdSize; area?: "footer"; cta?: string; format?: AdFormat }) {
  const pathname = usePathname() ?? "/";
  const [ads, setAds] = useState<Ad[]>([]);
  const [rotation, setRotation] = useState<Rotation>(DEFAULT_ROTATION);
  const footer = area === "footer";
  const { ref, index, total } = useSpot(!footer);
  const screen = useScreen();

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

  const count = running.length;
  const look = LOOKS[screen][footer ? "footer" : (format ?? formatFor(pathname, index))];
  const width = cardWidth(screen, count);
  // Up to three, they all fit at once and nothing needs to move.
  const still = count === 1 || (screen !== "phone" && count < IN_VIEW);
  // Shyam Jagat's own appeals (made by the team) are not paid advertising, so they are not labelled as such. Anyone else's
  // ad keeps the "ADVERTISEMENT" label that readers and advertising rules expect.
  const own = running.every((a) => a.advertiser?.trim().toLowerCase().startsWith("shyam jagat"));
  return (
    <aside ref={ref} className="w-full border-y border-[#e8dfce] bg-[#f8f4ec] px-4 py-3 sm:px-8 sm:py-5">
      <p className="mb-2 flex sm:mb-3 items-center justify-center gap-3 text-[10px] font-semibold tracking-[2px] text-[#9c8f7a]">
        <span aria-hidden className="h-px w-8 bg-[#d8ccb4]" />
        {own ? "SEVA APPEAL" : "ADVERTISEMENT"}
        <span aria-hidden className="h-px w-8 bg-[#d8ccb4]" />
      </p>
      {/* marked, so that the ads at the sides of the page stay clear of this row */}
      <div data-ad-row className="mx-auto" style={{ maxWidth: count === 1 ? 640 : count === 2 ? 980 : 1368 }}>
        {still ? (
          <div className="flex justify-center gap-4">
            {running.map((ad) => (
              <div key={ad.id} className={cn(width, look.height)}>
                <AdLink ad={ad} shape={look.shape} />
              </div>
            ))}
          </div>
        ) : (
          // A different set of ads (another page, another size of screen) starts the row afresh.
          <Carousel key={`${pathname}|${screen}|${running.map((a) => a.id).join(",")}`} ads={running} look={look} width={width} rotation={rotation} />
        )}
      </div>
    </aside>
  );
}
