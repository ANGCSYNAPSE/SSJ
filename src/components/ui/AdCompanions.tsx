"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { X } from "lucide-react";
import AdCreative, { type AdShape } from "@/components/ui/AdCreative";
import { DEFAULT_ROTATION, adsFor, loadAds, loadRotation, reportClick, resolveImage, type Ad, type Rotation } from "@/components/ui/AdSlot";
import { asWritten, useCopy } from "@/lib/hindi";
import { cn } from "@/lib/utils";

/**
 * The ads beside and below the page, as large reading sites show them:
 *  - on a computer, a column of ads in the empty space at either side of what is on the screen (from about 92 up to 300
 *    wide, whatever fits). Each side is looked at on its own as the page scrolls, and a column steps aside wherever the page
 *    itself needs the room. A phone and a tablet get none;
 *  - on a phone, one small card at the foot of the screen.
 * Both move on to the next ad every few seconds, and both can be closed for the rest of the visit.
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

/** Pages that open straight on their content, with no full-width picture to leave clear first. */
const NO_PICTURE = /^\/(card|certificate|notifications|privacy-policy|terms|refund-policy)/;

/** Forms are left clear of the card at the foot of a phone: it would sit over the buttons. */
const NO_FOOT = /registration|complete-registration/;

const CLOSED = "ssj-ads-closed";
const wasClosed = (which: string) => {
  try {
    return window.sessionStorage.getItem(`${CLOSED}-${which}`) === "1";
  } catch {
    return false;
  }
};
const remember = (which: string) => {
  try {
    window.sessionStorage.setItem(`${CLOSED}-${which}`, "1");
  } catch {
    /* closed for now only */
  }
};

/** One ad at a time, the next one fading in every few seconds. Waits while the pointer is on it. */
function Rotator({ ads, shape, start, rotation }: { ads: Ad[]; shape: AdShape; start: number; rotation: Rotation }) {
  const [at, setAt] = useState(start);
  const [hover, setHover] = useState(false);
  useEffect(() => {
    if (ads.length < 2 || (hover && rotation.pauseOnHover) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => !document.hidden && setAt((n) => n + 1), rotation.seconds * 1000);
    return () => window.clearInterval(timer);
  }, [ads.length, hover, rotation.pauseOnHover, rotation.seconds]);

  const ad = ads[at % ads.length];
  const creative = <AdCreative ad={ad} shape={shape} src={resolveImage(ad.imageUrl)} />;
  const card = "gs-ad-in group block h-full w-full overflow-hidden rounded-xl shadow-[0_10px_24px_rgba(40,15,10,0.22)] ring-1 ring-black/5";
  return (
    <div className="h-full w-full" onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}>
      {ad.linkUrl ? (
        <a key={ad.id} href={ad.linkUrl} target="_blank" rel="noopener noreferrer sponsored" aria-label={ad.headline ?? ad.title ?? "Advertisement"} onClick={() => reportClick(ad.id)} className={card}>
          {creative}
        </a>
      ) : (
        <div key={ad.id} className={card}>{creative}</div>
      )}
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
  const [closed, setClosed] = useState({ side: true, foot: true });

  useEffect(() => {
    let cancelled = false;
    void Promise.all([loadAds(), loadRotation()]).then(([list, rules]) => {
      if (cancelled) return;
      setAds(list);
      setRotation(rules);
    });
    setClosed({ side: wasClosed("side"), foot: wasClosed("foot") });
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
  const room = !closed.side && railHeight >= 360 && pastTop && view.footer > TOP + railHeight + 16;

  // The card at the foot of a phone comes after a little scrolling, and gets out of the way at the bottom of the page.
  const foot = !closed.foot && view.width < 640 && view.scrolled > 420 && view.left > 360 && !NO_FOOT.test(pathname);

  return (
    <>
      {room &&
        (["left", "right"] as const).map((side, i) => (
          <Column key={`${pathname}-${side}`} side={side} width={view.columns[side]} height={railHeight}>
            {(width) => (
              <>
                <p key={String(hindi)} {...asWritten(hindi, "mb-1 text-center text-[9px] font-semibold tracking-wider text-[#9c8f7a]")}>{t.ad}</p>
                <div className="relative" style={{ height: railHeight }}>
                  <Rotator ads={list} shape={width < 150 ? "slimTower" : "tower"} start={i === 0 ? list.length - 1 : Math.floor(list.length / 2)} rotation={rotation} />
                  <Close
                    label={t.close}
                    className="absolute -right-2 -top-2"
                    onClose={() => {
                      remember("side");
                      setClosed((now) => ({ ...now, side: true }));
                    }}
                  />
                </div>
              </>
            )}
          </Column>
        ))}

      {foot && (
        <aside aria-label={t.ad} className="gs-rise fixed inset-x-0 bottom-0 z-40 border-t border-[#e0b94f]/50 bg-[#f8f4ec]/95 px-3 pb-2 pt-1.5 shadow-[0_-8px_24px_rgba(40,15,10,0.18)] backdrop-blur">
          <div className="relative mx-auto max-w-[360px]">
            <p key={String(hindi)} {...asWritten(hindi, "mb-1 text-[9px] font-semibold tracking-widest text-[#9c8f7a]")}>{t.ad}</p>
            <div className="h-16">
              <Rotator ads={list} shape="mini" start={0} rotation={rotation} />
            </div>
            <Close
              label={t.close}
              className="absolute -top-1 right-0"
              onClose={() => {
                remember("foot");
                setClosed((now) => ({ ...now, foot: true }));
              }}
            />
          </div>
        </aside>
      )}
    </>
  );
}
