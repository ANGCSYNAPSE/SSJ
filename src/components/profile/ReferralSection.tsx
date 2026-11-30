"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, BadgeCheck, Check, Copy, Gift, Loader2, MapPin, Share2, Star, UserPlus, Users } from "lucide-react";
import { Mandala } from "@/components/seva/DharmaIcons";
import Ornament from "@/components/ui/Ornament";
import { ApiError, referralApi, type ReferralSummary, type ReferredPerson } from "@/lib/api";
import { ACCOUNT_CHANGED } from "@/components/notifications/NotificationBell";
import { siteOrigin } from "@/lib/constants";

const KIND: Record<string, string> = { artist: "Artist", dancer: "Dancer", musician: "Musician", temple: "Temple", dharamshala: "Dharamshala", mandal: "Mandal" };

const day = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("");

/** My code, points and the people who joined with it; asked again when the account changes (a new referral sends a message). */
export function useReferrals() {
  const [data, setData] = useState<ReferralSummary | null>(null);
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(() => {
    referralApi
      .me()
      .then((next) => {
        setData(next);
        setError(null);
      })
      .catch((err) => setError(err instanceof ApiError && err.status !== 404 ? err.message : "Referrals are not available just now."));
  }, []);
  useEffect(() => {
    load();
    window.addEventListener(ACCOUNT_CHANGED, load);
    return () => window.removeEventListener(ACCOUNT_CHANGED, load);
  }, [load]);
  return { data, error, retry: load };
}

/** The link is built from the address the person is on, so it always opens this site. */
const linkFor = (code: string) => `${siteOrigin()}/signup?ref=${code}`;

function useShare(code: string) {
  const [copied, setCopied] = useState<"code" | "link" | null>(null);
  const flash = (what: "code" | "link") => {
    setCopied(what);
    window.setTimeout(() => setCopied(null), 2000);
  };
  const copy = async (what: "code" | "link") => {
    try {
      await navigator.clipboard.writeText(what === "code" ? code : linkFor(code));
      flash(what);
    } catch {
      /* copying is not allowed here: the code is on the screen to type */
    }
  };
  const share = async () => {
    const url = linkFor(code);
    const text = `Jai Shri Shyam! Join me on Shyam Jagat with my referral code ${code}.`;
    if (!navigator.share) return copy("link");
    try {
      await navigator.share({ title: "Shyam Jagat", text, url });
    } catch {
      /* the person closed the share sheet */
    }
  };
  return { copied, copy, share };
}

/** One person who joined with the code: a small card like their digital card, with nothing private on it. */
function PersonCard({ person }: { person: ReferredPerson }) {
  const kinds = [person.isMember && "Member", person.isVolunteer && "Volunteer", ...person.types.map((t) => KIND[t] ?? t)].filter(Boolean) as string[];
  return (
    <article className="relative flex flex-col overflow-hidden rounded-2xl border border-[#e0b94f]/50 bg-[#fffaf0] shadow-[0_10px_24px_rgba(107,31,31,0.1)] transition-transform hover:-translate-y-1">
      <div className="relative h-14 bg-gradient-to-br from-[#8a2222] to-[#4a0e0e]">
        <Mandala className="pointer-events-none absolute -right-6 -top-8 h-28 w-28 text-[#f6dc8c]/30" />
        <span className="absolute right-3 top-3 rounded-full bg-[#ffd04f] px-2.5 py-0.5 text-[11px] font-extrabold text-[#4a0e0e]">+{person.points}</span>
      </div>
      <div className="-mt-8 flex flex-1 flex-col items-center gap-2 px-4 pb-4 text-center">
        <span className="relative h-16 w-16 rounded-full bg-gradient-to-br from-[#f9e29c] to-[#a8740c] p-[3px] shadow-md">
          {person.photoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={person.photoUrl} alt="" className="h-full w-full rounded-full object-cover" />
          ) : (
            <span className="notranslate flex h-full w-full items-center justify-center rounded-full bg-[#fdf0d5] font-serif text-lg font-bold text-[#7a1f1f]" translate="no">{initials(person.name)}</span>
          )}
        </span>
        <p className="notranslate flex max-w-full items-center gap-1 font-serif text-[17px] font-bold text-[#4a0e0e]" translate="no">
          <span className="truncate">{person.name}</span>
          {person.verified && <BadgeCheck className="h-4 w-4 shrink-0 text-[#b8860b]" aria-label="Verified" />}
        </p>
        <div className="flex flex-wrap justify-center gap-1.5">
          {(kinds.length ? kinds : ["Devotee"]).slice(0, 3).map((k) => (
            <span key={k} className="rounded-full bg-[#8a2222] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">{k}</span>
          ))}
        </div>
        {person.location && (
          <p className="flex max-w-full items-center gap-1 text-xs text-[#6b4f4f]">
            <MapPin className="h-3 w-3 shrink-0 text-[#e47105]" aria-hidden />
            <span className="notranslate truncate" translate="no">{person.location}</span>
          </p>
        )}
        <p className="mt-auto pt-1 text-[11px] text-[#9a7a52]">{"Joined "}{day(person.joinedAt)}</p>
        {person.cardCode && (
          <Link href={`/card/${person.cardCode}`} className="flex items-center gap-1 text-xs font-bold text-[#e47105] hover:underline">
            {"See their card"}
            <ArrowRight className="h-3 w-3" aria-hidden />
          </Link>
        )}
      </div>
    </article>
  );
}

