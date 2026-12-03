import Image from "next/image";
import type { ComponentType, ReactNode } from "react";
import { Flower2 } from "lucide-react";
import { Mandala } from "@/components/seva/DharmaIcons";

/**
 * The card designs of the site. Each one has a character of its own, so a page of cards never looks like the same box
 * repeated:
 *   FramedCard  a gold double frame with corner jewels, a mandala watermark and a temple-arch medallion (for Vision, Mission
 *               and other big statements; "light" on cream, "dark" on maroon)
 *   NumberTile  a numbered tile whose colour floods in from the corner on hover (for lists of features and steps)
 *   ArchPhoto   a photograph cut in the shape of a temple arch (for people and places)
 * All of it is drawn in CSS and SVG, and takes its colours from the site's saffron, gold and maroon.
 */

type Icon = ComponentType<{ className?: string; strokeWidth?: number | string }>;

const GOLD = "#e0b94f";

/** A small temple-arch frame holding an icon. */
export function ArchMedallion({ icon: Icon, tone = "light", className = "" }: { icon: Icon; tone?: "light" | "dark"; className?: string }) {
  return (
    <span
      className={`flex h-[60px] w-[46px] shrink-0 items-center justify-center rounded-t-[23px] rounded-b-md border sm:h-[84px] sm:w-[64px] sm:rounded-t-[32px] ${
        tone === "dark" ? "border-[#f6dc8c]/60 bg-white/10 text-[#f6dc8c]" : "border-[#e0b94f] bg-[#fff4d6] text-[#b45309]"
      } shadow-[inset_0_0_16px_rgba(224,185,79,0.18)] ${className}`}
    >
      <Icon className="h-6 w-6 sm:h-8 sm:w-8" strokeWidth={1.5} />
    </span>
  );
}

export function FramedCard({
  tone = "light",
  icon,
  eyebrow,
  title,
  children,
  className = "",
}: {
  tone?: "light" | "dark";
  icon: Icon;
  eyebrow: string;
  title: string;
  children: ReactNode;
  className?: string;
}) {
  const dark = tone === "dark";
  return (
    <div
      className={`group relative isolate overflow-hidden rounded-[28px] p-3 shadow-[0_24px_50px_rgba(107,31,31,0.16)] transition-transform duration-300 hover:-translate-y-1.5 ${className}`}
      style={{ background: dark ? "linear-gradient(155deg,#7b1f1f,#3a0c0c)" : "linear-gradient(155deg,#fffaf0,#fcebc9)" }}
    >
      <Mandala className={`gs-spin-slow pointer-events-none absolute -right-24 -top-24 -z-10 h-[340px] w-[340px] ${dark ? "text-[#f6dc8c]/20" : "text-[#e47105]/15"}`} />
      {/* the double gold frame */}
      <div className="relative h-full rounded-[20px] border p-5 sm:p-9" style={{ borderColor: `${GOLD}aa` }}>
        <span aria-hidden className="pointer-events-none absolute inset-[5px] rounded-[16px] border" style={{ borderColor: `${GOLD}55` }} />
        {[
          "-left-[5px] -top-[5px]",
          "-right-[5px] -top-[5px]",
          "-bottom-[5px] -left-[5px]",
          "-bottom-[5px] -right-[5px]",
        ].map((pos) => (
          <span key={pos} aria-hidden className={`absolute ${pos} h-2.5 w-2.5 rotate-45 bg-[#e0b94f]`} />
        ))}
        <div className="relative flex flex-col gap-4 sm:gap-6">
          <div className="flex items-start justify-between gap-4">
            <ArchMedallion icon={icon} tone={tone} />
            <span className={`mt-1 rounded-full border px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.2em] ${dark ? "border-[#f6dc8c]/40 text-[#f6dc8c]" : "border-[#e0b94f] text-[#b45309]"}`}>{eyebrow}</span>
          </div>
          <h3 className={`font-serif text-[24px] font-bold leading-tight sm:text-[34px] ${dark ? "text-white" : "text-[#3e1815]"}`}>{title}</h3>
          <span aria-hidden className="flex items-center gap-2" style={{ color: GOLD }}>
            <span className="h-px w-12 bg-current" />
            <span className="h-2 w-2 rotate-45 bg-current" />
            <span className="h-px w-5 bg-current" />
          </span>
          <div className={`text-[14px] leading-[1.75] sm:text-[16px] sm:leading-[1.85] ${dark ? "text-white/90" : "text-[#4a3a3a]"}`}>{children}</div>
        </div>
      </div>
    </div>
  );
}

const TILE_TONES = ["#e47105", "#9b2335", "#0f766e", "#3b4a9e", "#a16207", "#2f6b3a"];

