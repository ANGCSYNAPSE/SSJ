import Link from "next/link";
import { ArrowRight, MapPin } from "lucide-react";
import ListingArt, { MotifIcon } from "@/components/directory/ListingArt";
import { listingHref, type Listing } from "@/lib/listings";
import { seedOf, themeFor } from "@/lib/listingThemes";
import { cn } from "@/lib/utils";

export const initialsOf = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => Array.from(w)[0]?.toUpperCase()).join("");

/** One approved registration as a card: its picture (or its own artwork), what it is, its name, place and a few words. */
export default function ListingCard({ item, wide = false }: { item: Listing; wide?: boolean }) {
  const theme = themeFor(item);
  return (
    <Link
      href={listingHref(item)}
      className={cn(
        "group flex min-w-0 overflow-hidden rounded-2xl border border-[rgba(212,175,55,0.25)] bg-white shadow-[0px_6px_18px_rgba(62,24,21,0.06)] transition-all duration-300 hover:-translate-y-1.5 hover:shadow-[0_20px_40px_rgba(62,24,21,0.16)]",
        wide ? "flex-col sm:flex-row" : "flex-col",
      )}
    >
      <div className={cn("relative h-[260px] shrink-0 overflow-hidden", wide ? "w-full sm:h-auto sm:min-h-[220px] sm:w-[280px]" : "w-full")}>
        {item.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={item.image} alt={item.name} loading="lazy" width={640} height={480} className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
        ) : (
          <>
            <ListingArt theme={theme} seed={seedOf(item.id)} className="absolute inset-0 h-full w-full" />
            <span className="notranslate absolute left-1/2 top-1/2 flex h-24 w-24 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 bg-black/25 font-serif text-3xl font-bold backdrop-blur-sm" style={{ borderColor: theme.gold, color: theme.gold }} translate="no">
              {initialsOf(item.name)}
            </span>
          </>
        )}
        <span aria-hidden className="absolute inset-x-0 bottom-0 h-1.5" style={{ background: `linear-gradient(90deg, ${theme.main}, ${theme.glow}, ${theme.main})` }} />
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-3 p-5">
        <div className="flex items-center justify-between gap-2">
          <span className="flex min-w-0 items-center gap-1.5 rounded px-2.5 py-1 text-xs font-semibold" style={{ background: theme.soft, color: theme.ink }}>
            <MotifIcon motif={theme.motif} className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{item.tag}</span>
          </span>
          {item.badge && <span className="shrink-0 text-xs font-bold text-[#a8861f]">{item.badge}</span>}
        </div>
        <h3 className="notranslate line-clamp-2 break-words font-serif text-[22px] font-bold leading-snug text-[#3e1815]" translate="no">{item.name}</h3>
        {item.location && (
          <p className="flex items-center gap-1.5 text-[13px] text-[#6b4a4a]">
            <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden />
            <span className="truncate">{item.location}</span>
          </p>
        )}
        {item.about && <p className="line-clamp-2 text-[13px] leading-[1.5] text-[#444]">{item.about}</p>}
        <div className="mt-auto border-t border-border pt-3">
          <span className="flex items-center justify-between text-sm font-semibold" style={{ color: theme.ink }}>
            {item.kind === "temple" || item.kind === "dharamshala" ? "View Details" : "View Profile"}
            <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" aria-hidden />
          </span>
        </div>
      </div>
    </Link>
  );
}
