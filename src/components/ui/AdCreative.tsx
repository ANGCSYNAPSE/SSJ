import type { CSSProperties } from "react";

export type AdSize = "leaderboard" | "banner" | "rectangle";
export type AdTemplate = "image" | "split";

/**
 * The shapes an ad can take on the page. The admin chooses where an ad goes (its size name); the page draws each place in its
 * own shape, so ads never look like one repeated strip:
 *  billboard - medium cards, three across      (the "leaderboard" places)
 *  spotlight - large wide cards, two across    (the "banner" places)
 *  poster    - tall cards, three across        (the "rectangle" places)
 *  strip     - slim cards for the footer
 */
export type AdShape = "billboard" | "spotlight" | "poster" | "strip";

export const SHAPE_HEIGHT: Record<AdShape, string> = {
  billboard: "h-[176px] lg:h-[200px]",
  spotlight: "h-[230px] lg:h-[290px]",
  poster: "h-[340px] lg:h-[384px]",
  strip: "h-[112px]",
};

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
}

export function themeColours(ad: Pick<AdCreativeData, "theme" | "bgFrom" | "bgTo">): [string, string] {
  if (ad.theme === "custom" && ad.bgFrom && ad.bgTo) return [ad.bgFrom, ad.bgTo];
  return THEMES[ad.theme ?? "maroon"] ?? THEMES.maroon;
}

const clamp = (lines: number): CSSProperties => ({ display: "-webkit-box", WebkitBoxOrient: "vertical", WebkitLineClamp: lines, overflow: "hidden" });

const fade = (direction: string, solid: number): CSSProperties => {
  const mask = `linear-gradient(${direction}, #000 ${solid}%, transparent)`;
  return { WebkitMaskImage: mask, maskImage: mask };
};

/**
 * One ad, filling the card it is given. "image" is the admin's own picture, shown whole; "split" is a coloured panel with the
 * headline, a line of text and a button, and the picture beside or above them, laid out to suit the shape. The text is written
 * by the admin in whatever language they like, so it is kept out of automatic translation.
 */
export default function AdCreative({ ad, shape, src }: { ad: AdCreativeData; shape: AdShape; src: string | null }) {
  if ((ad.template ?? "image") === "image") {
    return src ? (
      <div className="relative h-full w-full overflow-hidden bg-[#201512]">
        {/* A soft copy behind fills whatever the whole picture leaves empty. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt="" aria-hidden className="absolute inset-0 h-full w-full scale-110 object-cover opacity-50 blur-xl" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt={ad.title ?? "Advertisement"} className="relative h-full w-full object-contain" />
      </div>
    ) : (
      <div className="h-full w-full bg-[#ebebeb]" />
    );
  }

  const [from, to] = themeColours(ad);
  const tone = buttonColours(ad);
  const cta = ad.ctaLabel?.trim() || (ad.linkUrl ? "Learn more" : "");
  const button = cta && (
    <span
      className={`inline-block max-w-full shrink-0 truncate rounded-full font-bold shadow-md ${shape === "spotlight" ? "px-6 py-2.5 text-sm" : "px-4 py-1.5 text-xs"}`}
      style={{ background: tone.bg, color: tone.fg }}
    >
      {cta} {"›"}
    </span>
  );
  // The advertisers' pictures are wide (2 : 1) with their subject towards the right, so they are shown at that shape, held to
  // the right, and the words sit on a wash of the ad's own colour at the left.
  const picture = (className: string, style?: CSSProperties) =>
    // eslint-disable-next-line @next/next/no-img-element
    src && <img src={src} alt="" loading="lazy" className={`absolute object-cover object-right transition-transform duration-700 group-hover:scale-105 ${className}`} style={style} />;

  return (
    <div className="notranslate relative h-full w-full overflow-hidden text-left text-white" translate="no" style={{ background: `linear-gradient(125deg, ${from}, ${to})` }}>
      {shape === "poster" ? (
        <>
          {picture("inset-x-0 top-0 aspect-[2/1] w-full", fade("to bottom", 70))}
          <div className="absolute inset-x-0 bottom-0 flex flex-col items-center gap-2 px-5 pb-5 text-center">
            <span aria-hidden className="h-0.5 w-10 rounded-full" style={{ background: tone.bg }} />
            <p className="font-serif text-[21px] font-bold leading-tight" style={clamp(2)}>{ad.headline}</p>
            {ad.subline && <p className="text-[13px] leading-snug text-white/80" style={clamp(src ? 2 : 5)}>{ad.subline}</p>}
            <span className="mt-1">{button}</span>
          </div>
        </>
      ) : (
        <>
          {picture("inset-0 h-full w-full")}
          {src && <span aria-hidden className="absolute inset-0" style={{ background: `linear-gradient(90deg, ${from} 0%, ${from}e6 36%, ${from}80 56%, ${from}00 76%)` }} />}
          {/* A thin inner frame, so a card reads as designed even without a picture. */}
          <span aria-hidden className="pointer-events-none absolute inset-2 rounded-xl border border-white/15" />
          <div className={`absolute inset-y-0 left-0 flex flex-col items-start justify-center ${shape === "spotlight" ? "gap-3 px-7 lg:px-10" : "gap-2 px-5"} ${src ? (shape === "spotlight" ? "w-[74%] lg:w-[62%]" : "w-[70%]") : "w-full"}`}>
            <p
              className={`font-serif font-bold leading-tight [text-shadow:0_1px_8px_rgba(0,0,0,0.35)] ${shape === "spotlight" ? "text-[22px] lg:text-[28px]" : shape === "strip" ? "text-[16px]" : "text-[18px] lg:text-[21px]"}`}
              style={clamp(shape === "strip" ? 1 : shape === "spotlight" ? 3 : 2)}
            >
              {ad.headline}
            </p>
            {ad.subline && (
              <p className={`leading-snug text-white/85 [text-shadow:0_1px_6px_rgba(0,0,0,0.4)] ${shape === "spotlight" ? "text-sm lg:text-base" : "text-xs"}`} style={clamp(shape === "strip" ? 1 : shape === "spotlight" ? 3 : 2)}>
                {ad.subline}
              </p>
            )}
            {button}
          </div>
        </>
      )}
    </div>
  );
}