/** A numbered tile: a big outlined number, an icon in a round medallion, and a colour that floods in from the corner on hover. */
export function NumberTile({ n, icon: Icon, title, children, tone, className = "" }: { n: number; icon: Icon; title: string; children: ReactNode; tone?: string; className?: string }) {
  const colour = tone ?? TILE_TONES[(n - 1) % TILE_TONES.length];
  return (
    <div className={`group relative isolate flex flex-col gap-2.5 overflow-hidden rounded-2xl border border-[#e8ddd0] bg-white p-4 shadow-[0_8px_24px_rgba(107,31,31,0.06)] sm:gap-4 sm:rounded-3xl sm:p-7 transition-all duration-500 hover:-translate-y-1.5 hover:border-transparent hover:shadow-[0_22px_44px_rgba(107,31,31,0.18)] ${className}`}>
      {/* the colour that floods in from the corner */}
      <span aria-hidden className="absolute -left-12 -top-12 -z-10 h-24 w-24 rounded-full opacity-0 transition-all duration-700 ease-out group-hover:h-[640px] group-hover:w-[640px] group-hover:opacity-100" style={{ background: `radial-gradient(circle at 30% 30%, ${colour}, color-mix(in srgb, ${colour} 55%, #1a0505))` }} />
      <span aria-hidden className="pointer-events-none absolute right-3 top-1 select-none font-serif text-[46px] font-bold leading-none sm:right-5 sm:top-2 sm:text-[84px] transition-colors duration-500" style={{ WebkitTextStroke: `1.5px ${colour}55`, color: "transparent" }}>
        {String(n).padStart(2, "0")}
      </span>
      <span className="flex h-10 w-10 items-center justify-center rounded-xl text-white shadow-lg sm:h-14 sm:w-14 sm:rounded-2xl transition-transform duration-500 group-hover:scale-110 group-hover:bg-white/20" style={{ background: `linear-gradient(145deg, ${colour}, color-mix(in srgb, ${colour} 60%, #1a0505))` }}>
        <Icon className="h-5 w-5 sm:h-7 sm:w-7" strokeWidth={1.6} />
      </span>
      <h3 className="font-serif text-[16px] font-bold sm:text-[22px] leading-snug text-[#3e1815] transition-colors duration-500 group-hover:text-white">{title}</h3>
      <p className="text-[12px] leading-[1.6] text-[#6b6b6b] sm:text-sm sm:leading-[1.7] transition-colors duration-500 group-hover:text-white/90">{children}</p>
      <span aria-hidden className="mt-auto h-[3px] w-10 rounded-full transition-all duration-500 group-hover:w-24 group-hover:bg-white" style={{ background: colour }} />
    </div>
  );
}

export type DharmaPattern = "mandala" | "rays" | "dots" | "ripples" | "jaali" | "lotus";

/** The pattern drawn in the corner of a DharmaCard, in the card's own colour, fading out towards the middle. */
function CornerPattern({ pattern, tone }: { pattern: DharmaPattern; tone: string }) {
  const fade = "radial-gradient(circle at 100% 0%, #000 0%, transparent 68%)";
  const base: React.CSSProperties = { WebkitMaskImage: fade, maskImage: fade };
  const layer: Record<Exclude<DharmaPattern, "mandala" | "lotus">, React.CSSProperties> = {
    rays: { ...base, background: `repeating-conic-gradient(from 0deg at 100% 0%, ${tone}33 0deg 5deg, transparent 5deg 10deg)` },
    dots: { ...base, backgroundImage: `radial-gradient(${tone}66 1.8px, transparent 2.2px)`, backgroundSize: "14px 14px" },
    ripples: { ...base, background: `repeating-radial-gradient(circle at 100% 0%, transparent 0 12px, ${tone}40 12px 13.5px)` },
    jaali: { ...base, backgroundImage: `linear-gradient(45deg, ${tone}33 1px, transparent 1px), linear-gradient(-45deg, ${tone}33 1px, transparent 1px)`, backgroundSize: "18px 18px" },
  };
  return (
    <span aria-hidden className="pointer-events-none absolute -right-px -top-px h-[210px] w-[210px] overflow-hidden rounded-tr-[26px] transition-transform duration-700 ease-out group-hover:scale-110">
      {pattern === "mandala" ? (
        <Mandala className="gs-spin-slow absolute -right-16 -top-16 h-[230px] w-[230px] opacity-[0.2]" />
      ) : pattern === "lotus" ? (
        <Flower2 className="absolute -right-8 -top-8 h-[190px] w-[190px] rotate-[18deg] opacity-[0.13]" strokeWidth={1.1} />
      ) : (
        <span className="absolute inset-0" style={layer[pattern]} />
      )}
    </span>
  );
}

/**
 * The one card of the site's pages for "ways in": things to do, kinds of events, ways to help. It keeps the site's look (cream and
 * gold, serif titles, an arch medallion, a gold flourish), and gives each card its own colour and its own pattern in the corner
 * (mandala, rays, dots, ripples, lattice or lotus), so a row of them has a character without any two being the same.
 */
