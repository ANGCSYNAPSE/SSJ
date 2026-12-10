"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Award, ChevronRight, Loader2, MapPin, Network, Sparkles, UserPlus, Users } from "lucide-react";
import AvatarStack from "@/components/ui/AvatarStack";
import { referralApi, type NetworkPerson, type PointsEntry, type ReferralMilestone, type ReferralSummary } from "@/lib/api";
import { METALS, RANK_TIERS, metalOf, rankName, useMyRank, type Rank, type RankTier } from "@/lib/ranks";
import RankMedal, { rankRing } from "@/components/ranks/RankMedal";
import { asWritten, shortDate, useCopy, useHindiWords } from "@/lib/hindi";
import { cn } from "@/lib/utils";

const EN = {
  network: "My network",
  networkText: "Everyone who joined through you: the people you invited, the people they invited, and so on.",
  level: (n: number) => (n === 1 ? "Invited by me" : `Level ${n}`),
  levelHint: (n: number) => (n === 1 ? "" : `${n - 1} ${n === 2 ? "step" : "steps"} below`),
  earns: (p: number) => `${p} points each`,
  empty: "Your network is empty. When someone joins with your code, they appear here.",
  direct: (n: number) => (n === 1 ? "1 invited" : `${n} invited`),
  inNetwork: (n: number) => `${n} in their network`,
  open: "Show who they invited",
  me: "Me",
  you: "You",
  mainAccount: "Main Account",
  invitedCount: (n: number) => `${n.toLocaleString("en-IN")} invited`,
  networkCount: (n: number) => `${n.toLocaleString("en-IN")} in network`,
  refs: (n: number) => (n === 0 ? "No referrals yet" : `${n} ${n === 1 ? "referral" : "referrals"}`),
  back: "Back",
  noneBelow: "No one has joined with their code yet.",
  all: (n: number) => `Show all ${n}`,
  fewer: "Show fewer",
  panTree: "Drag or swipe to see more of the tree",
  close: "Hide",
  loading: "Loading",
  failed: "Could not load this. Please try again.",
  milestones: "Milestones",
  milestonesText: (basis: "network" | "direct"): string =>
    basis === "direct" ? "Reached as more people join with your own code." : "Reached as your whole network grows.",
  reached: "Reached",
  of: (n: number, t: number) => `${n} of ${t}`,
  people: "people",
  bonus: (p: number) => `+${p} points`,
  history: "Points history",
  historyEmpty: "No points yet.",
  more: "Show more",
  kind: {
    welcome: "Welcome bonus",
    bonus: "Joining bonus",
    referral: "Referral reward",
    milestone: "Rank reward",
    adjustment: "Added by the team",
    seva: "Seva reward",
    network: "Referral reward",
    promotion: "Promotional reward",
    redemption: "Used for a discount",
    refund: "Points returned",
  } as Record<PointsEntry["kind"], string>,
  /** A referral from further down: someone joined through a person you invited (or someone they invited). */
  networkReward: "Network reward",
  /** One plain line under each entry: what it was for. */
  why: {
    direct: (name: string) => `${name} joined with your referral code`,
    deeper: (name: string) => `${name} joined your network`,
    joined: (name: string) => `${name} joined Shyam Jagat Foundation`,
    welcome: "For joining Shyam Jagat Foundation",
    bonus: "For joining with a referral code",
    redemption: "Spent as a discount on a payment",
    refund: "Given back to your wallet",
  },
  reversed: "Taken back",
  reserved: "Held for a payment in progress",
  released: "Payment did not go through: the points stayed yours",
  notCounted: "No longer counted: the person left",
  levelTag: (n: number) => `Level ${n}`,
  myRank: "My rank",
  ranksText: (basis: "network" | "direct"): string =>
    basis === "direct"
      ? "Every metal has three steps: 3, then 2, then 1. You climb as more people join with your own code."
      : "Every metal has three steps: 3, then 2, then 1. You climb as your whole network grows.",
  noRank: "No rank yet. When the first person joins with your code, you become Bronze 3.",
  toNext: (n: number, name: string) => `${n} more ${n === 1 ? "person" : "people"} to ${name}`,
  top: "You have reached the highest rank. Jai Shri Shyam!",
  inYourNetwork: (n: number) => `${n.toLocaleString("en-IN")} ${n === 1 ? "person" : "people"} counted`,
  from: (n: number) => `from ${n.toLocaleString("en-IN")}`,
  earlier: "Earlier milestones",
};

