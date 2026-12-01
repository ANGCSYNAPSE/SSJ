"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { X } from "lucide-react";
import AdCreative, { themeColours, type AdShape } from "@/components/ui/AdCreative";
import { DEFAULT_ROTATION, adsFor, loadAds, loadRotation, reportClick, resolveImage, type Ad, type Rotation } from "@/components/ui/AdSlot";
import { asWritten, useCopy } from "@/lib/hindi";
import { cn } from "@/lib/utils";

/**
 * The ads beside and below the page, as large reading sites show them:
 *  - on a computer, a column of ads (two, one above the other, where the window is tall enough) in the empty space at
 *    either side of what is on the screen (from about 92 up to 300 wide, whatever fits). Each side is looked at on its own as the page scrolls, and a column steps aside wherever the page
 *    itself needs the room. A phone and a tablet get none;
 *  - on a phone, one small card at the foot of the screen.
 * Both move on to the next ad every few seconds. The cross takes away only the ad it sits on, only from that place (the
 * left side, the right side or the foot), and only on the page being read: the other ads carry on.
 */

const EN = { ad: "Advertisement", close: "Close advertisement" };
const HI: typeof EN = { ad: "विज्ञापन", close: "विज्ञापन बंद करें" };

/** What counts as the page's own content: words, pictures, controls, boxed panels, and the rows of ads. */
const CONTENT = 'main :is(h1, h2, h3, h4, p, li, a, span, label, img, button, input, select, textarea, canvas, table, article, video, iframe, [class*="rounded"]), [data-ad-row]';

/**
 * The empty width, in pixels, at the left and at the right of everything that lies between `top` and `bottom` of the
 * window. Backgrounds that run edge to edge do not count.
 */
function emptySides(top: number, bottom: number) {
  const width = document.documentElement.clientWidth;
  let left = width / 2;
  let right = width / 2;
  for (const element of document.querySelectorAll(CONTENT)) {
    const box = element.getBoundingClientRect();
    if (box.bottom < top || box.top > bottom || !box.width || !box.height || box.width > width - 40) continue;
    if (box.right <= 0 || box.left >= width) continue; // wholly off the screen
    if (!element.hasAttribute("data-ad-row") && element.closest('aside, [aria-hidden="true"]')) continue;
    left = Math.min(left, Math.max(0, box.left));
    right = Math.min(right, Math.max(0, width - box.right));
  }
  return { left, right };
}

/** The width of the column that fits in an empty side, or 0 for none. */
const columnFor = (space: number) => (space >= 332 ? 300 : space >= 180 ? 160 : space >= 104 ? Math.min(130, Math.floor(space) - 12) : 0);

/** Where the columns begin, below the header, and how tall they may be. */
const TOP = 140;
const heightFor = (windowHeight: number) => Math.min(600, windowHeight - 190);

/**
 * A column holds two cards when each can be at least SHORTEST tall; they share the height. A card on its own is no taller
 * than TALLEST, so that no ad is stretched over more room than it has things to show.
 */
const GAP = 10;
const SHORTEST = 250;
const TALLEST = 340;
const cardsFor = (height: number) => (height >= SHORTEST * 2 + GAP ? 2 : 1);
const cardHeight = (height: number, cards: number) => (cards === 1 ? Math.min(TALLEST, height) : Math.floor((height - GAP * (cards - 1)) / cards));

/** Pages that open straight on their content, with no full-width picture to leave clear first. */
const NO_PICTURE = /^\/(card|certificate|notifications|privacy-policy|terms|refund-policy)/;

/** Forms are left clear of the card at the foot of a phone: it would sit over the buttons. */
const NO_FOOT = /registration|complete-registration/;

/**
 * One ad at a time, the next one fading in every few seconds. Waits while the pointer is on it, so that the cross always
 * closes the ad that was on show when it was reached for.
 */