export function DharmaCard({
  icon: Icon,
  title,
  eyebrow,
  tone = "#e47105",
  pattern = "mandala",
  children,
  footer,
  className = "",
}: {
  icon: Icon;
  title: string;
  eyebrow?: string;
  tone?: string;
  pattern?: DharmaPattern;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`group relative isolate flex h-full flex-col overflow-hidden rounded-[20px] border bg-gradient-to-br from-[#fffdf8] to-[#fdf0d8] p-4 sm:rounded-[26px] sm:p-7 shadow-[0_10px_30px_rgba(107,31,31,0.08)] transition-all duration-500 hover:-translate-y-2 hover:shadow-[0_26px_50px_rgba(107,31,31,0.18)] ${className}`}
      style={{ borderColor: `${tone}40`, color: tone }}
    >
      <span aria-hidden className="absolute inset-x-0 top-0 h-1.5" style={{ background: `linear-gradient(90deg, ${tone}, ${GOLD}, ${tone})` }} />
      <CornerPattern pattern={pattern} tone={tone} />
      {/* the gold corner jewel */}
      <span aria-hidden className="absolute left-3 top-4 h-2 w-2 rotate-45 bg-[#e0b94f]" />

      <div className="relative flex items-start justify-between gap-3">
        <span
          className="relative flex h-[58px] w-[44px] shrink-0 items-center justify-center rounded-t-[22px] rounded-b-lg text-white sm:h-[86px] sm:w-[66px] sm:rounded-t-[33px] shadow-[0_14px_26px_rgba(0,0,0,0.18)] transition-transform duration-500 group-hover:-translate-y-1 group-hover:scale-105"
          style={{ background: `linear-gradient(160deg, ${tone}, color-mix(in srgb, ${tone} 55%, #1a0505))` }}
        >
          <span aria-hidden className="absolute inset-[3px] rounded-t-[19px] rounded-b-md border border-[#f6dc8c]/70 sm:inset-[4px] sm:rounded-t-[29px]" />
          <Icon className="relative h-5 w-5 sm:h-8 sm:w-8" strokeWidth={1.6} />
        </span>
        {eyebrow && <span className="mt-1 hidden rounded-full border sm:inline-block px-3 py-1 text-[10.5px] font-bold uppercase tracking-[0.18em]" style={{ borderColor: `${tone}55`, color: tone }}>{eyebrow}</span>}
      </div>

      <h3 className="relative mt-3 font-serif text-[17px] font-bold leading-tight text-[#3e1815] sm:mt-5 sm:text-[26px]">{title}</h3>
      <span aria-hidden className="mt-2 flex items-center gap-2 sm:mt-3" style={{ color: GOLD }}>
        <span className="h-px w-10 bg-current" />
        <span className="h-1.5 w-1.5 rotate-45 bg-current" />
        <span className="h-px w-4 bg-current" />
      </span>
      <div className="relative mt-2 flex-1 text-[12.5px] leading-[1.6] text-[#5b4a4a] sm:mt-3 sm:text-[14.5px] sm:leading-[1.7]">{children}</div>
      {footer && <div className="relative mt-3 sm:mt-5">{footer}</div>}
    </div>
  );
}

/**
 * Three photographs cut in the shape of temple arches, of different heights, standing on a gold base. For people and places,
 * in place of one plain rounded picture. The photographs keep their own look; only their frames are shaped.
 */
export function ArchCollage({ images, className = "" }: { images: { src: string; alt: string; focus?: string }[]; className?: string }) {
  const heights = ["82%", "100%", "90%"];
  return (
    <div className={`relative ${className}`}>
      <span aria-hidden className="absolute -right-3 -top-4 h-24 w-32 opacity-60" style={{ backgroundImage: "radial-gradient(#e47105 2px, transparent 2.4px)", backgroundSize: "14px 14px" }} />
      <div className="relative grid aspect-[6/5] grid-cols-3 items-end gap-3 sm:gap-4">
        {images.slice(0, 3).map((img, i) => (
          <div key={img.src} className="relative overflow-hidden rounded-t-[999px] rounded-b-2xl border-[5px] border-[#e0b94f] bg-[#fdf6ec] shadow-[0_18px_36px_rgba(107,31,31,0.22)]" style={{ height: heights[i] }}>
            <Image src={img.src} alt={img.alt} fill sizes="(min-width: 1024px) 200px, 30vw" className="object-cover" style={img.focus ? { objectPosition: img.focus } : undefined} />
          </div>
        ))}
      </div>
      <span aria-hidden className="mt-3 flex items-center gap-2 text-[#e0b94f]">
        <span className="h-[3px] flex-1 rounded-full bg-gradient-to-r from-transparent to-current" />
        <span className="h-2.5 w-2.5 rotate-45 bg-current" />
        <span className="h-[3px] flex-1 rounded-full bg-gradient-to-l from-transparent to-current" />
      </span>
    </div>
  );
}
