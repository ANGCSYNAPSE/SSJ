"use client";

import { useEffect, useState } from "react";
import { ArrowUpRight, Heart, Inbox, PenLine, Share2, type LucideIcon } from "lucide-react";
import { initialsOf } from "@/components/directory/ListingCard";
import { request } from "@/lib/api";
import { useArtistLikes } from "@/lib/artistLikes";
import type { RoleTheme } from "@/lib/roleLook";

/** One of their artist pages, as the Overview shows it. */
export type ArtistPageSummary = {
  id: string;
  name: string;
  /** their role, e.g. Singer */
  role: string;
  /** the line under their name (their speciality or kinds) */
  line?: string;
  place?: string;
  photo?: string | null;
  cover?: string | null;
  theme: RoleTheme;
  Icon: LucideIcon;
  onEdit: () => void;
};

type Stat = { id: string; likes: number; shares: number; enquiries: number; newEnquiries: number };

/** Their pages' likes, shares and booking enquiries, from the server (the likes and shares then move live). */
function useArtistStats(enabled: boolean) {
  const [stats, setStats] = useState<Record<string, Stat>>({});
  useEffect(() => {
    if (!enabled) return;
    let live = true;
    request<{ data: Stat[] }>("/me/artist-stats", { method: "GET", auth: true })
      .then(({ data }) => live && setStats(Object.fromEntries(data.map((s) => [s.id, s]))))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [enabled]);
  return stats;
}

/**
 * The Overview's card for an artist: their page's photo, name, role and place, with how many people liked and shared it
 * and the booking requests it brought, and the ways to open it, edit it and read the bookings.
 */
export default function ArtistStatsCard({ pages, onBookings }: { pages: ArtistPageSummary[]; onBookings: () => void }) {
  const stats = useArtistStats(pages.length > 0);
  const likes = useArtistLikes();
  if (!pages.length) return null;

  return (
    <div className="flex flex-col gap-4">
      {pages.map((p) => {
        const s = stats[p.id];
        const liked = likes.counts[p.id] ?? s?.likes ?? 0;
        const shared = likes.shares[p.id] ?? s?.shares ?? 0;
        const numbers: [LucideIcon, number, string, string?][] = [
          [Heart, liked, liked === 1 ? "Like" : "Likes"],
          [Share2, shared, shared === 1 ? "Share" : "Shares"],
          [Inbox, s?.enquiries ?? 0, (s?.enquiries ?? 0) === 1 ? "Booking request" : "Booking requests", s?.newEnquiries ? `${s.newEnquiries} new` : undefined],
        ];
        return (
          <section key={p.id} className="overflow-hidden rounded-2xl border border-pf-e0b94f/50 bg-white shadow-sm">
            <div
              className="relative h-24 bg-cover bg-center sm:h-28"
              style={{ backgroundImage: p.cover ? `linear-gradient(transparent 30%, #00000059), url("${p.cover}")` : `linear-gradient(135deg, ${p.theme.from}, ${p.theme.to})` }}
            >
              <span className="absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1 text-xs font-bold shadow-sm" style={{ color: p.theme.deep }}>
                <p.Icon className="h-3.5 w-3.5" aria-hidden /> {p.role}
              </span>
            </div>
            <div className="px-5 pb-5">
              <div className="-mt-10 flex flex-wrap items-end gap-4">
                {p.photo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.photo} alt="" className="h-20 w-20 shrink-0 rounded-full border-4 border-white object-cover shadow-sm" />
                ) : (
                  <span className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full border-4 border-white text-2xl font-bold shadow-sm" style={{ background: p.theme.accent, color: p.theme.on }}>
                    {initialsOf(p.name)}
                  </span>
                )}
                <div className="min-w-0 flex-1 pb-1">
                  <p className="notranslate truncate font-serif text-xl font-bold text-pf-6b1f1f" translate="no">
                    {p.name}
                  </p>
                  <p className="truncate text-sm text-[#6b5b4d]">{[p.line, p.place].filter(Boolean).join(" · ") || "My artist page"}</p>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-3 gap-2 sm:gap-3">
                {numbers.map(([Icon, n, label, extra]) => (
                  <div key={label} className="rounded-xl bg-[#fdf6ec] px-3 py-3 text-center">
                    <Icon className="mx-auto h-4 w-4" style={{ color: p.theme.deep }} aria-hidden />
                    <p className="mt-1 text-2xl font-bold leading-none text-pf-3e1815">{n.toLocaleString("en-IN")}</p>
                    <p className="mt-1 text-[11px] font-semibold text-[#8a7560] sm:text-xs">{label}</p>
                    {extra && <p className="mt-1 inline-block rounded-full bg-[#16a34a] px-2 py-0.5 text-[10.5px] font-bold text-white">{extra}</p>}
                  </div>
                ))}
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                <a href={`/artists/${p.id}`} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-9 items-center gap-1.5 rounded-full px-4 text-xs font-bold shadow-sm transition hover:-translate-y-0.5" style={{ background: p.theme.accent, color: p.theme.on }}>
                  {"View my page"} <ArrowUpRight className="h-3.5 w-3.5" aria-hidden />
                </a>
                <button type="button" onClick={p.onEdit} className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-pf-e0b94f/70 px-4 text-xs font-bold text-pf-6b1f1f transition-colors hover:bg-pf-fff1d8">
                  <PenLine className="h-3.5 w-3.5" aria-hidden /> {"Edit my page"}
                </button>
                <button type="button" onClick={onBookings} className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-pf-e0b94f/70 px-4 text-xs font-bold text-pf-6b1f1f transition-colors hover:bg-pf-fff1d8">
                  <Inbox className="h-3.5 w-3.5" aria-hidden /> {"Booking requests"}
                </button>
              </div>
            </div>
          </section>
        );
      })}
    </div>
  );
}