function Rotator({ ads, shape, start, rotation, closeLabel, closeAt, onClose }: { ads: Ad[]; shape: AdShape; start: number; rotation: Rotation; closeLabel: string; closeAt: string; onClose: (ad: Ad) => void }) {
  const [at, setAt] = useState(start);
  const [hover, setHover] = useState(false);
  useEffect(() => {
    if (ads.length < 2 || (hover && rotation.pauseOnHover) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => !document.hidden && setAt((n) => n + 1), rotation.seconds * 1000);
    return () => window.clearInterval(timer);
  }, [ads.length, hover, rotation.pauseOnHover, rotation.seconds]);

  const ad = ads[at % ads.length];
  const creative = <AdCreative ad={ad} shape={shape} src={resolveImage(ad.imageUrl)} />;
  const card = "gs-ad-in group block h-full w-full overflow-hidden rounded-xl";
  return (
    <div className="relative h-full w-full" onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}>
      {/* the ad's own colour behind it, so the next one never fades in over the bare page */}
      <div className="h-full w-full overflow-hidden rounded-xl shadow-[0_10px_24px_rgba(40,15,10,0.22)] ring-1 ring-black/5" style={{ background: themeColours(ad)[1] }}>
        {ad.linkUrl ? (
          <a key={ad.id} href={ad.linkUrl} target="_blank" rel="noopener noreferrer sponsored" aria-label={ad.headline ?? ad.title ?? "Advertisement"} onClick={() => reportClick(ad.id)} className={card}>
            {creative}
          </a>
        ) : (
          <div key={ad.id} className={card}>{creative}</div>
        )}
      </div>
      <Close label={closeLabel} className={cn("absolute", closeAt)} onClose={() => onClose(ad)} />
    </div>
  );
}

function Close({ onClose, label, className }: { onClose: () => void; label: string; className?: string }) {
  return (
    <button type="button" onClick={onClose} aria-label={label} className={cn("flex h-6 w-6 items-center justify-center rounded-full border border-[#e0b94f]/60 bg-white text-[#6b1f1f] shadow hover:scale-110", className)}>
      <X className="h-3.5 w-3.5" aria-hidden />
    </button>
  );
}

/** A side column: it fades away where the page needs its room, and comes back at the width that then fits. */
function Column({ side, width, height, children }: { side: "left" | "right"; width: number; height: number; children: (width: number) => React.ReactNode }) {
  // The last width it had, so that it can fade out at that size.
  const [last, setLast] = useState(width);
  useEffect(() => {
    if (width) setLast(width);
  }, [width]);
  const shown = width || last;
  if (!shown) return null;
  return (
    <aside
      aria-hidden={!width}
      className={cn("fixed z-30 transition-opacity duration-300", width ? "opacity-100" : "pointer-events-none invisible opacity-0")}
      style={{ top: TOP, [side]: 6, width: shown, minHeight: height }}
    >
      {children(shown)}
    </aside>
  );
}

