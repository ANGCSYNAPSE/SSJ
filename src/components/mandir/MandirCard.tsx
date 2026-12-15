import Link from "next/link";
import { ArrowRight, MapPin } from "lucide-react";
import ListingArt, { MotifIcon } from "@/components/directory/ListingArt";
import { seedOf } from "@/lib/listingThemes";
import type { Mandir } from "@/lib/mandirs";
import { cn } from "@/lib/utils";

/** The picture at the top of a mandir's card or page: its photo when we have one, otherwise its own temple artwork. */
export function MandirArt({ mandir, className, sizes = "small", fill = false }: { mandir: Mandir; className?: string; sizes?: "small" | "large"; fill?: boolean }) {
  const { theme } = mandir;
  return (
    <div className={cn(fill ? "absolute inset-0" : "relative", "overflow-hidden", className)}>
      {mandir.image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={mandir.image} alt={mandir.name} loading="lazy" width={640} height={480} style={{ objectPosition: mandir.imageFocus ?? "center" }} className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
      ) : (
        <>
          <ListingArt theme={theme} seed={seedOf(mandir.slug)} className="absolute inset-0 h-full w-full" />
          <span
            className={cn(
              "absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 bg-black/25 font-serif font-bold backdrop-blur-sm",
              sizes === "large" ? "h-32 w-32 text-4xl" : "h-24 w-24 text-3xl",
            )}
            style={{ borderColor: theme.gold, color: theme.gold }}
            aria-hidden
          >
            श्याम
          </span>
        </>
      )}
      <span aria-hidden className="absolute inset-x-0 bottom-0 h-1.5" style={{ background: `linear-gradient(90deg, ${theme.main}, ${theme.glow}, ${theme.main})` }} />
    </div>
  );
}

/** One mandir as a card: its picture, state, name (with the Hindi name), place and a line about it. Opens its page. */
export default function MandirCard({ mandir, wide = false }: { mandir: Mandir; wide?: boolean }) {
  const { theme } = mandir;
  return (
    <Link
      href={`/mandir/${mandir.slug}`}
      className={cn(
        "group flex min-w-0 overflow-hidden rounded-2xl border border-[rgba(212,175,55,0.25)] bg-white shadow-[0px_6px_18px_rgba(62,24,21,0.06)] transition-all duration-300 hover:-translate-y-1.5 hover:shadow-[0_20px_40px_rgba(62,24,21,0.16)]",
        wide ? "flex-col md:flex-row" : "flex-col",
      )}
    >
      <MandirArt mandir={mandir} sizes={wide ? "large" : "small"} className={cn("shrink-0", wide ? "aspect-[1176/986] w-full md:w-1/2" : "h-[220px] w-full")} />
      <div className={cn("flex min-w-0 flex-1 flex-col gap-3", wide ? "p-6 md:p-8" : "p-5")}>
        <div className="flex items-center justify-between gap-2">
          <span className="flex min-w-0 items-center gap-1.5 rounded px-2.5 py-1 text-xs font-semibold" style={{ background: theme.soft, color: theme.ink }}>
            <MotifIcon motif={theme.motif} className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{mandir.state}</span>
          </span>
          {mandir.featured && <span className="shrink-0 rounded-full bg-[#fff1c4] px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-[#8a5a00]">{"Main dham"}</span>}
        </div>
        <div>
          <h3 className={cn("font-serif font-bold leading-snug text-[#3e1815] group-hover:text-primary", wide ? "text-[28px] md:text-[32px]" : "text-[21px]")}>{mandir.name}</h3>
          <p className="mt-0.5 text-sm font-semibold text-[#9a7a52]">{mandir.hindi}</p>
        </div>
        <p className="flex items-center gap-1.5 text-[13px] text-[#6b4a4a]">
          <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden />
          <span className="truncate">{`${mandir.place}, ${mandir.district}`}</span>
        </p>
        <p className={cn("leading-[1.55] text-[#444]", wide ? "text-[15px] line-clamp-4" : "line-clamp-2 text-[13px]")}>{wide ? mandir.about : mandir.tagline}</p>
        <div className="mt-auto border-t border-border pt-3">
          <span className="flex items-center justify-between text-sm font-semibold" style={{ color: theme.ink }}>
            {"View mandir details"}
            <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" aria-hidden />
          </span>
        </div>
      </div>
    </Link>
  );
}