const HI: typeof EN = {
  network: "मेरा नेटवर्क",
  networkText: "आपके द्वारा जुड़े सभी लोग: जिन्हें आपने बुलाया, जिन्हें उन्होंने बुलाया, और आगे भी।",
  level: (n) => (n === 1 ? "मेरे बुलाए हुए" : `स्तर ${n}`),
  levelHint: (n) => (n === 1 ? "" : `${n - 1} स्तर नीचे`),
  earns: (p) => `प्रत्येक पर ${p} अंक`,
  empty: "आपका नेटवर्क अभी खाली है। जब कोई आपके कोड से जुड़ेगा, वह यहाँ दिखेगा।",
  direct: (n) => `${n} को बुलाया`,
  inNetwork: (n) => `उनके नेटवर्क में ${n}`,
  open: "देखें उन्होंने किसे बुलाया",
  me: "मैं",
  you: "आप",
  mainAccount: "मुख्य खाता",
  invitedCount: (n) => `${n.toLocaleString("en-IN")} बुलाए`,
  networkCount: (n) => `नेटवर्क में ${n.toLocaleString("en-IN")}`,
  refs: (n) => (n === 0 ? "अभी कोई रेफ़रल नहीं" : `${n} रेफ़रल`),
  back: "वापस",
  noneBelow: "अभी तक कोई उनके कोड से नहीं जुड़ा।",
  all: (n) => `सभी ${n} देखें`,
  fewer: "कम दिखाएँ",
  panTree: "पूरा नेटवर्क देखने के लिए दाएँ या बाएँ खिसकाएँ",
  close: "छिपाएँ",
  loading: "खुल रहा है",
  failed: "यह खुल नहीं सका। कृपया फिर प्रयास करें।",
  milestones: "उपलब्धियाँ",
  milestonesText: (basis) => (basis === "direct" ? "आपके अपने कोड से अधिक लोगों के जुड़ने पर मिलती हैं।" : "आपका पूरा नेटवर्क बढ़ने पर मिलती हैं।"),
  reached: "प्राप्त",
  of: (n, t) => `${t} में से ${n}`,
  people: "लोग",
  bonus: (p) => `+${p} अंक`,
  history: "अंकों का विवरण",
  historyEmpty: "अभी कोई अंक नहीं।",
  more: "और देखें",
  kind: {
    welcome: "स्वागत बोनस",
    bonus: "जुड़ने का बोनस",
    referral: "रेफ़रल इनाम",
    milestone: "रैंक इनाम",
    adjustment: "टीम द्वारा जोड़े गए",
    seva: "सेवा इनाम",
    network: "रेफ़रल इनाम",
    promotion: "प्रमोशनल इनाम",
    redemption: "छूट में उपयोग",
    refund: "अंक वापस",
  },
  networkReward: "नेटवर्क इनाम",
  why: {
    direct: (name) => `${name} आपके रेफ़रल कोड से जुड़े`,
    deeper: (name) => `${name} आपके नेटवर्क में जुड़े`,
    joined: (name) => `${name} श्याम जगत फाउंडेशन से जुड़े`,
    welcome: "श्याम जगत फाउंडेशन से जुड़ने पर",
    bonus: "रेफ़रल कोड से जुड़ने पर",
    redemption: "भुगतान पर छूट में उपयोग",
    refund: "आपके वॉलेट में वापस",
  },
  reversed: "वापस लिए गए",
  reserved: "चल रहे भुगतान के लिए रोके गए",
  released: "भुगतान नहीं हुआ: पॉइंट्स आपके ही रहे",
  notCounted: "अब नहीं गिने जाते: व्यक्ति ने खाता छोड़ दिया",
  levelTag: (n) => `स्तर ${n}`,
  myRank: "मेरी रैंक",
  ranksText: (basis) =>
    basis === "direct"
      ? "हर धातु के तीन चरण हैं: 3, फिर 2, फिर 1। आपके अपने कोड से अधिक लोग जुड़ने पर आप आगे बढ़ते हैं।"
      : "हर धातु के तीन चरण हैं: 3, फिर 2, फिर 1। आपका पूरा नेटवर्क बढ़ने पर आप आगे बढ़ते हैं।",
  noRank: "अभी कोई रैंक नहीं। जब पहला व्यक्ति आपके कोड से जुड़ेगा, आप कांस्य 3 बनेंगे।",
  toNext: (n, name) => `${name} तक ${n} और लोग`,
  top: "आप सबसे ऊँची रैंक पर पहुँच गए हैं। जय श्री श्याम!",
  inYourNetwork: (n) => `${n.toLocaleString("en-IN")} लोग गिने गए`,
  from: (n) => `${n.toLocaleString("en-IN")} से`,
  earlier: "पहले की उपलब्धियाँ",
};

/** The milestone names the system starts with ("Level 3") read in Hindi too; names the team writes stay as written. */
const milestoneName = (name: string, hindi: boolean) => (hindi ? name.replace(/^Level (\d+)$/, "स्तर $1") : name);

const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("");

