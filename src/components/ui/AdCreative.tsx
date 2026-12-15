import type { CSSProperties } from "react";

export type AdSize = "leaderboard" | "banner" | "rectangle";
export type AdTemplate = "image" | "split";

/**
 * The shapes an ad is drawn in. The page decides how big each of its rows is (see AdSlot), and the ad is laid out to suit:
 *  card      - a wide card, words beside the picture
 *  leader    - a slim wide card
 *  box       - a medium rectangle, picture above the words
 *  poster    - a tall card (computers only)
 *  tower     - a side column (160 or 300 wide); slimTower the narrowest one
 *  mini      - the small card at the foot of a phone's screen
 */
export type AdShape = "card" | "leader" | "box" | "poster" | "tower" | "slimTower" | "mini";

/** Named colour schemes an ad can use; "custom" takes the two colours the admin picked. */
export const THEMES: Record<string, [string, string]> = {
  maroon: ["#7a1f1f", "#4a1010"],
  navy: ["#12305a", "#0a1b36"],
  charcoal: ["#2e2e2e", "#121212"],
  forest: ["#1d5c3a", "#0d3320"],
  royal: ["#4b2a8a", "#2a1458"],
  teal: ["#0f6b6b", "#083f45"],
};

/** The button colour each scheme uses when the ad does not pick its own. */
const THEME_BUTTON: Record<string, string> = {
  maroon: "#e8751a",
  navy: "#f08a24",
  charcoal: "#e8751a",
  forest: "#f2b441",
  royal: "#e0457b",
  teal: "#f2b441",
};