/** The small call on the Profile tab: points so far and the code, with a way to the full list. */
export function ReferralStrip({ onOpen }: { onOpen: () => void }) {
  const { data } = useReferrals();
  const { copied, share } = useShare(data?.code ?? "");
  if (!data) return null;
  return (
    <section className="relative flex flex-wrap items-center gap-x-8 gap-y-4 overflow-hidden rounded-[28px] bg-gradient-to-r from-[#6b1f1f] via-[#8a2a1a] to-[#b24a0c] p-5 text-white shadow-[0_16px_40px_rgba(107,31,31,0.25)] sm:px-8">
      <Mandala className="gs-spin-slow pointer-events-none absolute -right-16 -top-20 h-64 w-64 text-[#ffd66b]/15" />
      <div className="relative">
        <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#ffd66b]">{"Referral points"}</p>
        <p className="font-serif text-4xl font-bold leading-tight">{data.points}</p>
        <p className="text-xs text-white/80">{data.count}{data.count === 1 ? " person joined" : " people joined"}</p>
      </div>
      <div className="relative min-w-0 flex-1">
        <p className="text-sm text-white/90">{`Share your code. You get ${data.pointsPerReferral} points for every person who joins with it.`}</p>
        <p className="notranslate mt-1.5 text-2xl font-extrabold tracking-[0.28em] text-[#ffe08f]" translate="no">{data.code}</p>
      </div>
      <div className="relative flex flex-wrap gap-2.5">
        <button type="button" onClick={share} className="flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-[#6b1f1f] transition-transform hover:-translate-y-0.5">
          {copied === "link" ? <Check className="h-4 w-4" aria-hidden /> : <Share2 className="h-4 w-4" aria-hidden />}
          <span key={String(copied)}>{copied === "link" ? "Link copied" : "Invite"}</span>
        </button>
        <button type="button" onClick={onOpen} className="flex items-center gap-2 rounded-xl border border-white/50 px-4 py-2.5 text-sm font-bold transition-colors hover:bg-white/10">
          {"See who joined"}
          <ArrowRight className="h-4 w-4" aria-hidden />
        </button>
      </div>
    </section>
  );
}