/** How many are at each level below me, and what each level pays. */
export function NetworkLevels({ data, me }: { data: ReferralSummary; me: Omit<NetworkMe, "direct" | "network"> }) {
  const { t, hindi } = useCopy(EN, HI);
  const levels = data.levels ?? [];
  const pays = (level: number) => {
    const rules = data.rules;
    if (!rules) return null;
    return level <= rules.levelPoints.length ? rules.levelPoints[level - 1] : rules.deeperPoints;
  };
  return (
    <section {...asWritten(hindi, "rounded-[28px] border border-[#e0b94f]/40 bg-white p-5 shadow-sm sm:p-7")}>
      <h3 className="flex items-center gap-2 font-serif text-xl font-bold text-[#6b1f1f]">
        <Network className="h-5 w-5 text-[#e47105]" aria-hidden />
        {t.network}
        {!me.main && <span className="ml-auto rounded-full bg-[#fff1d8] px-3 py-0.5 font-sans text-sm font-extrabold text-[#e47105]">{data.network ?? 0}</span>}
      </h3>
      <p className="mt-1 text-sm text-[#6b6b6b]">{t.networkText}</p>
      {/* the main account has everyone below it: no level counts for it */}
      {!me.main && levels.length > 0 && (
        <div className="mt-5 flex gap-3 overflow-x-auto pb-1">
          {levels.map((n, i) => {
            const p = pays(i + 1);
            return (
              <div key={i} className="flex min-w-[118px] flex-col gap-0.5 rounded-2xl border border-[#d4af37]/30 bg-[#fffaf0] px-4 py-3">
                <span className="text-[11px] font-bold text-[#9a7a52]">{t.level(i + 1)}</span>
                <span className="text-2xl font-extrabold text-maroon">{n}</span>
                {p ? <span className="text-[10px] text-[#9a7a52]">{t.earns(p)}</span> : <span className="text-[10px] text-[#c9b48f]">{t.levelHint(i + 1)}</span>}
              </div>
            );
          })}
        </div>
      )}
      <div className="mt-5">
        <NetworkTree me={{ ...me, direct: data.levels?.[0] ?? 0, network: data.network ?? 0 }} />
      </div>
    </section>
  );
}

/** How many people fit side by side in the tree; the rest go on further rows, joined to the top by one trunk. */
function useColumns(box: React.RefObject<HTMLDivElement | null>) {
  const [cols, setCols] = useState(4);
  const [compact, setCompact] = useState(false);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const measure = () => {
      const mobile = window.matchMedia("(max-width: 639px)").matches;
      setCompact(mobile);
      const padding = mobile ? 16 : 32;
      const nodeWidth = mobile ? 148 : 184;
      setCols(Math.max(4, Math.floor((el.clientWidth - padding) / nodeWidth)));
    };
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    return () => watch.disconnect();
  }, [box]);
  return { cols, compact };
}

function Face({ name, photoUrl, size, className }: { name: string; photoUrl: string | null; size: number; className?: string }) {
  return photoUrl ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={photoUrl} alt="" className={cn("shrink-0 rounded-full object-cover", className)} style={{ width: size, height: size }} />
  ) : (
    <span
      className={cn("notranslate flex shrink-0 items-center justify-center rounded-full bg-[#fdf0d5] font-serif font-bold text-[#7a1f1f]", className)}
      style={{ width: size, height: size, fontSize: size * 0.36 }}
      translate="no"
    >
      {initials(name)}
    </span>
  );
}

/**
 * My network as a tree, like the Teams tree: me (or the person I opened) at the top, and below, joined by lines, the people
 * they invited. Opening a person makes them the top, so I can go down my network a step at a time, and back up by the path.
 * Only my own network: the server refuses anyone else's.
 */
/** Who "me" is at the top of my own tree. */
export interface NetworkMe {
  name: string;
  photoUrl: string | null;
  /** The foundation's main account (everyone joins under it). */
  main?: boolean;
  direct: number;
  network: number;
}

/**
 * The card at the top of the tree, framed in a gold-to-saffron-to-maroon border: a sunrise band (deep maroon into saffron and
 * gold, with a soft glow and a fine gold pattern), the photo set into it with a gold ring,
 * the name, and small counts: the main account shows only how many are in its network.
 */