/** The button's colour and a text colour that stays readable on it (dark text on light buttons, white on dark ones). */
export function buttonColours(ad: Pick<AdCreativeData, "theme" | "ctaColor">): { bg: string; fg: string } {
  const bg = ad.ctaColor && /^#[0-9a-f]{6}$/i.test(ad.ctaColor) ? ad.ctaColor : (THEME_BUTTON[ad.theme ?? "maroon"] ?? "#e8751a");
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(bg.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return { bg, fg: luminance > 0.3 ? "#1a1209" : "#ffffff" };
}

export interface AdCreativeData {
  template?: AdTemplate | null;
  imageUrl?: string | null;
  headline?: string | null;
  subline?: string | null;
  ctaLabel?: string | null;
  linkUrl?: string | null;
  theme?: string | null;
  bgFrom?: string | null;
  bgTo?: string | null;
  ctaColor?: string | null;
  title?: string | null;
  advertiser?: string | null;
}

export function themeColours(ad: Pick<AdCreativeData, "theme" | "bgFrom" | "bgTo">): [string, string] {
  if (ad.theme === "custom" && ad.bgFrom && ad.bgTo) return [ad.bgFrom, ad.bgTo];
  return THEMES[ad.theme ?? "maroon"] ?? THEMES.maroon;
}

const clamp = (lines: number): CSSProperties => ({ display: "-webkit-box", WebkitBoxOrient: "vertical", WebkitLineClamp: lines, overflow: "hidden" });

/** A soft top and bottom edge, for a picture that does not fill the height of its card. */
const softEdges: CSSProperties = {
  WebkitMaskImage: "linear-gradient(to bottom, transparent, #000 12%, #000 88%, transparent)",
  maskImage: "linear-gradient(to bottom, transparent, #000 12%, #000 88%, transparent)",
};

/** The line of text under the headline, without the advertiser's name at its start: the name already stands above. */
function withoutName(subline: string | null | undefined, name: string) {
  const text = subline?.trim() ?? "";
  if (!name || !text.toLowerCase().startsWith(name.toLowerCase())) return text;
  const rest = text.slice(name.length).replace(/^[\s·•|:,.\u2013\u2014-]+/, "");
  return rest ? rest.charAt(0).toUpperCase() + rest.slice(1) : "";
}

/**
 * The same picture with the plain space around its subject cut away, so that a logo with a wide empty background is large
 * enough to read in a small ad. The image host does this from the address (pictures kept elsewhere stay as they are); a
 * photograph, which has no plain border, comes back unchanged.
 */
const closeUp = (url: string) => {
  if (/res\.cloudinary\.com\/[^/]+\/image\/upload\//.test(url)) return url.replace("/image/upload/", "/image/upload/e_trim:12/");
  // moved to AWS: the copy step saved the cut-away version next to each picture ("x.png" -> "x.trim.png"); a picture
  // uploaded later has none, and the onError below then falls back to the picture as uploaded
  if (/\/uploads\/.+\.(png|jpe?g|webp|gif|avif)$/i.test(url) && !/^https?:\/\/[^/]*cloudinary/.test(url)) return url.replace(/(\.[a-z0-9]+)$/i, ".trim$1");
  return url;
};

/**
 * A type size for a narrow column: `largest` pixels, or smaller so that the longest word fits on one line and is never
 * broken in two. `letter` is the width of an average letter, as a share of the type size.
 */
function fitted(text: string | null | undefined, largest: number, letter: number): CSSProperties {
  const longest = Math.max(1, ...(text ?? "").split(/\s+/).map((word) => word.length));
  // cqw: hundredths of the column's width; 82 of them are free for words.
  return { fontSize: `min(${largest}px, ${(82 / (longest * letter)).toFixed(2)}cqw)` };
}

/**
 * One ad, filling the card it is given. "image" is the admin's own picture, shown whole; "split" is a coloured panel with the
 * advertiser's name, the headline and a button, and the picture beside or above them, laid out to suit the shape. In every
 * shape the picture is shown whole, so a name or logo in it is never cut, and the advertiser's name is written out, so it
 * is always clear whose ad it is. The text is written by the admin in whatever language they like, so it is kept out of
 * automatic translation.
 */
export default function AdCreative({ ad, shape, src }: { ad: AdCreativeData; shape: AdShape; src: string | null }) {
  if ((ad.template ?? "image") === "image") {
    return src ? (
      <div className="relative h-full w-full overflow-hidden bg-[#201512]">
        {/* A soft copy behind fills whatever the whole picture leaves empty. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt="" aria-hidden className="absolute inset-0 h-full w-full scale-110 object-cover opacity-50 blur-xl" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt={ad.title ?? ad.advertiser ?? "Advertisement"} className="relative h-full w-full object-contain" />
      </div>
    ) : (
      <div className="h-full w-full bg-[#ebebeb]" />
    );
  }

  const [from, to] = themeColours(ad);
  const tone = buttonColours(ad);
  const cta = ad.ctaLabel?.trim() || (ad.linkUrl ? "Learn more" : "");
  const name = ad.advertiser?.trim() ?? "";
  const subline = withoutName(ad.subline, name);

  const button = cta && (
    <span className={`inline-block max-w-full shrink-0 truncate rounded-full py-1.5 font-bold shadow-md ${shape === "card" ? "px-3 text-[11px]" : "px-4 text-xs"}`} style={{ background: tone.bg, color: tone.fg }}>
      {cta} {"\u203a"}
    </span>
  );
  /** Whose ad this is. */
  const brand = (className: string) => name && <p className={`max-w-full font-extrabold uppercase leading-tight text-[#ffd879] ${className}`}>{name}</p>;
  /** The advertiser's picture, whole. */
  const picture = (className: string, style?: CSSProperties) =>
    // eslint-disable-next-line @next/next/no-img-element
    src && <img src={src} alt={name} loading="lazy" width={800} height={400} className={`object-contain transition-transform duration-700 group-hover:scale-[1.03] ${className}`} style={style} />;
  /** The picture for a small ad: closed up on its subject, with the picture as uploaded if that cannot be had. */
  const small = (className: string) =>
    src && (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={closeUp(src)}
        alt={name}
        loading="lazy"
        onError={(e) => {
          if (e.currentTarget.src !== src) e.currentTarget.src = src;
        }}
        className={`object-contain ${className}`}
      />
    );
  /** A blurred copy of the picture, to colour the space around it. */
  const haze = (className: string) =>
    // eslint-disable-next-line @next/next/no-img-element
    src && <img src={src} alt="" aria-hidden loading="lazy" width={800} height={400} className={`absolute scale-125 object-cover blur-2xl ${className}`} />;
  /** The whole picture across the top of a card, edge to edge (ads are made twice as wide as they are tall). */
  const banner = src && (
    <span className="relative block aspect-[2/1] w-full shrink-0 overflow-hidden">
      {haze("inset-0 h-full w-full opacity-60")}
      {picture("absolute inset-0 h-full w-full")}
    </span>
  );
  // A thin inner frame, so a card reads as designed even without a picture.
  const frame = <span aria-hidden className="pointer-events-none absolute inset-1.5 rounded-xl border border-white/15" />;

  return (
    <div className="notranslate relative h-full w-full overflow-hidden text-left text-white" translate="no" style={{ background: `linear-gradient(125deg, ${from}, ${to})` }}>
      {shape === "tower" || shape === "slimTower" ? (
        // a side card, filled from edge to edge: the picture across the top, and the words spread over all that is left
        <div className="relative flex h-full flex-col" style={{ containerType: "inline-size" }}>
          {src && <span className="relative block aspect-[2/1] w-full shrink-0 overflow-hidden bg-black/25">{small("absolute inset-0 h-full w-full")}</span>}
          <div className={`gs-tower flex min-h-0 flex-1 flex-col items-center justify-evenly overflow-hidden text-center ${shape === "tower" ? "px-2.5 py-1.5" : "px-1.5 py-1"}`}>
            {name && (
              <p className="max-w-full shrink-0 break-words font-extrabold uppercase leading-tight tracking-wide text-[#ffd879]" style={fitted(name, shape === "tower" ? 16 : 11.5, 0.76)}>
                {name}
              </p>
            )}
            <p className="max-w-full shrink-0 break-words font-serif font-bold leading-snug" style={{ ...clamp(4), ...fitted(ad.headline, shape === "tower" ? 19 : 13, 0.62) }}>
              {ad.headline}
            </p>
            {/* shown only where the card is tall enough to take it (see .gs-tower in the styles) */}
            {shape === "tower" && subline && <p className="gs-tower-more max-w-full shrink-0 break-words text-[12px] leading-snug text-white/80">{subline}</p>}
            {cta && (
              <span className={`max-w-full shrink-0 rounded-full text-center font-bold leading-tight shadow-md ${shape === "tower" ? "px-4 py-1.5 text-xs" : "px-2.5 py-1 text-[10px]"}`} style={{ background: tone.bg, color: tone.fg, ...clamp(2) }}>
                {cta}
              </span>
            )}
          </div>
        </div>
      ) : shape === "box" ? (
        <div className="flex h-full flex-col">
          {banner}
          <div className="flex flex-1 flex-col items-center justify-center gap-1 px-3 py-3 text-center">
            {brand("truncate text-[11px] tracking-[0.1em]")}
            <p className="max-w-full font-serif text-[15px] font-bold leading-tight" style={clamp(src ? 2 : 4)}>{ad.headline}</p>
            <span className="mt-0.5 max-w-full">{button}</span>
          </div>
        </div>
      ) : shape === "leader" ? (
        // Picture, then words, side by side: a slim card has no room to lay words over the picture.
        <div className="flex h-full w-full items-center gap-2.5 pl-2 pr-3">
          {small("aspect-[2/1] w-[44%] max-w-[176px] shrink-0")}
          <div className="min-w-0 flex-1">
            {brand("truncate text-[10px] tracking-[0.1em]")}
            <p className="mt-0.5 font-serif text-[14px] font-bold leading-tight" style={clamp(2)}>{ad.headline}</p>
            {cta && <p className="mt-0.5 truncate text-[11px] font-semibold text-white/80">{cta} {"\u203a"}</p>}
          </div>
        </div>
      ) : shape === "mini" ? (
        <div className="flex h-full w-full items-center">
          <div className="flex min-w-0 flex-1 flex-col justify-center px-3">
            {brand("truncate text-[10px] tracking-[0.1em]")}
            <p className="font-serif text-[12.5px] font-bold leading-tight" style={clamp(2)}>{ad.headline}</p>
            {cta && <span className="truncate text-[10px] font-semibold text-white/80">{cta} {"\u203a"}</span>}
          </div>
          {small("aspect-[2/1] h-full shrink-0 py-1 pr-1")}
        </div>
      ) : shape === "poster" ? (
        <div className="flex h-full flex-col">
          {banner}
          <div className="flex flex-1 flex-col items-center justify-center gap-1.5 px-5 py-3.5 text-center">
            {brand("truncate text-[12px] tracking-[0.12em]")}
            <p className="font-serif text-[19px] font-bold leading-tight" style={clamp(2)}>{ad.headline}</p>
            {subline && <p className="text-[12.5px] leading-snug text-white/80" style={clamp(src ? 1 : 5)}>{subline}</p>}
            <span className="mt-0.5 max-w-full">{button}</span>
          </div>
        </div>
      ) : (
        // a wide card: the words keep to the left, clear of a name or logo on the right of the picture
        <>
          {picture("absolute inset-0 h-full w-full object-right", softEdges)}
          {src && <span aria-hidden className="absolute inset-0" style={{ background: `linear-gradient(90deg, ${from} 0%, ${from}e6 34%, ${from}80 50%, ${from}00 66%)` }} />}
          {frame}
          <div className={`absolute inset-y-0 left-0 flex flex-col items-start justify-center gap-1.5 pl-4 pr-1 ${src ? "w-[57%]" : "w-full"}`}>
            {brand("truncate text-[11px] tracking-[0.1em]")}
            <p className="font-serif text-[17px] font-bold leading-tight [text-shadow:0_1px_8px_rgba(0,0,0,0.35)]" style={clamp(3)}>
              {ad.headline}
            </p>
            {subline && (
              <p className="text-[11.5px] leading-snug text-white/85 [text-shadow:0_1px_6px_rgba(0,0,0,0.4)]" style={clamp(1)}>
                {subline}
              </p>
            )}
            {button}
          </div>
        </>
      )}
    </div>
  );
}
