"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, PartyPopper, X } from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import { ACCOUNT_CHANGED } from "@/components/notifications/NotificationBell";
import RankMedal from "@/components/ranks/RankMedal";
import { useHindi } from "@/lib/hindi";
import { forgetMyRank, markRankSeen, metalOf, rankName, rankTagline, refreshMyRank, useMyRank, type MyRank } from "@/lib/ranks";

/** Looks again at most this often when moving between pages (news also arrives with the notification check). */
const RECHECK_MS = 30_000;

const PIECES = Array.from({ length: 18 }, (_, i) => ({
  left: (i * 37) % 100,
  delay: (i % 6) * 0.22,
  duration: 2.2 + ((i * 7) % 10) / 10,
  size: 5 + (i % 3) * 2,
  round: i % 3 === 0,
}));

/**
 * When someone reaches a new rank, this congratulates them once, wherever they are on the site: the medal, the rank, how many
 * people it took, the points it brought and what comes next. Closing it (or opening the rank) marks it seen.
 */
export default function RankCelebration() {
  const { user } = useAuth();
  const signedIn = Boolean(user) && user?.access !== "volunteer";
  const my = useMyRank(signedIn);
  const pathname = usePathname();
  const last = useRef(0);
  const hindi = useHindi();

  // signed out: forget the last person's rank
  useEffect(() => {
    if (!user) forgetMyRank();
  }, [user]);

  // look again on moving between pages (not too often), and whenever the notification check brings news
  useEffect(() => {
    if (!signedIn || Date.now() - last.current < RECHECK_MS) return;
    last.current = Date.now();
    void refreshMyRank();
  }, [pathname, signedIn]);
  useEffect(() => {
    if (!signedIn) return;
    const again = () => {
      last.current = Date.now();
      void refreshMyRank();
    };
    window.addEventListener(ACCOUNT_CHANGED, again);
    return () => window.removeEventListener(ACCOUNT_CHANGED, again);
  }, [signedIn]);

  const news = my?.news ?? null;
  useEffect(() => {
    if (!news) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && void markRankSeen();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [news]);

  if (!news || !my) return null;
  return <RankDialog my={my} hindi={hindi} onClose={() => void markRankSeen()} />;
}

/** The celebration itself, for the news in `my`. */
export function RankDialog({ my, hindi, onClose: close }: { my: MyRank; hindi: boolean; onClose: () => void }) {
  const news = my.news;
  const metal = metalOf(news?.tier);
  if (!news || !metal) return null;
  const name = rankName(news, hindi);

  return (
    <div className="rank-motion fixed inset-0 z-[95] flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm" onClick={close}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`New rank: ${news.name}`}
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-[380px] overflow-hidden rounded-[30px] bg-white text-center shadow-2xl animate-[rankRise_320ms_ease-out]"
        style={{ boxShadow: `0 0 0 3px ${metal.mid}, 0 30px 60px -12px rgba(0,0,0,0.45)` }}
      >
        {/* the medal, in light */}
        <div className="relative flex h-[230px] items-center justify-center overflow-hidden" style={{ background: `radial-gradient(circle at 50% 45%, ${metal.hi}, ${metal.mid} 55%, ${metal.lo})` }}>
          <span
            aria-hidden
            className="absolute left-1/2 top-1/2 h-[560px] w-[560px] -translate-x-1/2 -translate-y-1/2 animate-[rankRays_18s_linear_infinite] opacity-35"
            style={{ background: "repeating-conic-gradient(from 0deg, rgba(255,255,255,0.9) 0deg 7deg, transparent 7deg 22deg)" }}
          />
          {PIECES.map((p, i) => (
            <span
              key={i}
              aria-hidden
              className={p.round ? "absolute top-0 rounded-full" : "absolute top-0 rounded-[2px]"}
              style={{
                left: `${p.left}%`,
                width: p.size,
                height: p.round ? p.size : p.size * 1.8,
                background: i % 2 ? "#fff6d6" : metal.hi,
                animation: `rankFall ${p.duration}s ${p.delay}s ease-in infinite`,
              }}
            />
          ))}
          <span className="relative animate-[rankPop_700ms_cubic-bezier(.2,.9,.3,1.2)_both]">
            <RankMedal rank={news} size={138} className="drop-shadow-[0_10px_18px_rgba(0,0,0,0.35)]" />
          </span>
          <button type="button" onClick={close} aria-label="Close" className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full bg-black/20 text-white transition hover:bg-black/30">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex flex-col items-center gap-2 px-6 pb-6 pt-5">
          <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.18em]" style={{ color: metal.lo }}>
            <PartyPopper className="h-4 w-4" aria-hidden />
            {hindi ? "बधाई हो!" : "Congratulations!"}
          </p>
          <h2 className="font-serif text-[26px] font-bold leading-tight text-[#3e1815]">
            {hindi ? "आप अब " : "You are now "}
            <span translate="no" className="notranslate" style={{ color: metal.lo }}>
              {name}
            </span>
            {hindi ? " हैं" : ""}
          </h2>
          {rankTagline(news, hindi) && (
            <p className="-mt-1 text-sm font-semibold" style={{ color: metal.accent }}>
              {rankTagline(news, hindi)}
            </p>
          )}
          <p className="text-sm text-[#6b6b6b]">
            {hindi
              ? `${my.size.toLocaleString("en-IN")} लोग आपके परिवार से जुड़ चुके हैं।`
              : `${my.size.toLocaleString("en-IN")} ${my.size === 1 ? "person has" : "people have"} joined your family.`}
            {news.steps > 1 ? (hindi ? ` आपने एक साथ ${news.steps} रैंक पार कीं!` : ` You climbed ${news.steps} ranks at once!`) : ""}
          </p>
          {news.points > 0 && (
            <p className="rounded-full px-4 py-1.5 text-sm font-bold" style={{ background: metal.wash, color: metal.lo }}>
              {hindi ? `+${news.points} अंक आपके खाते में जुड़े` : `+${news.points} points added to your wallet`}
            </p>
          )}
          {news.benefits && <p className="text-sm text-[#4b3b36]">{news.benefits}</p>}
          {my.next && (
            <p className="text-xs text-[#8c8c8c]">
              {hindi ? `अगली रैंक: ${rankName(my.next, true)}, ${my.next.needed} और लोग` : `Next: ${my.next.name}, ${my.next.needed} more ${my.next.needed === 1 ? "person" : "people"}`}
            </p>
          )}
          <div className="mt-3 flex w-full gap-2">
            <button type="button" onClick={close} className="flex-1 rounded-xl border border-[#e8d7bf] py-3 text-sm font-bold text-[#6b1f1f] transition hover:border-primary">
              {hindi ? "जय श्री श्याम" : "Jai Shri Shyam"}
            </button>
            <Link
              href="/profile#rank"
              onClick={close}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-xl py-3 text-sm font-bold text-white shadow-lg transition hover:brightness-105"
              style={{ background: `linear-gradient(to right, ${metal.lo}, ${metal.mid})` }}
            >
              {hindi ? "मेरी रैंक" : "See my rank"}
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
