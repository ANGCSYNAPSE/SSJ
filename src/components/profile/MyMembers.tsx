"use client";

import { useEffect, useState } from "react";
import { ChevronDown, ChevronUp, Crown, Gift, Loader2, MapPin, Star, Users } from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import { useReferrals } from "@/components/profile/ReferralSection";
import { referralApi, type NetworkPerson } from "@/lib/api";
import { displayPersonName, asWritten, shortDate, useCopy, useHindiWords } from "@/lib/hindi";
import { cn } from "@/lib/utils";

/** How many cards a branch shows at first. */
const STEP = 12;

const EN = {
  title: "My Members",
  text: "Everyone who joined through you, drawn as a family tree: you at the top, the people you invited below you, and the people they invited below them. Press “Show” on a card to open the people below it.",
  me: "Me",
  main: "Main account",
  points: (n: number) => `${n.toLocaleString("en-IN")} points`,
  below: (d: number, n: number) => (n > d ? `${d} invited · ${n} in network` : `${d} invited`),
  show: (n: number) => `Show ${n}`,
  hide: "Hide",
  more: (n: number) => `+${n} more`,
  joined: "Joined",
  direct: "Joined directly",
  empty: "Nobody has joined through you yet. Share your referral code: when someone registers with it, they appear here under you.",
  share: "Share my code",
  loading: "Loading",
  failed: "Could not load this. Please try again.",
  totals: (d: number, n: number) => `${d} invited by me · ${n} in my whole network`,
  scroll: "Swipe sideways to see the whole tree.",
};

const HI: typeof EN = {
  title: "मेरे सदस्य",
  text: "आपके द्वारा जुड़े सभी लोग, परिवार-वृक्ष की तरह: सबसे ऊपर आप, आपके नीचे वे लोग जिन्हें आपने बुलाया, और उनके नीचे वे जिन्हें उन्होंने बुलाया। किसी कार्ड पर “देखें” दबाकर उसके नीचे के लोग खोलें।",
  me: "मैं",
  main: "मुख्य खाता",
  points: (n) => `${n.toLocaleString("hi-IN")} अंक`,
  below: (d, n) => (n > d ? `${d} को बुलाया · नेटवर्क में ${n}` : `${d} को बुलाया`),
  show: (n) => `${n} देखें`,
  hide: "छिपाएँ",
  more: (n) => `+${n} और`,
  joined: "जुड़े",
  direct: "सीधे जुड़े",
  empty: "अभी तक आपके द्वारा कोई नहीं जुड़ा है। अपना रेफ़रल कोड साझा करें: जो भी इससे पंजीकरण करेगा, वह यहाँ आपके नीचे दिखेगा।",
  share: "मेरा कोड साझा करें",
  loading: "खुल रहा है",
  failed: "यह खुल नहीं सका। कृपया फिर प्रयास करें।",
  totals: (d, n) => `मेरे बुलाए ${d} · मेरे पूरे नेटवर्क में ${n}`,
  scroll: "पूरा वृक्ष देखने के लिए दाएँ-बाएँ खिसकाएँ।",
};

const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("");

/**
 * "My Members": the person's own referral network as a tree, with their card at the top and lines down to everyone below
 * them. Only their own network: nobody ever sees who is above them.
 */
export default function MyMembers({ onShare }: { onShare: () => void }) {
  const { t, hindi } = useCopy(EN, HI);
  const { user } = useAuth();
  const { data, failed } = useReferrals();

  if (failed) return <p className="rounded-2xl bg-[#fff1ee] px-4 py-3 text-sm text-[#8b1d12]">{t.failed}</p>;
  if (!data || !user)
    return (
      <div className="flex justify-center py-16">
        <Loader2 className="h-7 w-7 animate-spin text-[#e47105]" aria-label={t.loading} />
      </div>
    );

  const direct = data.levels?.[0] ?? data.count;
  const network = data.network ?? data.count;
  const me: NetworkPerson = {
    id: user.id,
    name: user.fullName,
    photoUrl: null,
    location: null,
    isMember: Boolean(user.isMember),
    verified: user.isVerified,
    joinedAt: user.createdAt,
    direct,
    network,
    points: data.points,
  };

  return (
    <section {...asWritten(hindi, "rounded-[28px] border border-[#e0b94f]/40 bg-white p-5 shadow-sm sm:p-7")}>
      <h2 className="flex items-center gap-2 font-serif text-2xl font-bold text-[#6b1f1f]">
        <Users className="h-6 w-6 text-[#e47105]" aria-hidden />
        {t.title}
      </h2>
      <p className="mt-1 text-sm text-[#6b6b6b]">{t.text}</p>
      <p className="mt-3 text-sm font-semibold text-[#6b4f4f]">{t.totals(direct, network)}</p>

      {direct === 0 ? (
        <div className="mt-5 flex flex-col items-center gap-4">
          <div className="org-tree">
            <ul>
              <li>
                <Card person={me} self isMain={data.isMain} />
              </li>
            </ul>
          </div>
          <p className="max-w-md rounded-2xl border border-dashed border-[#d4af37]/50 px-4 py-5 text-center text-sm text-[#8a8580]">{t.empty}</p>
          <button
            type="button"
            onClick={onShare}
            className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#f47700] to-[#ff9417] px-5 py-2.5 text-sm font-bold text-white shadow"
          >
            <Gift className="h-4 w-4" aria-hidden />
            {t.share}
          </button>
        </div>
      ) : (
        <>
          <p className="mt-1 text-xs text-[#9a7a52] sm:hidden">{t.scroll}</p>
          <div className="-mx-5 mt-5 overflow-x-auto px-5 pb-4 sm:-mx-7 sm:px-7">
            <div className="org-tree mx-auto w-max min-w-full">
              <ul>
                <Node person={me} self isMain={data.isMain} startOpen />
              </ul>
            </div>
          </div>
        </>
      )}
    </section>
  );
}