function TopCard({ name, photoUrl, label, location, direct, network, rank, onBack, main = false }: { name: string; photoUrl: string | null; label: string | null; location: string | null; direct: number; network: number; rank: Rank | null; onBack?: () => void; main?: boolean }) {
  const { t } = useCopy(EN, HI);
  const ring = rankRing(rank);
  const total = Math.max(network, direct);
  return (
    <div className="relative z-10 w-full max-w-[216px] sm:max-w-[300px] rounded-[28px] bg-gradient-to-br from-[#ffd66b] via-[#e87722] to-[#7d2412] p-[2px] shadow-[0_24px_48px_-16px_rgba(125,36,18,0.45)]">
      <div className="overflow-hidden rounded-[26px] bg-gradient-to-b from-white to-[#fff8ee] text-center">
        <div className="relative h-14 sm:h-[78px]" style={{ background: "linear-gradient(118deg,#3e0d0d 0%,#7d2412 38%,#c8530e 72%,#f2a63b 100%)" }}>
          <span aria-hidden className="absolute inset-0 opacity-[0.18] [background-image:radial-gradient(circle_at_1px_1px,#ffe9b0_1px,transparent_0)] [background-size:13px_13px]" />
          <span aria-hidden className="absolute -top-10 left-1/2 h-28 w-48 -translate-x-1/2 rounded-full bg-[#ffd66b]/30 blur-2xl" />
          <span aria-hidden className="absolute inset-x-6 bottom-0 h-px bg-gradient-to-r from-transparent via-[#ffe9b0] to-transparent" />
          {onBack && (
            <button type="button" onClick={onBack} className="absolute left-3 top-3 flex items-center gap-1 rounded-full border border-white/25 bg-white/15 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur-sm transition hover:bg-white/25">
              <ChevronRight className="h-3.5 w-3.5 rotate-180" aria-hidden />
              {t.back}
            </button>
          )}
          {label && (
            <span className="absolute right-3 top-3 flex items-center gap-1 rounded-full border border-white/30 bg-white/15 px-2.5 py-0.5 text-[9.5px] font-extrabold uppercase tracking-[0.16em] text-[#fff3cf] backdrop-blur-sm">
              <Sparkles className="h-3 w-3 text-[#ffd66b]" aria-hidden />
              {label}
            </span>
          )}
        </div>
        <div className="-mt-6 flex flex-col items-center px-2 pb-3 sm:-mt-10 sm:px-5 sm:pb-4">
          <span className="relative rounded-full p-[3px] shadow-[0_12px_24px_rgba(125,36,18,0.3)]" style={{ background: ring ?? "conic-gradient(from 200deg,#ffe08a,#e0b94f,#e87722,#ffe08a)" }}>
            <span className="block rounded-full bg-white p-[2px]">
              <Face name={name} photoUrl={photoUrl} size={72} className="!size-11 sm:!size-[72px]" />
            </span>
          </span>
          <span className="notranslate mt-2.5 line-clamp-2 font-serif text-sm font-bold sm:text-[19px] leading-tight text-[#3e1815]" translate="no">
            {name}
          </span>
          {location && (
            <span className="mt-0.5 flex items-center gap-1 text-[11px] text-[#6b4f4f]">
              <MapPin className="h-3 w-3 text-[#e47105]" aria-hidden />
              <span className="notranslate truncate" translate="no">{location}</span>
            </span>
          )}
          {/* small counts: the main account has everyone below it, so only its total */}
          <span className="mt-3 flex flex-wrap items-center justify-center gap-1.5">
            {!main && (
              <span className="flex items-center gap-1 rounded-full bg-[#f8e9e4] px-2.5 py-1 text-[11px] font-bold text-[#7d2412]">
                <UserPlus className="h-3 w-3" aria-hidden />
                {t.invitedCount(direct)}
              </span>
            )}
            <span className="flex items-center gap-1 rounded-full bg-gradient-to-r from-[#fff1dc] to-[#ffe4c2] px-2.5 py-1 text-[11px] font-bold text-[#b14a08] ring-1 ring-[#f2c98a]">
              <Users className="h-3 w-3" aria-hidden />
              {t.networkCount(total)}
            </span>
          </span>
        </div>
      </div>
    </div>
  );
}