/** The Referrals tab: the code and link, the points, who invited me, and a card for each person who joined with my code. */
export default function ReferralSection() {
  const { data, error, retry } = useReferrals();
  const { copied, copy, share } = useShare(data?.code ?? "");

  if (!data) {
    return error ? (
      <div className="rounded-2xl border border-[#d4af37]/30 bg-white p-8 text-center">
        <p className="text-sm text-[#595656]">{error}</p>
        <button type="button" onClick={retry} className="mt-3 rounded-lg bg-[#e47105] px-5 py-2.5 text-sm font-bold text-white">{"Try again"}</button>
      </div>
    ) : (
      <div className="flex justify-center py-16"><Loader2 className="h-7 w-7 animate-spin text-[#e47105]" aria-label="Loading" /></div>
    );
  }

  const stats = [
    { icon: Star, label: "Points earned", value: data.points },
    { icon: Users, label: "Joined with my code", value: data.count },
    { icon: Gift, label: "Points per person", value: data.pointsPerReferral },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 className="font-serif text-2xl font-bold text-maroon">{"Refer & earn"}</h2>
        <p className="mt-1 text-sm text-[#595656]">{`Invite your family and friends. When someone finishes registering with your code, you get ${data.pointsPerReferral} points.`}</p>
      </div>

      <section className="relative overflow-hidden rounded-[28px] border border-[#e0b94f]/50 bg-gradient-to-br from-[#6b1f1f] via-[#7a2416] to-[#4a0e0e] p-6 text-center text-white shadow-[0_18px_44px_rgba(107,31,31,0.28)] sm:p-9">
        <Mandala className="gs-spin-slow pointer-events-none absolute -left-24 -top-24 h-80 w-80 text-[#ffd66b]/12" />
        <Mandala petals={12} className="hl-spin-rev pointer-events-none absolute -bottom-24 -right-20 h-72 w-72 text-[#ffd66b]/12" />
        <p className="relative text-[11px] font-bold uppercase tracking-[0.22em] text-[#ffd66b]">{"My referral code"}</p>
        <button type="button" onClick={() => copy("code")} aria-label="Copy my referral code" className="relative mx-auto mt-3 flex items-center gap-3 rounded-2xl border-2 border-dashed border-[#ffd66b]/70 bg-white/10 px-5 py-3 transition-colors hover:bg-white/15 sm:px-8">
          <span className="notranslate text-3xl font-extrabold tracking-[0.24em] text-[#ffe08f] sm:text-4xl" translate="no">{data.code}</span>
          {copied === "code" ? <Check className="h-5 w-5 shrink-0 text-green-300" aria-hidden /> : <Copy className="h-5 w-5 shrink-0 text-white/70" aria-hidden />}
        </button>
        <p className="notranslate relative mt-3 break-all text-xs text-white/70" translate="no">{linkFor(data.code)}</p>
        <div className="relative mt-5 flex flex-wrap justify-center gap-3">
          <button type="button" onClick={share} className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#f47700] to-[#ff9417] px-6 py-3 text-sm font-bold shadow-[0_10px_24px_rgba(244,119,0,0.4)] transition-transform hover:-translate-y-0.5">
            <Share2 className="h-4 w-4" aria-hidden />
            {"Share my invite"}
          </button>
          <button type="button" onClick={() => copy("link")} className="flex items-center gap-2 rounded-xl border border-white/50 px-6 py-3 text-sm font-bold transition-colors hover:bg-white/10">
            {copied === "link" ? <Check className="h-4 w-4" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />}
            <span key={String(copied)}>{copied === "link" ? "Link copied" : "Copy link"}</span>
          </button>
        </div>
      </section>

      <div className="grid grid-cols-3 gap-3">
        {stats.map((s) => (
          <div key={s.label} className="flex flex-col items-center gap-1 rounded-2xl border border-[#d4af37]/30 bg-white px-2 py-4 text-center shadow-sm">
            <s.icon className="h-5 w-5 text-[#e47105]" aria-hidden />
            <p className="text-2xl font-extrabold leading-tight text-maroon">{s.value}</p>
            <p className="text-[11px] leading-snug text-[#6b6b6b]">{s.label}</p>
          </div>
        ))}
      </div>

      {data.invitedBy && (
        <p className="flex items-center gap-2 rounded-2xl border border-[#d4af37]/30 bg-white px-4 py-3 text-sm text-[#3e1815]">
          <UserPlus className="h-4 w-4 shrink-0 text-[#e47105]" aria-hidden />
          <span>
            {"Invited by: "}
            <strong className="notranslate" translate="no">{data.invitedBy.name}</strong>
          </span>
        </p>
      )}

      <section className="rounded-[28px] border border-[#e0b94f]/40 bg-white p-5 shadow-sm sm:p-7">
        <h3 className="font-serif text-xl font-bold text-[#6b1f1f]">{"Who used my code"}</h3>
        <Ornament className="mt-2" />
        {data.people.length === 0 ? (
          <p className="mt-5 rounded-2xl border border-dashed border-[#d4af37]/50 px-4 py-8 text-center text-sm text-[#8a8580]">
            {"No one has joined with your code yet. Share your invite to earn your first points."}
          </p>
        ) : (
          <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {data.people.map((person) => (
              <PersonCard key={person.id} person={person} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