export default function AdCompanions() {
  const pathname = usePathname() ?? "/";
  const { t, hindi } = useCopy(EN, HI);
  const [ads, setAds] = useState<Ad[]>([]);
  const [rotation, setRotation] = useState<Rotation>(DEFAULT_ROTATION);
  const [view, setView] = useState({ width: 0, height: 0, scrolled: 0, left: 0, footer: Infinity, columns: { left: 0, right: 0 } });
  // What has been closed on the page being read: "left:<ad>", "right:<ad>", and "foot" for the card on a phone.
  const [closed, setClosed] = useState<{ path: string; what: string[] }>({ path: "", what: [] });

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

  useEffect(() => {
    let wait = 0;
    const measure = () => {
      wait = 0;
      const footer = document.querySelector("footer");
      const width = document.documentElement.clientWidth;
      const height = window.innerHeight;
      const space = width >= 1024 ? emptySides(TOP - 24, TOP + heightFor(height) + 12) : { left: 0, right: 0 };
      setView({
        width,
        height,
        scrolled: window.scrollY,
        left: document.documentElement.scrollHeight - window.scrollY - height,
        footer: footer ? footer.getBoundingClientRect().top : Infinity,
        columns: { left: columnFor(space.left), right: columnFor(space.right) },
      });
    };
    // Looked at a few times a second at most while the page scrolls or changes.
    const later = () => (wait ||= window.setTimeout(measure, 160));
    later();
    // Lists and pictures arrive after the page opens; rows slide; sections appear as they are reached.
    const grown = new ResizeObserver(later);
    grown.observe(document.body);
    const now = window.setInterval(() => !document.hidden && later(), 1200);
    window.addEventListener("scroll", later, { passive: true });
    window.addEventListener("resize", later);
    return () => {
      window.clearTimeout(wait);
      window.clearInterval(now);
      grown.disconnect();
      window.removeEventListener("scroll", later);
      window.removeEventListener("resize", later);
    };
  }, [pathname]);

  const list = adsFor(ads, pathname, rotation.fill !== false);
  if (list.length === 0 || view.width === 0) return null;

  const railHeight = heightFor(view.height);
  // A page that opens with a full-width picture keeps it clear: the columns come once it has been scrolled past.
  const pastTop = NO_PICTURE.test(pathname) || view.scrolled > 480;
  const room = railHeight >= 360 && pastTop && view.footer > TOP + railHeight + 16;

  const gone = closed.path === pathname ? closed.what : [];
  const close = (what: string) => setClosed({ path: pathname, what: [...gone, what] });

  // The card at the foot of a phone comes after a little scrolling, and gets out of the way at the bottom of the page.
  const foot = !gone.includes("foot") && view.width < 640 && view.scrolled > 420 && view.left > 360 && !NO_FOOT.test(pathname);

  return (
    <>
      {room &&
        (["left", "right"] as const).map((side, i) => {
          const count = Math.min(cardsFor(railHeight), list.length);
          // Each card of a column has ads of its own to go through, so no ad is on show twice and closing one leaves the
          // other card as it is. Each side has its own ads left to show.
          const cards = Array.from({ length: count }, (_, card) => {
            const all = list.filter((_, k) => k % count === card);
            return { card, all, left: all.filter((ad) => !gone.includes(`${side}:${ad.id}`)) };
          }).filter((c) => c.left.length > 0);
          if (cards.length === 0) return null;
          return (
            <Column key={`${pathname}-${side}`} side={side} width={view.columns[side]} height={railHeight}>
              {(width) => (
                <>
                  <p key={String(hindi)} {...asWritten(hindi, "mb-1 text-center text-[9px] font-semibold tracking-wider text-[#9c8f7a]")}>{t.ad}</p>
                  <div className="flex flex-col" style={{ gap: GAP }}>
                    {cards.map(({ card, all, left }) => (
                      <div key={`${count}-${card}`} style={{ height: cardHeight(railHeight, count) }}>
                        <Rotator
                          ads={left}
                          shape={width < 150 ? "slimTower" : "tower"}
                          // the two sides start half a round apart
                          start={i === 0 ? 0 : Math.floor(all.length / 2)}
                          rotation={rotation}
                          closeLabel={t.close}
                          closeAt="-right-2 -top-2"
                          onClose={(ad) => close(`${side}:${ad.id}`)}
                        />
                      </div>
                    ))}
                  </div>
                </>
              )}
            </Column>
          );
        })}

      {foot && (
        <aside aria-label={t.ad} className="gs-rise fixed inset-x-0 bottom-0 z-40 border-t border-[#e0b94f]/50 bg-[#f8f4ec]/95 px-3 pb-2 pt-1.5 shadow-[0_-8px_24px_rgba(40,15,10,0.18)] backdrop-blur">
          <div className="relative mx-auto max-w-[360px]">
            <p key={String(hindi)} {...asWritten(hindi, "mb-1 text-[9px] font-semibold tracking-widest text-[#9c8f7a]")}>{t.ad}</p>
            <div className="h-16">
              {/* a phone has room for this one card only, so its cross puts the card away until the next page */}
              <Rotator ads={list} shape="mini" start={0} rotation={rotation} closeLabel={t.close} closeAt="-top-6 right-0" onClose={() => close("foot")} />
            </div>
          </div>
        </aside>
      )}
    </>
  );
}