function Node({ person, self = false, isMain = false, startOpen = false }: { person: NetworkPerson; self?: boolean; isMain?: boolean; startOpen?: boolean }) {
  const [open, setOpen] = useState(startOpen && person.direct > 0);
  return (
    <li>
      <Card person={person} self={self} isMain={isMain} open={open} onToggle={person.direct > 0 ? () => setOpen((v) => !v) : undefined} />
      {open && <Children parent={self ? undefined : person.id} />}
    </li>
  );
}

/** The people one card brought in (none = mine), a few at a time. The server refuses anyone outside my own network. */
function Children({ parent }: { parent?: string }) {
  const { t } = useCopy(EN, HI);
  const [people, setPeople] = useState<NetworkPerson[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [shown, setShown] = useState(STEP);

  useEffect(() => {
    let cancelled = false;
    referralApi
      .tree(parent)
      .then((rows) => !cancelled && setPeople(rows))
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
    };
  }, [parent]);

  if (failed || !people)
    return (
      <ul>
        <li>
          {failed ? (
            <p className="text-sm text-[#8b1d12]">{t.failed}</p>
          ) : (
            <p className="flex items-center gap-2 py-2 text-sm text-[#8a8580]">
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
              {t.loading}
            </p>
          )}
        </li>
      </ul>
    );
  if (!people.length) return null;
  const rest = people.length - shown;
  return (
    <ul>
      {people.slice(0, shown).map((p) => (
        <Node key={p.id} person={p} />
      ))}
      {rest > 0 && (
        <li>
          <button
            type="button"
            onClick={() => setShown((n) => n + STEP)}
            className="flex h-[120px] w-[140px] items-center justify-center rounded-2xl border-2 border-dashed border-[#e0b94f] bg-[#fffaf0] text-sm font-bold text-[#e47105] hover:bg-[#fff1d8]"
          >
            {t.more(rest)}
          </button>
        </li>
      )}
    </ul>
  );
}

function Card({ person, self = false, isMain = false, open = false, onToggle }: { person: NetworkPerson; self?: boolean; isMain?: boolean; open?: boolean; onToggle?: () => void }) {
  const { t, hindi } = useCopy(EN, HI);
  const say = useHindiWords([person.location], hindi);
  return (
    <div
      className={cn(
        "relative flex w-[150px] flex-col items-center gap-1 rounded-2xl border px-2.5 pb-2.5 pt-3.5 text-center shadow-sm sm:w-[176px]",
        self ? "border-2 border-[#7a1f1f] bg-gradient-to-b from-[#fff6dc] to-white" : "border-[#e0b94f]/50 bg-[#fffdf8]",
      )}
    >
      {self && (
        <span className="absolute -top-2.5 flex items-center gap-1 rounded-full bg-[#7a1f1f] px-2.5 py-0.5 text-[10px] font-bold text-[#ffe9b0]">
          {isMain && <Crown className="h-3 w-3" aria-hidden />}
          {isMain ? t.main : t.me}
        </span>
      )}
      {person.photoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={person.photoUrl} alt="" loading="lazy" className="h-12 w-12 rounded-full object-cover ring-2 ring-[#f0dcae]" />
      ) : (
        <span className="notranslate flex h-12 w-12 items-center justify-center rounded-full bg-[#fdf0d5] font-serif text-lg font-bold text-[#7a1f1f] ring-2 ring-[#f0dcae]" translate="no">
          {initials(displayPersonName(person.name, hindi))}
        </span>
      )}
      <p key={displayPersonName(person.name, hindi)} className="notranslate w-full truncate text-sm font-bold text-[#4a0e0e]" translate="no" title={displayPersonName(person.name, hindi)}>
        {displayPersonName(person.name, hindi)}
      </p>
      {person.location && (
        <p className="flex w-full items-center justify-center gap-1 text-[11px] text-[#6b4f4f]">
          <MapPin className="h-3 w-3 shrink-0 text-[#e47105]" aria-hidden />
          <span key={say(person.location)} className="notranslate truncate" translate="no">
            {say(person.location)}
          </span>
        </p>
      )}
      {person.points !== undefined && (
        <p className="flex items-center gap-1 text-xs font-extrabold text-[#7a1f1f]">
          <Star className="h-3 w-3 fill-[#e0b94f] text-[#e0b94f]" aria-hidden />
          {t.points(person.points)}
        </p>
      )}
      <p className="text-[11px] text-[#9a7a52]">{t.below(person.direct, person.network)}</p>
      {!self && (
        <p className="text-[10px] text-[#b09a7a]">
          {person.viaCode === false ? t.direct : `${t.joined} ${shortDate(person.joinedAt, hindi)}`}
        </p>
      )}
      {onToggle && (
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={open}
          className="mt-1 flex items-center gap-1 rounded-full bg-[#fff1d8] px-3 py-0.5 text-[11px] font-bold text-[#e47105] hover:bg-[#ffe6b8]"
        >
          {open ? <ChevronUp className="h-3 w-3" aria-hidden /> : <ChevronDown className="h-3 w-3" aria-hidden />}
          {open ? t.hide : t.show(person.direct)}
        </button>
      )}
    </div>
  );
}