function NetworkTree({ me }: { me: NetworkMe }) {
  const rank = useMyRank(true)?.rank ?? null;
  const { t, hindi } = useCopy(EN, HI);
  const [trail, setTrail] = useState<NetworkPerson[]>([]);
  const [people, setPeople] = useState<NetworkPerson[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const tree = useRef<HTMLUListElement>(null);
  const drag = useRef<{ id: number; x: number; scroll: number; moved: boolean } | null>(null);
  const blockClick = useRef(false);
  const [canPan, setCanPan] = useState(false);
  const { cols, compact } = useColumns(box);
  const top = trail[trail.length - 1];
  const say = useHindiWords([me.name, top?.name, top?.location, ...(people ?? []).flatMap((p) => [p.name, p.location])], hindi);

  useEffect(() => {
    let cancelled = false;
    setPeople(null);
    setFailed(false);
    setShowAll(false);
    referralApi
      .tree(top?.id)
      .then((rows) => !cancelled && setPeople(rows))
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
    };
  }, [top?.id]);

  const LIMIT = 12;
  const shown = people ? (showAll ? people : people.slice(0, LIMIT)) : [];
  const rows: NetworkPerson[][] = [];
  for (let i = 0; i < shown.length; i += cols) rows.push(shown.slice(i, i + cols));

  const branchSize = rows[0]?.length ?? 0;
  useEffect(() => {
    const viewport = box.current;
    const content = tree.current;
    if (!viewport || !content) return;
    const measure = () => setCanPan(viewport.scrollWidth > viewport.clientWidth);
    viewport.scrollLeft = (viewport.scrollWidth - viewport.clientWidth) / 2;
    const observer = new ResizeObserver(measure);
    observer.observe(viewport);
    observer.observe(content);
    measure();
    return () => observer.disconnect();
  }, [top?.id, branchSize]);

  return (
    <div className="flex flex-col gap-3">
      {/* the path from me down to the person open at the top */}
      {trail.length > 0 && (
        <nav aria-label="Path" className="flex flex-wrap items-center gap-1 text-xs font-semibold text-[#9a7a52]">
          <button type="button" onClick={() => setTrail([])} className="rounded-full px-2 py-1 hover:bg-[#fff1d8] hover:text-[#e47105]">
            {t.me}
          </button>
          {trail.map((p, i) => (
            <span key={p.id} className="flex items-center gap-1">
              <ChevronRight className="h-3.5 w-3.5" aria-hidden />
              <button type="button" onClick={() => setTrail(trail.slice(0, i + 1))} disabled={i === trail.length - 1} className="notranslate rounded-full px-2 py-1 hover:bg-[#fff1d8] hover:text-[#e47105] disabled:text-[#6b1f1f] disabled:hover:bg-transparent" translate="no">
                {say(p.name)}
              </button>
            </span>
          ))}
        </nav>
      )}

      {canPan && <p className="text-xs text-[#6b4f4f]">{t.panTree}</p>}
      <div className="min-w-0 rounded-3xl border border-[rgba(212,175,55,0.3)] bg-gradient-to-b from-white to-[#fffaf2]">
        <div
          ref={box}
          role="region"
          aria-label={t.panTree}
          tabIndex={canPan ? 0 : undefined}
          className={cn("no-scrollbar overflow-x-auto overscroll-x-contain rounded-3xl", canPan && "cursor-grab active:cursor-grabbing")}
          onPointerDown={(event) => {
            blockClick.current = false;
            if (!canPan || event.pointerType !== "mouse" || event.button !== 0) return;
            drag.current = { id: event.pointerId, x: event.clientX, scroll: event.currentTarget.scrollLeft, moved: false };
          }}
          onPointerMove={(event) => {
            const start = drag.current;
            if (!start || start.id !== event.pointerId || !(event.buttons & 1)) return;
            const delta = event.clientX - start.x;
            if (!start.moved && Math.abs(delta) < 6) return;
            if (!start.moved) event.currentTarget.setPointerCapture(event.pointerId);
            start.moved = true;
            blockClick.current = true;
            event.currentTarget.scrollLeft = start.scroll - delta;
          }}
          onPointerLeave={() => { if (!drag.current?.moved) drag.current = null; }}
          onPointerUp={() => { drag.current = null; }}
          onPointerCancel={() => { drag.current = null; }}
          onDragStart={(event) => { if (canPan) event.preventDefault(); }}
          onClickCapture={(event) => {
            if (!blockClick.current || event.detail === 0) return;
            blockClick.current = false;
            event.preventDefault();
            event.stopPropagation();
          }}
        >
          <div className="org-tree referral-tree w-max min-w-full select-none px-2 py-4 sm:px-4 sm:py-8">
            <ul ref={tree}>
              <li className="w-full min-w-0">
                {/* the top of the tree: me, or the person I opened */}
                <TopCard
                  name={say(top ? top.name : me.name)}
                  photoUrl={top ? top.photoUrl : me.photoUrl}
                  label={top ? null : me.main ? t.mainAccount : t.you}
                  location={top?.location ? say(top.location) : null}
                  direct={top ? top.direct : me.direct}
                  network={top ? top.network : me.network}
                  rank={top ? null : rank}
                  main={!top && Boolean(me.main)}
                  onBack={top ? () => setTrail(trail.slice(0, -1)) : undefined}
                />

                {rows.map((row, i) => (
                  <ul key={i} className={i < rows.length - 1 ? "org-trunk" : undefined}>
                    {row.map((person) => (
                      <li key={person.id}>
                        <PersonNode person={person} compact={compact} say={say} onOpen={() => setTrail([...trail, person])} />
                      </li>
                    ))}
                  </ul>
                ))}
              </li>
            </ul>

          </div>
        </div>
        {failed && <p className="px-3 pb-4 text-center text-sm text-[#8b1d12]">{t.failed}</p>}
        {!failed && !people && (
          <p className="flex items-center justify-center gap-2 px-3 pb-4 text-sm text-[#8a8580]">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
            {t.loading}
          </p>
        )}
        {people && people.length === 0 && <p className="px-3 pb-4 text-center text-sm text-[#8a8580]">{top ? t.noneBelow : t.empty}</p>}
        {people && people.length > LIMIT && (
          <div className="flex justify-center px-3 pb-4">
            <button type="button" onClick={() => setShowAll((v) => !v)} className="rounded-full border border-[#e0b94f] bg-white px-4 py-2 text-xs font-bold text-[#6b1f1f] hover:bg-[#fff4d6]">
              {showAll ? t.fewer : t.all(people.length)}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

/** One person in the tree: their photo, name, town, when they joined, and the faces and count of those they invited. Opens their part of the tree. */
function PersonNode({ person, compact, say, onOpen }: { person: NetworkPerson; compact: boolean; say: (text: string) => string; onOpen: () => void }) {
  const { t, hindi } = useCopy(EN, HI);
  const opens = person.direct > 0;
  const faces = (person.faces ?? []).map((f) => ({ id: f.id, name: f.name, src: f.photoUrl }));
  return (
    <div
      className={cn(
        "group relative z-10 flex w-[140px] flex-col items-center gap-1 sm:w-[168px] sm:gap-1.5 rounded-2xl border border-[rgba(212,175,55,0.45)] bg-white px-1 pb-2 pt-2 text-center sm:px-3 sm:pb-3 sm:pt-4 shadow-[0_8px_20px_rgba(107,31,31,0.07)] transition-all focus-within:z-30",
        opens && "hover:z-20 hover:-translate-y-0.5 hover:border-primary hover:shadow-[0_14px_28px_rgba(107,31,31,0.12)]",
      )}
    >
      {/* the whole card opens their part of the tree; the faces sit above it, so they can be opened on their own */}
      {opens && <button type="button" onClick={onOpen} aria-label={`${person.name}: ${t.open}`} title={t.open} className="absolute inset-0 z-0 rounded-2xl" />}
      <Face name={say(person.name)} photoUrl={person.photoUrl} size={48} className="pointer-events-none !size-8 sm:!size-12" />
      <span className={cn("notranslate pointer-events-none line-clamp-2 font-serif text-[11px] font-bold leading-tight sm:text-[15px] text-[#3e1815]", opens && "group-hover:text-primary")} translate="no">
        {say(person.name)}
      </span>
      {person.location && (
        <span className="pointer-events-none flex max-w-full items-center gap-1 text-[11px] text-[#6b4f4f]">
          <MapPin className="h-3 w-3 shrink-0 text-[#e47105]" aria-hidden />
          <span className="notranslate truncate" translate="no">{say(person.location)}</span>
        </span>
      )}
      <span className="pointer-events-none text-[10.5px] text-[#9a7a52]">{shortDate(person.joinedAt, hindi)}</span>
      {/* the people they invited: their faces, then how many */}
      <span className="pointer-events-none mt-0.5 flex w-full flex-col items-center gap-1 border-t border-[#f1e4cf] pt-1.5 sm:gap-1.5 sm:pt-2.5">
        {faces.length > 0 && (
          <AvatarStack
            items={faces}
            total={Math.max(person.direct, faces.length)}
            max={compact ? 2 : 4}
            size={compact ? 20 : 28}
            loadMore={() => referralApi.tree(person.id).then((rows) => rows.map((r) => ({ id: r.id, name: r.name, src: r.photoUrl })))}
            openMax={15}
            className="pointer-events-auto relative z-10 [--stack-panel:140px] sm:[--stack-panel:160px]"
          />
        )}
        <span className={cn("flex items-center gap-1 text-[11px] font-bold", opens ? "text-[#e47105]" : "text-[#b3a08a]")}>
          <Users className="h-3 w-3" aria-hidden />
          {t.refs(person.direct)}
          {opens && <ChevronRight className="h-3.5 w-3.5" aria-hidden />}
        </span>
      </span>
    </div>
  );
}

/**
 * My rank: the medal I hold, how far to the next, and the whole ladder (seven metals, three steps each), reached steps in
 * colour. Plain milestones (from before the ranks) follow, if I reached any.
 */
export function Milestones({ data }: { data: ReferralSummary }) {
  const { t, hindi } = useCopy(EN, HI);
  const all = data.milestones ?? [];
  const ranks = all.filter((m) => m.tier);
  const plain = all.filter((m) => !m.tier && m.achievedAt);
  if (!ranks.length) return <PlainMilestones data={data} list={all} />;
  const size = data.rules?.milestoneBasis === "direct" ? data.count : data.network ?? 0;
  const reached = ranks.filter((m) => m.achievedAt);
  const current = reached.at(-1) ?? null;
  const next = ranks.find((m) => !m.achievedAt && m.level > (current?.level ?? 0)) ?? null;
  const metal = metalOf(current?.tier);
  const platinumIndex = RANK_TIERS.indexOf("platinum");
  const unlockedHigherTiers = RANK_TIERS.slice(platinumIndex).some((tier) => reached.some((step) => step.tier === tier));
  // the metals, in order, each with its steps
  const tiers = RANK_TIERS.map((tier) => ({ tier, steps: ranks.filter((m) => m.tier === tier) })).filter((g) => g.steps.length);
  const asRank = (m: ReferralMilestone) => ({ name: m.name, tier: m.tier as RankTier, division: m.division ?? null });

  return (
    <>
      <section {...asWritten(hindi, "overflow-hidden rounded-[28px] border bg-white shadow-sm")} style={{ borderColor: metal ? metal.mid : "rgba(224,185,79,0.4)" }}>
        {/* the medal I hold */}
        <div className="flex flex-col items-center gap-4 px-5 py-6 text-center sm:flex-row sm:px-7 sm:text-left" style={{ background: metal ? `linear-gradient(135deg, ${metal.wash}, #fff)` : "#fffaf0" }}>
          {current ? (
            <RankMedal rank={asRank(current)} size={92} />
          ) : (
            <RankMedal rank={{ name: "Bronze 3", tier: "bronze", division: 3 }} size={92} className="opacity-30 grayscale" />
          )}
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#9a7a52]">{t.myRank}</p>
            <h3 className="notranslate font-serif text-3xl font-bold" translate="no" style={{ color: metal ? metal.lo : "#6b1f1f" }}>
              {current ? rankName(asRank(current), hindi) : "—"}
            </h3>
            <p className="mt-0.5 text-sm text-[#6b6b6b]">{current ? t.inYourNetwork(size) : t.noRank}</p>
            {next ? (
              <div className="mt-3 max-w-[420px]">
                <div className="h-2.5 overflow-hidden rounded-full bg-[#f3e6c9]" role="progressbar" aria-valuemin={0} aria-valuemax={next.target} aria-valuenow={Math.min(size, next.target)}>
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${Math.max(3, Math.round(Math.min(1, size / next.target) * 100))}%`,
                      background: `linear-gradient(to right, ${metalOf(next.tier)?.mid ?? "#f47700"}, ${metalOf(next.tier)?.hi ?? "#ffb347"})`,
                    }}
                  />
                </div>
                <p className="mt-1.5 text-xs font-semibold text-[#6b4f4f]">
                  {t.toNext(Math.max(0, next.target - size), rankName(asRank(next), hindi))}
                  {next.points > 0 ? ` · ${t.bonus(next.points)}` : ""}
                </p>
              </div>
            ) : current ? (
              <p className="mt-3 text-sm font-semibold text-[#1e7b3a]">{t.top}</p>
            ) : null}
            {current?.benefits && <p className="mt-2 text-xs text-[#6b4f4f]">{current.benefits}</p>}
          </div>
        </div>

        {/* the ladder */}
        <div className="border-t border-[#f0e2c8] px-5 py-5 sm:px-7">
          <p className="text-sm text-[#6b6b6b]">{t.ranksText(data.rules?.milestoneBasis ?? "network")}</p>
          <ol className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
            {tiers.map(({ tier, steps }) => {
              const m = METALS[tier];
              const holds = steps.some((s) => s.achievedAt);
              return (
                <li key={tier} className={cn("flex flex-col items-center gap-1.5 rounded-2xl border px-2 py-3", !unlockedHigherTiers && RANK_TIERS.indexOf(tier) > platinumIndex && "max-sm:hidden")} style={{ borderColor: holds ? m.mid : "#efe4d2", background: holds ? m.wash : "#fffdf8" }}>
                  <span className="text-xs font-bold" style={{ color: holds ? m.lo : "#a8998a" }}>
                    {hindi ? m.hindi : m.label}
                  </span>
                  <div className="flex items-end gap-0.5">
                    {steps.map((s) => (
                      <span key={s.id} title={`${s.name} · ${t.from(s.target)}`} className={cn("rounded-full transition", s.id === current?.id && "ring-2 ring-offset-1")} style={s.id === current?.id ? { ["--tw-ring-color" as string]: m.mid } : undefined}>
                        <RankMedal rank={asRank(s)} size={s.id === current?.id ? 30 : 24} ribbons={false} className={cn(!s.achievedAt && "opacity-35 grayscale")} />
                      </span>
                    ))}
                  </div>
                  <span className="text-[10px] font-semibold text-[#9a7a52]">{t.from(steps[0].target)}</span>
                </li>
              );
            })}
          </ol>
        </div>
      </section>
      {plain.length > 0 && <PlainMilestones data={data} list={plain} title={t.earlier} />}
    </>
  );
}

/** Milestones without a metal (from before the ranks): the reached ones, then the next three. */
function PlainMilestones({ data, list, title }: { data: ReferralSummary; list: ReferralMilestone[]; title?: string }) {
  const { t, hindi } = useCopy(EN, HI);
  if (!list.length) return null;
  const size = data.rules?.milestoneBasis === "direct" ? data.count : data.network ?? 0;
  // the reached ones, then the next three
  const next = list.filter((m) => !m.achievedAt).slice(0, 3);
  const shown = [...list.filter((m) => m.achievedAt), ...next];
  return (
    <section {...asWritten(hindi, "rounded-[28px] border border-[#e0b94f]/40 bg-white p-5 shadow-sm sm:p-7")}>
      <h3 className="flex items-center gap-2 font-serif text-xl font-bold text-[#6b1f1f]">
        <Award className="h-5 w-5 text-[#e47105]" aria-hidden />
        {title ?? t.milestones}
      </h3>
      <p className="mt-1 text-sm text-[#6b6b6b]">{t.milestonesText(data.rules?.milestoneBasis ?? "network")}</p>
      <ul className="mt-5 grid gap-3 sm:grid-cols-2">
        {shown.map((m) => (
          <li
            key={m.id}
            className={cn(
              "flex flex-col gap-2 rounded-2xl border px-4 py-3",
              m.achievedAt ? "border-[#e0b94f] bg-gradient-to-br from-[#fff6dc] to-[#ffe9b0]" : "border-[#d4af37]/30 bg-[#fffdf8]",
            )}
          >
            <div className="flex items-center gap-2">
              {m.achievedAt ? <Sparkles className="h-4 w-4 text-[#b8860b]" aria-hidden /> : <Award className="h-4 w-4 text-[#c9b48f]" aria-hidden />}
              <span className="font-bold text-[#4a0e0e]">{milestoneName(m.name, hindi)}</span>
              <span className="ml-auto text-xs font-semibold text-[#9a7a52]">{`${m.target} ${t.people}`}</span>
            </div>
            {m.achievedAt ? (
              <p className="text-xs text-[#6b4f4f]">{`${t.reached} · ${shortDate(m.achievedAt, hindi)}`}{m.points > 0 ? ` · ${t.bonus(m.points)}` : ""}</p>
            ) : (
              <>
                <div className="h-2 overflow-hidden rounded-full bg-[#f3e6c9]" role="progressbar" aria-valuemin={0} aria-valuemax={m.target} aria-valuenow={Math.min(size, m.target)}>
                  <div className="h-full rounded-full bg-gradient-to-r from-[#f47700] to-[#ffb347]" style={{ width: `${Math.round(m.progress * 100)}%` }} />
                </div>
                <p className="text-xs text-[#6b4f4f]">
                  {t.of(Math.min(size, m.target), m.target)}
                  {m.points > 0 ? ` · ${t.bonus(m.points)}` : ""}
                </p>
              </>
            )}
            {m.benefits && <p className="text-xs text-[#6b4f4f]">{m.benefits}</p>}
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Every point I was given or that was taken back, newest first. */
export function PointsHistory() {
  const { t, hindi } = useCopy(EN, HI);
  const [rows, setRows] = useState<PointsEntry[] | null>(null);
  const [more, setMore] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const say = useHindiWords(rows?.map((r) => r.relatedName) ?? [], hindi);

  const load = useCallback((before?: string) => {
    setBusy(true);
    referralApi
      .ledger(before)
      .then((next) => {
        setRows((prev) => (before && prev ? [...prev, ...next] : next));
        setMore(next.length === 50);
      })
      .catch(() => setFailed(true))
      .finally(() => setBusy(false));
  }, []);

  useEffect(() => load(), [load]);

  if (failed) return null;

  return (
    <section {...asWritten(hindi, "rounded-[28px] border border-[#e0b94f]/40 bg-white p-5 shadow-sm sm:p-7")}>
      <h3 className="font-serif text-xl font-bold text-[#6b1f1f]">{t.history}</h3>
      {!rows ? (
        <p className="mt-4 flex items-center gap-2 text-sm text-[#8a8580]">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
          {t.loading}
        </p>
      ) : rows.length === 0 ? (
        <p className="mt-4 text-sm text-[#8a8580]">{t.historyEmpty}</p>
      ) : (
        <ul className="mt-4 flex flex-col divide-y divide-[#f0dcae]">
          {rows.map((r, index) => (
            <li key={r.id} className={cn("flex items-center gap-3 py-3", !r.counts && "opacity-60", !expanded && index >= 4 && "max-sm:hidden")}>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-[#3e1815]">
                  {r.kind === "referral" && (r.level ?? 1) > 1 ? t.networkReward : t.kind[r.kind]}
                  {r.kind === "referral" && r.level && r.level > 1 ? <span className="ml-2 rounded-full bg-[#fff1d8] px-2 py-0.5 text-[10px] text-[#e47105]">{t.levelTag(r.level)}</span> : null}
                </p>
                <p className="truncate text-xs text-[#6b4f4f]">
                  {(r.kind === "referral" || r.kind === "network") && r.relatedName ? (
                    <span key={say(r.relatedName)}>
                      {r.kind === "network" ? t.why.joined(say(r.relatedName)) : (r.level ?? 1) > 1 ? t.why.deeper(say(r.relatedName)) : t.why.direct(say(r.relatedName))}
                    </span>
                  ) : r.kind === "milestone" && r.milestone ? (
                    milestoneName(r.milestone, hindi)
                  ) : r.kind === "welcome" ? (
                    t.why.welcome
                  ) : r.kind === "bonus" ? (
                    t.why.bonus
                  ) : r.kind === "redemption" ? (
                    r.reason || t.why.redemption
                  ) : r.kind === "refund" ? (
                    r.reason || t.why.refund
                  ) : (
                    r.reason
                  )}
                  {" · "}
                  {shortDate(r.createdAt, hindi)}
                </p>
                {r.status === "reversed" ? (
                  <p className="text-[11px] text-[#8b1d12]">{t.reversed}</p>
                ) : r.status === "reserved" ? (
                  <p className="text-[11px] text-[#9a5a12]">{t.reserved}</p>
                ) : r.status === "released" ? (
                  <p className="text-[11px] text-[#8a8580]">{t.released}</p>
                ) : !r.counts ? (
                  <p className="text-[11px] text-[#8a8580]">{t.notCounted}</p>
                ) : null}
              </div>
              <span className={cn("shrink-0 text-lg font-extrabold", r.points < 0 ? "text-[#8b1d12]" : "text-[#1e7b3a]", !r.counts && "line-through")}>
                {r.points > 0 ? "+" : ""}
                {r.points}
              </span>
            </li>
          ))}
        </ul>
      )}
      {rows && rows.length > 4 && (
        <button type="button" aria-expanded={expanded} onClick={() => setExpanded((open) => !open)} className="mt-3 min-h-10 rounded-xl border border-[#e47105] px-4 py-2 text-sm font-bold text-[#a84908] sm:hidden">
          {expanded ? t.fewer : t.more}
        </button>
      )}
      {more && rows && (
        <button
          type="button"
          disabled={busy}
          onClick={() => load(rows[rows.length - 1].createdAt)}
          className={cn("mt-3 rounded-xl border border-[#e47105] px-4 py-2 text-sm font-bold text-[#e47105] disabled:opacity-60", !expanded && "max-sm:hidden")}
        >
          {t.more}
        </button>
      )}
    </section>
  );
}
