"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, BadgeCheck, Check, Copy, Gift, Link2, Loader2, MapPin, MessageCircle, Network, Pencil, Plus, QrCode, RotateCw, Send, Share2, Star, UserPlus, Users } from "lucide-react";
import { useQr } from "@/components/card/MemberCard";
import { Mandala } from "@/components/seva/DharmaIcons";
import { referralApi, type ReferralSummary, type ReferredPerson } from "@/lib/api";
import { ACCOUNT_CHANGED } from "@/components/notifications/NotificationBell";
import { referralLink as linkFor, referralLinkText } from "@/lib/referral";
import { displayPersonName, asWritten, kindName, shortDate, useCopy, useHindiWords } from "@/lib/hindi";
import { Milestones, NetworkLevels, PointsHistory } from "@/components/profile/ReferralNetwork";
import FitLine from "@/components/profile/FitLine";
import { cn } from "@/lib/utils";
import ReferralCodeEditor from "@/components/profile/ReferralCodeEditor";
import { useAuth } from "@/components/auth/AuthProvider";

const KIND: Record<string, string> = { artist: "Artist", dancer: "Dancer", musician: "Musician", temple: "Temple", dharamshala: "Dharamshala", mandal: "Mandal" };

/** What each side earns, until the server says (it is the server's figures that count). */
const REWARD = { owner: 100, joiner: 50 };

const EN = {
  title: "Refer & earn",
  // `parts`: the joining points everyone gets, and those added for using a code
  intro: (friend: number, you: number, parts: { welcome: number; bonus: number } | null) =>
    parts
      ? `Share your code: friends get ${friend} points, you get ${you}.`
      : `Share your code: friends get ${friend} points, you get ${you}.`,
  friendParts: (p: { welcome: number; bonus: number }) => `${p.welcome} for joining + ${p.bonus} for your code`,
  youEach: "for each person who joins",
  friendGets: "Your friend gets",
  youGet: "You get",
  points: "points",
  myCode: "My referral code",
  editCode: "Change my code",
  secondCode: "My second code",
  secondHint: "Keep a second code too, like your mobile number. Both bring friends to you.",
  addSecond: "Add a second code (e.g. your mobile number)",
  whatsappShort: "WhatsApp",
  offerBadge: (n: number) => `Offer code: whoever joins with it gets ${n} bonus points`,
  copyCode: "Copy my referral code",
  whatsapp: "Send on WhatsApp",
  share: "Share",
  copyLink: "Copy link",
  copied: "Link copied",
  qr: "My referral QR code",
  qrText: "Anyone who scans it opens the sign-up page with your code already filled in.",
  qrSave: "Download QR code",
  message: (code: string, friend: number) => `Jai Shri Shyam! Join me on Shyam Jagat Foundation. Register with my referral code ${code} and get ${friend} points.`,
  total: "Total points",
  joined: "Joined with my code",
  fromCode: "Earned from my code",
  welcome: "Joining points",
  invitedBy: "You were invited by",
  invitedCode: "You joined with a referral code",
  myNetwork: "My whole network",
  fromNetwork: "Earned from referrals",
  chain: (next: number) => `+${next} points when your invitees bring someone.`,
  chainDeeper: (p: number) => `You also get ${p} points for every new person further down your network.`,
  team: (n: number) => (n === 1 ? "+1 in their network" : `+${n} in their network`),
  how: "How it works",
  steps: (friend: number, you: number) => [
    { title: "Share your code", text: "Send your code or link to a friend or family member." },
    { title: "They register", text: "They write your code while registering, or open your link." },
    { title: "Both of you earn", text: `They get ${friend}, you get ${you} points.` },
  ],
  who: "Who used my code",
  none: "No one yet. Share your code to earn points.",
  joinedOn: "Joined",
  seeCard: "See their card",
  verified: "Verified",
  loading: "Loading",
  soon: "Your referral code is not ready yet",
  soonText: "Refer and earn is being switched on. Please try again in a little while.",
  retry: "Try again",
  strip: "Points",
  people: (n: number) => (n === 1 ? "1 person joined" : `${n} people joined`),
  stripText: (friend: number, you: number) => `Share your code: your friend gets ${friend} points and you get ${you}.`,
  invite: "Invite",
  seeAll: "See who joined",
};

const HI: typeof EN = {
  title: "रेफ़र करें और अंक पाएँ",
  intro: (friend, you, parts) =>
    parts
      ? `अपना कोड भेजें: मित्रों को ${friend} अंक, आपको ${you}।`
      : `अपना कोड भेजें: मित्रों को ${friend} अंक, आपको ${you}।`,
  friendParts: (p) => `जुड़ने के ${p.welcome} + आपके कोड के ${p.bonus}`,
  youEach: "हर जुड़ने वाले व्यक्ति पर",
  friendGets: "आपके मित्र को मिलेंगे",
  youGet: "आपको मिलेंगे",
  points: "अंक",
  myCode: "मेरा रेफ़रल कोड",
  editCode: "मेरा कोड बदलें",
  secondCode: "मेरा दूसरा कोड",
  secondHint: "एक दूसरा कोड भी रखें, जैसे आपका मोबाइल नंबर। दोनों से जुड़ने वाले आपसे जुड़ेंगे।",
  addSecond: "दूसरा कोड जोड़ें (जैसे आपका मोबाइल नंबर)",
  whatsappShort: "WhatsApp",
  offerBadge: (n) => `ऑफ़र कोड: इससे जुड़ने वाले को ${n} बोनस अंक मिलेंगे`,
  copyCode: "मेरा रेफ़रल कोड कॉपी करें",
  whatsapp: "व्हाट्सऐप पर भेजें",
  share: "साझा करें",
  copyLink: "लिंक कॉपी करें",
  copied: "लिंक कॉपी हो गया",
  qr: "मेरा रेफ़रल QR कोड",
  qrText: "इसे स्कैन करने वाले के लिए पंजीकरण पेज आपके कोड के साथ खुलता है।",
  qrSave: "QR कोड डाउनलोड करें",
  message: (code, friend) => `जय श्री श्याम! मेरे साथ श्याम जगत फाउंडेशन से जुड़ें। मेरे रेफ़रल कोड ${code} से पंजीकरण करें और ${friend} अंक पाएँ।`,
  total: "कुल अंक",
  joined: "मेरे कोड से जुड़े",
  fromCode: "मेरे कोड से मिले",
  welcome: "जुड़ने पर मिले",
  invitedBy: "आपको बुलाने वाले",
  invitedCode: "आप एक रेफ़रल कोड से जुड़े",
  myNetwork: "मेरा पूरा नेटवर्क",
  fromNetwork: "रेफ़रल से मिले",
  chain: (next) => `जब आपका बुलाया कोई व्यक्ति किसी नए व्यक्ति को जोड़ता है, तो उस पर भी आपको ${next} अंक मिलते हैं।`,
  chainDeeper: (p) => `आपके नेटवर्क में उससे आगे जुड़ने वाले हर व्यक्ति पर भी आपको ${p} अंक मिलते हैं।`,
  team: (n) => `उनके नेटवर्क में +${n}`,
  how: "यह कैसे काम करता है",
  steps: (friend, you) => [
    { title: "अपना कोड साझा करें", text: "अपना कोड या लिंक किसी मित्र या परिवार के सदस्य को भेजें।" },
    { title: "वे पंजीकरण करें", text: "पंजीकरण करते समय वे आपका कोड लिखें, या आपका लिंक खोलें।" },
    { title: "दोनों को अंक मिलें", text: `पंजीकरण पूरा होते ही उन्हें ${friend} अंक और आपको ${you} अंक मिलते हैं।` },
  ],
  who: "मेरा कोड किसने उपयोग किया",
  none: "अभी तक आपके कोड से कोई नहीं जुड़ा है। पहले अंक पाने के लिए अपना निमंत्रण साझा करें।",
  joinedOn: "जुड़े",
  seeCard: "उनका कार्ड देखें",
  verified: "सत्यापित",
  loading: "खुल रहा है",
  soon: "आपका रेफ़रल कोड अभी तैयार नहीं है",
  soonText: "रेफ़र करें और अंक पाएँ सुविधा चालू की जा रही है। कृपया थोड़ी देर बाद फिर प्रयास करें।",
  retry: "फिर प्रयास करें",
  strip: "अंक",
  people: (n) => `${n} लोग जुड़े`,
  stripText: (friend, you) => `अपना कोड साझा करें: आपके मित्र को ${friend} अंक और आपको ${you} अंक मिलेंगे।`,
  invite: "निमंत्रण भेजें",
  seeAll: "देखें कौन जुड़ा",
};

const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("");

/** The two rewards, whatever an older server says: it knows only the owner's points. */
const rewardsOf = (data: ReferralSummary | null) => {
  if (data?.welcomePoints === undefined) return REWARD;
  // an offer code (ROHIT300): the friend gets the welcome bonus and the offer, in place of the usual referral bonus
  const offer = data.codeOffer ?? null;
  const welcome = data.rules?.welcomePoints;
  return { owner: data.pointsPerReferral, joiner: offer && welcome !== undefined ? welcome + offer : data.welcomePoints };
};

/** My code, points and the people who joined with it; asked again when the account changes (a new referral sends a message). */
export function useReferrals() {
  const [data, setData] = useState<ReferralSummary | null>(null);
  const [failed, setFailed] = useState(false);
  const [loading, setLoading] = useState(true);
  const load = useCallback(() => {
    setLoading(true);
    referralApi
      .me()
      .then((next) => {
        setData(next);
        setFailed(false);
      })
      .catch(() => setFailed(true))
      .finally(() => setLoading(false));
  }, []);
  useEffect(() => {
    load();
    window.addEventListener(ACCOUNT_CHANGED, load);
    return () => window.removeEventListener(ACCOUNT_CHANGED, load);
  }, [load]);
  return { data, failed, loading, retry: load };
}

function useShare(code: string, message: string) {
  const [copied, setCopied] = useState<"code" | "link" | null>(null);
  const copy = async (what: "code" | "link") => {
    try {
      await navigator.clipboard.writeText(what === "code" ? code : linkFor(code));
      setCopied(what);
      window.setTimeout(() => setCopied(null), 2000);
    } catch {
      /* copying is not allowed here: the code is on the screen to type */
    }
  };
  const share = async () => {
    if (!navigator.share) return copy("link");
    try {
      await navigator.share({ title: "Shyam Jagat Foundation", text: message, url: linkFor(code) });
    } catch {
      /* the person closed the share sheet */
    }
  };
  const whatsapp = () => window.open(`https://wa.me/?text=${encodeURIComponent(`${message} ${linkFor(code)}`)}`, "_blank", "noopener,noreferrer");
  return { copied, copy, share, whatsapp };
}

/** One person who joined with the code: a small card like their digital card, with nothing private on it. */
function PersonCard({ person }: { person: ReferredPerson }) {
  const { t, hindi } = useCopy(EN, HI);
  const say = useHindiWords([person.location], hindi);
  const kinds = [person.isVolunteer && "Volunteer", ...person.types.map((k) => KIND[k] ?? k)].filter(Boolean) as string[];
  return (
    <article className="relative flex flex-col overflow-hidden rounded-2xl border border-pf-e0b94f/50 bg-[#fffaf0] shadow-[0_10px_24px_rgb(var(--pf-6b1f1f,107_31_31)/0.1)] transition-transform hover:-translate-y-1">
      <div className="relative h-14 bg-gradient-to-br from-[#8a2222] to-pf-4a0e0e">
        <Mandala className="pointer-events-none absolute -right-6 -top-8 h-28 w-28 text-pf-f6dc8c/30" />
        <span className="absolute right-3 top-3 rounded-full bg-pf-ffd04f px-2.5 py-0.5 text-[11px] font-extrabold text-pf-4a0e0e">+{person.points}</span>
      </div>
      <div className="-mt-8 flex flex-1 flex-col items-center gap-2 px-4 pb-4 text-center">
        <span className="relative h-16 w-16 rounded-full bg-gradient-to-br from-pf-f9e29c to-pf-a8740c p-[3px] shadow-md">
          {person.photoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={person.photoUrl} alt="" className="h-full w-full rounded-full object-cover" />
          ) : (
            <span className="notranslate flex h-full w-full items-center justify-center rounded-full bg-pf-fdf0d5 font-serif text-lg font-bold text-pf-7a1f1f" translate="no">{initials(displayPersonName(person.name, hindi))}</span>
          )}
        </span>
        <p className="notranslate flex max-w-full items-center gap-1 font-serif text-[17px] font-bold text-pf-4a0e0e" translate="no">
          <span key={displayPersonName(person.name, hindi)} className="truncate">{displayPersonName(person.name, hindi)}</span>
          {person.verified && <BadgeCheck className="h-4 w-4 shrink-0 text-pf-b8860b" aria-label={t.verified} />}
        </p>
        <div className="flex flex-wrap justify-center gap-1.5">
          {kinds.slice(0, 3).map((k) => (
            <span key={k} className="rounded-full bg-[#8a2222] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">{kindName(k, hindi)}</span>
          ))}
        </div>
        {person.location && (
          <p className="flex max-w-full items-center gap-1 text-xs text-pf-6b4f4f">
            <MapPin className="h-3 w-3 shrink-0 text-pf-e47105" aria-hidden />
            <span key={say(person.location)} className="notranslate truncate" translate="no">{say(person.location)}</span>
          </p>
        )}
        {person.team ? <p className="text-[11px] font-bold text-pf-e47105">{t.team(person.team)}</p> : null}
        <p className="mt-auto pt-1 text-[11px] text-pf-9a7a52">{`${t.joinedOn}: ${shortDate(person.joinedAt, hindi)}`}</p>
        {person.cardCode && (
          <Link href={`/card/${person.cardCode}`} className="flex items-center gap-1 text-xs font-bold text-pf-e47105 hover:underline">
            {t.seeCard}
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
  const { t, hindi } = useCopy(EN, HI);
  const reward = rewardsOf(data);
  const { copied, share } = useShare(data?.code ?? "", t.message(data?.code ?? "", reward.joiner));
  const [editing, setEditing] = useState(false);
  if (!data) return null;
  return (
    <section key={`${hindi}-${data.points}-${data.count}`} {...asWritten(hindi, "relative flex flex-col gap-3 overflow-hidden sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-6 rounded-[28px] bg-gradient-to-r from-pf-6b1f1f via-pf-8a2a1a to-pf-b24a0c p-4 text-white shadow-[0_16px_40px_rgb(var(--pf-6b1f1f,107_31_31)/0.25)] sm:p-6")}>
      <Mandala className="gs-spin-slow pointer-events-none absolute -right-16 -top-20 h-64 w-64 text-pf-ffd66b/15" />
      {/* all their points (the welcome bonus included), in a raised light box */}
      <div className="relative mb-1.5 flex min-w-[132px] shrink-0 flex-col items-center justify-center self-start rounded-2xl border border-white/80 bg-gradient-to-b from-[#fffaf0] via-pf-fff1d6 to-pf-ffdca0 px-5 py-3 text-center text-pf-6b1f1f shadow-[0_6px_0_#d39a45,0_14px_26px_rgba(0,0,0,0.28),inset_0_2px_0_rgba(255,255,255,0.95),inset_0_-2px_6px_rgb(var(--pf-b24a0c,178_74_12)/0.15)] sm:self-center">
        <p className={cn("font-bold uppercase text-pf-b24a0c", hindi ? "text-xs" : "text-[11px] tracking-[0.2em]")}>{t.strip}</p>
        <p className="mt-0.5 font-serif text-3xl font-bold leading-none [text-shadow:0_1px_0_#fff,0_2px_0_rgb(var(--pf-b24a0c,178_74_12)/0.25)] sm:text-4xl">{data.points}</p>
        <p className="mt-1 text-xs font-medium text-pf-8a5a3c">{t.people(data.count)}</p>
      </div>
      {/* the line and the code, centred against the points box */}
      <div className="relative flex min-w-0 flex-col justify-center sm:flex-[1_1_18rem] sm:self-center">
        <p className="text-sm text-white/90">{t.stripText(reward.joiner, reward.owner)}</p>
        {/* the pencil sits right after the code; a long code shrinks to fit instead of pushing it off */}
        <div className="mt-2 flex items-center gap-2">
          <p className="notranslate min-w-0 font-extrabold text-pf-ffe08f" translate="no">
            <FitLine text={data.code} className="text-base tracking-[0.1em] sm:text-xl" />
          </p>
          <button
            type="button"
            onClick={() => setEditing((v) => !v)}
            title={t.editCode}
            aria-label={t.editCode}
            aria-expanded={editing}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-pf-ffd66b/60 text-pf-ffe08f transition-colors hover:bg-white/10"
          >
            <Pencil className="h-4 w-4" aria-hidden />
          </button>
        </div>
        {data.codeOffer ? <p className="mt-1 text-xs font-bold text-pf-ffe08f">{t.offerBadge(data.codeOffer)}</p> : null}
      </div>
      <div className="relative flex max-w-full flex-wrap gap-2">
        <button type="button" onClick={share} className="flex items-center gap-2 rounded-xl bg-white px-3 py-2.5 text-xs font-bold sm:px-4 sm:text-sm text-pf-6b1f1f transition-transform hover:-translate-y-0.5">
          {copied === "link" ? <Check className="h-4 w-4" aria-hidden /> : <Share2 className="h-4 w-4" aria-hidden />}
          <span key={String(copied)}>{copied === "link" ? t.copied : t.invite}</span>
        </button>
        <button type="button" onClick={onOpen} className="flex items-center gap-2 rounded-xl border border-white/50 px-3 py-2.5 text-xs font-bold sm:px-4 sm:text-sm transition-colors hover:bg-white/10">
          {t.seeAll}
          <ArrowRight className="h-4 w-4" aria-hidden />
        </button>
      </div>
      {editing && (
        <div className="relative w-full">
          <ReferralCodeEditor
            current={data.code}
            startOpen
            onClose={() => setEditing(false)}
            onChanged={() => window.dispatchEvent(new Event(ACCOUNT_CHANGED))}
          />
        </div>
      )}
    </section>
  );
}

/** The three steps, with the rewards in them. */
function HowItWorks({ joiner, owner }: { joiner: number; owner: number }) {
  const { t } = useCopy(EN, HI);
  const icons = [Send, UserPlus, Gift];
  return (
    <section className="rounded-[28px] border border-pf-e0b94f/40 bg-white p-5 shadow-sm sm:p-7">
      <h3 className="font-serif text-xl font-bold text-pf-6b1f1f">{t.how}</h3>
      <ol className="mt-5 grid gap-4 sm:grid-cols-3">
        {t.steps(joiner, owner).map((step, i) => {
          const Icon = icons[i];
          return (
            <li key={step.title} className="relative flex gap-3 rounded-2xl bg-[#fff8ec] p-4 sm:flex-col sm:items-center sm:text-center">
              <span className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-pf-f47700 to-pf-ff9d2e text-white shadow-[0_8px_18px_rgb(var(--pf-f47700,244_119_0)/0.35)]">
                <Icon className="h-5 w-5" aria-hidden />
                <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-pf-6b1f1f text-[11px] font-bold">{i + 1}</span>
              </span>
              <span className="min-w-0">
                <span className="block font-serif text-base font-bold text-pf-4a0e0e">{step.title}</span>
                <span className="mt-1 block text-[13px] leading-relaxed text-pf-6b4f4f">{step.text}</span>
              </span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

/** One of my codes: what it is, the code, and buttons to copy and change it. */
function CodeRow({ label, code, copied, onCopy, onEdit, copyLabel, editLabel }: { label: string; code: string; copied: boolean; onCopy: () => void; onEdit: () => void; copyLabel: string; editLabel: string }) {
  return (
    <div className="flex items-center gap-1 rounded-2xl border border-pf-eadfcd bg-[#fffaf2] py-3 pl-3 pr-1 sm:gap-2 sm:pl-4 sm:pr-2">
      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-pf-a08b76">{label}</p>
        <p className="notranslate font-extrabold text-pf-6b1f1f" translate="no">
          <FitLine text={code} className="text-sm tracking-wide sm:text-xl sm:tracking-[0.1em]" />
        </p>
      </div>
      <button type="button" onClick={onCopy} title={copyLabel} aria-label={copyLabel} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-pf-b8860b transition-colors hover:bg-pf-f6e9d2">
        {copied ? <Check className="h-5 w-5 text-green-600" aria-hidden /> : <Copy className="h-5 w-5" aria-hidden />}
      </button>
      <button type="button" onClick={onEdit} title={editLabel} aria-label={editLabel} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-pf-6b1f1f transition-colors hover:bg-pf-f6e9d2">
        <Pencil className="h-4 w-4" aria-hidden />
      </button>
    </div>
  );
}

/** The Referrals tab: the rewards, my code and link, my points, and a card for each person who joined with my code. */
export default function ReferralSection({ me }: { me?: { name: string; photoUrl: string | null; main?: boolean } }) {
  const { data, failed, loading, retry } = useReferrals();
  const { user } = useAuth();
  const { t, hindi } = useCopy(EN, HI);
  const reward = rewardsOf(data);
  const { copied, copy, share, whatsapp } = useShare(data?.code ?? "", t.message(data?.code ?? "", reward.joiner));
  // the referral link as a QR code (with the logo in its centre), to print or show on a phone
  const qr = useQr(data?.code ? linkFor(data.code) : null);
  const [editingSlot, setEditingSlot] = useState<1 | 2 | null>(null);
  const [copiedText, setCopiedText] = useState<string | null>(null);
  const copyText = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedText(text);
      window.setTimeout(() => setCopiedText(null), 2000);
    } catch {
      /* copying is not allowed here: the code is on the screen to type */
    }
  };

  if (!data && !failed) {
    return <div className="flex justify-center py-16"><Loader2 className="h-7 w-7 animate-spin text-pf-e47105" aria-label={t.loading} /></div>;
  }

  const stats = data
    ? data.ledger
      ? [
          { icon: Star, label: t.total, value: data.points },
          { icon: Users, label: t.joined, value: data.count },
          { icon: Network, label: t.myNetwork, value: data.network ?? data.count },
          { icon: Share2, label: t.fromNetwork, value: data.referralPoints ?? 0 },
        ]
      : [
          { icon: Star, label: t.total, value: data.points },
          { icon: Users, label: t.joined, value: data.count },
          { icon: Share2, label: t.fromCode, value: data.referralPoints ?? data.points },
          { icon: Gift, label: t.welcome, value: data.welcomeEarned ?? 0 },
        ]
    : [];
  // what the friends of friends bring, and everyone beyond them, when the admin's rules pay it
  const level2 = data?.ledger && data.rules ? (data.rules.levelPoints[1] ?? data.rules.deeperPoints) : 0;
  const beyond = data?.ledger && data.rules ? (data.rules.levelPoints[2] ?? data.rules.deeperPoints) : 0;
  // how the friend's points are made up, when they really are two parts
  const welcome = data?.rules?.welcomePoints ?? 0;
  const bonus = reward.joiner - welcome;
  const parts = welcome > 0 && bonus > 0 ? { welcome, bonus } : null;

  // Made afresh when the language or a figure changes, so what is on the screen is never an older figure.
  return (
    <div key={`${hindi}-${data?.points}-${data?.count}-${failed}`} {...asWritten(hindi, "flex flex-col gap-6")}>
      <section className="relative overflow-hidden rounded-[24px] border border-pf-e0b94f/40 bg-white p-5 shadow-[0_16px_40px_rgb(var(--pf-6b1f1f,107_31_31)/0.08)] sm:p-7">
        <span aria-hidden className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-pf-e47105 via-pf-ffd04f to-pf-e47105" />
        <div className="grid gap-7 lg:grid-cols-2 lg:gap-0">
          {/* what it is, what each side earns, and the QR code */}
          <div className="flex flex-col gap-5 lg:pr-8">
            <div>
              <h2 className="font-serif text-2xl font-bold text-pf-6b1f1f sm:text-[28px]">{t.title}</h2>
              <p className="mt-1.5 text-sm leading-relaxed text-[#6b6b6b]">{t.intro(reward.joiner, reward.owner, parts)}</p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {[
                { who: t.friendGets, value: reward.joiner, icon: UserPlus, how: parts && t.friendParts(parts) },
                { who: t.youGet, value: reward.owner, icon: Gift, how: t.youEach },
              ].map((side) => (
                <div key={side.who} className="flex min-w-0 flex-col items-start gap-2 rounded-2xl bg-[#fff6e8] p-3 sm:flex-row sm:items-center sm:gap-3 sm:px-4">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-pf-e47105 shadow-sm">
                    <side.icon className="h-5 w-5" aria-hidden />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-xs text-pf-8a7d72">{side.who}</span>
                    <span className="block text-lg font-extrabold leading-tight text-pf-6b1f1f">
                      {side.value} <span className="text-xs font-bold text-pf-c2570c">{t.points}</span>
                    </span>
                    {side.how && <span className="mt-0.5 block text-[11px] leading-snug text-pf-8a7d72">{side.how}</span>}
                  </span>
                </div>
              ))}
            </div>
            {(level2 > 0 || beyond > 0) && (
              <p className="-mt-2 text-xs leading-relaxed text-pf-8a7d72">{[level2 > 0 && t.chain(level2), beyond > 0 && t.chainDeeper(beyond)].filter(Boolean).join(" ")}</p>
            )}
            {data && qr && (
              <div className="flex items-center gap-4 rounded-2xl border border-pf-f0e3cc p-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={qr} alt={t.qr} className="h-20 w-20 shrink-0 rounded-lg border border-pf-f0e3cc bg-white p-1" />
                <div className="min-w-0">
                  <p className="text-sm font-bold text-pf-3e1815">{t.qr}</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-pf-8a7d72">{t.qrText}</p>
                  <a href={qr} download={`shyam-jagat-referral-${data.code}.png`} className="mt-1.5 inline-flex items-center gap-1.5 text-xs font-bold text-pf-e47105 hover:underline">
                    <QrCode className="h-3.5 w-3.5" aria-hidden />
                    {t.qrSave}
                  </a>
                </div>
              </div>
            )}
          </div>

          {/* my codes and the ways to share them */}
          {data ? (
            <div className="flex flex-col gap-3 lg:border-l lg:border-pf-f0e3cc lg:pl-8">
              <CodeRow label={t.myCode} code={data.code} copied={copiedText === data.code} onCopy={() => copyText(data.code)} onEdit={() => setEditingSlot(editingSlot === 1 ? null : 1)} copyLabel={t.copyCode} editLabel={t.editCode} />
              {editingSlot === 1 && <ReferralCodeEditor tone="light" current={data.code} startOpen onClose={() => setEditingSlot(null)} onChanged={() => window.dispatchEvent(new Event(ACCOUNT_CHANGED))} />}

              {data.secondCode !== undefined &&
                (data.secondCode ? (
                  <CodeRow label={t.secondCode} code={data.secondCode} copied={copiedText === data.secondCode} onCopy={() => copyText(data.secondCode!)} onEdit={() => setEditingSlot(editingSlot === 2 ? null : 2)} copyLabel={t.copyCode} editLabel={t.editCode} />
                ) : (
                  editingSlot !== 2 && (
                    <button type="button" onClick={() => setEditingSlot(2)} className="flex items-center justify-center gap-2 rounded-2xl border border-dashed border-pf-d9c7a8 px-4 py-3 text-sm font-semibold text-pf-6b1f1f transition-colors hover:border-pf-e47105 hover:bg-[#fffaf2]">
                      <Plus className="h-4 w-4 text-pf-e47105" aria-hidden />
                      {t.addSecond}
                    </button>
                  )
                ))}
              {editingSlot === 2 && <ReferralCodeEditor tone="light" slot={2} current={data.secondCode ?? ""} startOpen onClose={() => setEditingSlot(null)} onChanged={() => window.dispatchEvent(new Event(ACCOUNT_CHANGED))} />}

              <p className="notranslate mt-1 flex items-center gap-2 text-sm font-semibold text-pf-6b1f1f" translate="no">
                <Link2 className="h-4 w-4 shrink-0 text-pf-e47105" aria-hidden />
                <span className="min-w-0 break-all">{referralLinkText(data.code)}</span>
              </p>

              <div className="mt-1 flex flex-wrap gap-2">
                <button type="button" onClick={whatsapp} className="flex min-h-11 flex-auto items-center justify-center gap-1.5 rounded-xl bg-[#1faa53] px-2 text-[11px] sm:px-3 sm:text-sm font-bold text-white transition-opacity hover:opacity-90">
                  <MessageCircle className="h-4 w-4 shrink-0" aria-hidden />
                  <span className="whitespace-nowrap">{t.whatsappShort}</span>
                </button>
                <button type="button" onClick={share} className="flex min-h-11 flex-auto items-center justify-center gap-1.5 rounded-xl bg-pf-e47105 px-2 text-[11px] sm:px-3 sm:text-sm font-bold text-white transition-opacity hover:opacity-90">
                  <Share2 className="h-4 w-4 shrink-0" aria-hidden />
                  <span className="whitespace-nowrap">{t.share}</span>
                </button>
                <button type="button" onClick={() => copy("link")} className="flex min-h-11 flex-auto items-center justify-center gap-1.5 rounded-xl border border-pf-e0b94f px-2 text-[11px] sm:px-3 sm:text-sm font-bold text-pf-6b1f1f transition-colors hover:bg-pf-fff4d6">
                  {copied === "link" ? <Check className="h-4 w-4 shrink-0" aria-hidden /> : <Link2 className="h-4 w-4 shrink-0" aria-hidden />}
                  <span key={String(copied)} className="whitespace-nowrap">{copied === "link" ? t.copied : t.copyLink}</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-pf-e0b94f bg-[#fffaf2] px-4 py-6 text-center">
              <p className="font-serif text-lg font-bold text-pf-6b1f1f">{t.soon}</p>
              <p className="text-sm text-[#6b6b6b]">{t.soonText}</p>
              <button type="button" onClick={retry} disabled={loading} className="mt-1 flex items-center gap-2 rounded-xl bg-pf-e47105 px-5 py-2.5 text-sm font-bold text-white disabled:opacity-70">
                <RotateCw className={loading ? "h-4 w-4 animate-spin" : "h-4 w-4"} aria-hidden />
                {t.retry}
              </button>
            </div>
          )}
        </div>
      </section>

      {data && (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {stats.map((s) => (
            <div key={s.label} className="flex items-center gap-3 rounded-2xl border border-pf-d4af37/30 bg-white px-3.5 py-3.5 shadow-sm">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-pf-fff1d8 text-pf-e47105">
                <s.icon className="h-5 w-5" aria-hidden />
              </span>
              <span className="min-w-0">
                <span className="block text-2xl font-extrabold leading-tight text-pf-6b1f1f">{s.value}</span>
                <span className="block text-[11px] leading-snug text-[#6b6b6b]">{s.label}</span>
              </span>
            </div>
          ))}
        </div>
      )}

      {data?.invitedBy && (
        <p className="flex items-center gap-2 rounded-2xl border border-pf-d4af37/30 bg-white px-4 py-3 text-sm text-pf-3e1815">
          <UserPlus className="h-4 w-4 shrink-0 text-pf-e47105" aria-hidden />
          {data.invitedBy.name ? (
            <span>
              {`${t.invitedBy}: `}
              <strong key={displayPersonName(data.invitedBy.name, hindi)} className="notranslate" translate="no">{displayPersonName(data.invitedBy.name, hindi)}</strong>
            </span>
          ) : (
            <span>{t.invitedCode}</span>
          )}
        </p>
      )}

      {data?.ledger && <NetworkLevels data={data} me={{ name: me?.name ?? user?.fullName ?? "", photoUrl: me?.photoUrl ?? null, main: me?.main ?? data.isMain }} />}

      <HowItWorks joiner={reward.joiner} owner={reward.owner} />

      {data && (
        <section className="rounded-[28px] border border-pf-e0b94f/40 bg-white p-5 shadow-sm sm:p-7">
          <h3 className="font-serif text-xl font-bold text-pf-6b1f1f">{t.who}</h3>
          {data.people.length === 0 ? (
            <p className="mt-5 rounded-2xl border border-dashed border-pf-d4af37/50 px-4 py-8 text-center text-sm text-[#8a8580]">{t.none}</p>
          ) : (
            <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {data.people.map((person) => (
                <PersonCard key={person.id} person={person} />
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}

const TAB_EN = {
  loading: "Loading…",
  failed: "This could not be loaded.",
  retry: "Try again",
  noRanks: "Ranks will show here once your network starts to grow.",
  rules: "How points are earned",
  rulesText: "Every entry below is worked out with these rates. Your network level 1 is the people who join with your code; level 2 is the people they bring, and so on.",
  welcomeRow: "Joining Shyam Jagat",
  bonusRow: "Joining with someone's code (extra)",
  level: (from: number, to: number) => (from === to ? `Network level ${from}` : `Network levels ${from}–${to}`),
  levelOne: "Network level 1 · joins with your code",
  beyond: (from: number) => `Network level ${from} and beyond`,
  each: (n: number) => `${n} point${n === 1 ? "" : "s"} each`,
  where: "Where your points came from",
  parts: {
    welcome: "Joining points",
    bonus: "Joining bonus",
    direct: "People who used your code",
    chain: "Your wider network",
    main: "Joined without a code",
    milestone: "Rank bonuses",
    seva: "Seva",
    adjustment: "Set by the team",
    promotion: "Offers",
    redeemed: "Used on payments",
    refund: "Given back",
  } as Record<string, string>,
  times: (n: number) => `${n} time${n === 1 ? "" : "s"}`,
};
const TAB_HI: typeof TAB_EN = {
  loading: "लोड हो रहा है…",
  failed: "यह लोड नहीं हो सका।",
  retry: "फिर प्रयास करें",
  noRanks: "आपका नेटवर्क बढ़ने पर रैंक यहाँ दिखेंगी।",
  rules: "अंक कैसे मिलते हैं",
  rulesText: "नीचे का हर अंक इन्हीं दरों से गिना गया है। नेटवर्क स्तर 1 वे लोग हैं जो आपके कोड से जुड़े; स्तर 2 वे जिन्हें वे लाए, और इसी तरह आगे।",
  welcomeRow: "श्याम जगत से जुड़ने पर",
  bonusRow: "किसी के कोड से जुड़ने पर (अतिरिक्त)",
  level: (from, to) => (from === to ? `नेटवर्क स्तर ${from}` : `नेटवर्क स्तर ${from}–${to}`),
  levelOne: "नेटवर्क स्तर 1 · आपके कोड से जुड़ने वाले",
  beyond: (from) => `नेटवर्क स्तर ${from} और आगे`,
  each: (n) => `हर एक पर ${n} अंक`,
  where: "आपके अंक कहाँ से आए",
  parts: {
    welcome: "जुड़ने के अंक",
    bonus: "जुड़ने का बोनस",
    direct: "आपके कोड से जुड़े लोग",
    chain: "आपका बड़ा नेटवर्क",
    main: "बिना कोड के जुड़े",
    milestone: "रैंक बोनस",
    seva: "सेवा",
    adjustment: "टीम द्वारा",
    promotion: "ऑफ़र",
    redeemed: "भुगतान में उपयोग",
    refund: "वापस मिले",
  },
  times: (n) => `${n} बार`,
};

/** The rates, from the rules the team set: one row for each run of network levels that pay the same. */
function PointsRules({ rules }: { rules: NonNullable<ReferralSummary["rules"]> }) {
  const { t, hindi } = useCopy(TAB_EN, TAB_HI);
  const runs: { from: number; to: number; points: number }[] = [];
  rules.levelPoints.forEach((points, i) => {
    const last = runs.at(-1);
    if (last && last.points === points && i > 1) last.to = i + 1;
    else runs.push({ from: i + 1, to: i + 1, points });
  });
  const rows = [
    ...(rules.welcomePoints ? [{ label: t.welcomeRow, points: rules.welcomePoints }] : []),
    ...(rules.referralBonusPoints ? [{ label: t.bonusRow, points: rules.referralBonusPoints }] : []),
    ...runs.filter((r) => r.points > 0).map((r) => ({ label: r.from === 1 && r.to === 1 ? t.levelOne : t.level(r.from, r.to), points: r.points })),
    ...(rules.deeperPoints > 0 ? [{ label: t.beyond(rules.levelPoints.length + 1), points: rules.deeperPoints }] : []),
  ];
  return (
    <section {...asWritten(hindi, "rounded-[28px] border border-pf-e0b94f/40 bg-white p-5 shadow-sm sm:p-7")}>
      <h3 className="font-serif text-xl font-bold text-pf-6b1f1f">{t.rules}</h3>
      <p className="mt-1 text-sm text-[#6b6b6b]">{t.rulesText}</p>
      <ul className="mt-4 grid gap-2 sm:grid-cols-2">
        {rows.map((r) => (
          <li key={r.label} className="flex items-center justify-between gap-3 rounded-xl bg-[#fffaf2] px-3.5 py-2.5 text-sm">
            <span className="text-pf-3e1815">{r.label}</span>
            <span className="shrink-0 font-extrabold text-[#1e7b3a]">{`+${r.points}`}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Waiting({ failed, retry }: { failed: boolean; retry: () => void }) {
  const { t } = useCopy(TAB_EN, TAB_HI);
  if (!failed) return <div className="flex justify-center py-16"><Loader2 className="h-7 w-7 animate-spin text-pf-e47105" aria-label={t.loading} /></div>;
  return (
    <div className="flex flex-col items-center gap-3 py-12 text-center">
      <p className="text-sm text-[#6b6b6b]">{t.failed}</p>
      <button type="button" onClick={retry} className="rounded-xl bg-pf-e47105 px-5 py-2.5 text-sm font-bold text-white">{t.retry}</button>
    </div>
  );
}

/** Rewards → My rank: the rank I hold, how far to the next, and the whole ladder. */
export function MyRankTab() {
  const { data, failed, retry } = useReferrals();
  const { t } = useCopy(TAB_EN, TAB_HI);
  if (!data) return <Waiting failed={failed} retry={retry} />;
  if (!data.ledger || !(data.milestones ?? []).length) return <p className="rounded-2xl border border-dashed border-pf-d4af37/50 px-4 py-10 text-center text-sm text-[#8a8580]">{t.noRanks}</p>;
  return (
    <div className="flex flex-col gap-6">
      <Milestones data={data} />
    </div>
  );
}

/** Rewards → Points history: my totals, where they came from, the rates, and every entry with how it was worked out. */
export function PointsHistoryTab() {
  const { data, failed, retry } = useReferrals();
  const { t: s } = useCopy(EN, HI);
  const { t, hindi } = useCopy(TAB_EN, TAB_HI);
  if (!data) return <Waiting failed={failed} retry={retry} />;
  const stats = data.ledger
    ? [
        { icon: Star, label: s.total, value: data.points },
        { icon: Users, label: s.joined, value: data.count },
        { icon: Network, label: s.myNetwork, value: data.network ?? data.count },
        { icon: Share2, label: s.fromNetwork, value: data.referralPoints ?? 0 },
      ]
    : [
        { icon: Star, label: s.total, value: data.points },
        { icon: Users, label: s.joined, value: data.count },
        { icon: Share2, label: s.fromCode, value: data.referralPoints ?? data.points },
        { icon: Gift, label: s.welcome, value: data.welcomeEarned ?? 0 },
      ];
  const parts = Object.entries(data.breakdown?.parts ?? {}).filter(([, v]) => v && v.points !== 0);
  return (
    <div {...asWritten(hindi, "flex flex-col gap-6")}>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((x) => (
          <div key={x.label} className="flex items-center gap-3 rounded-2xl border border-pf-d4af37/30 bg-white px-3.5 py-3.5 shadow-sm">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-pf-fff1d8 text-pf-e47105">
              <x.icon className="h-5 w-5" aria-hidden />
            </span>
            <span className="min-w-0">
              <span className="notranslate block text-2xl font-extrabold leading-tight text-pf-6b1f1f" translate="no">{x.value.toLocaleString("en-IN")}</span>
              <span className="block text-[11px] leading-snug text-[#6b6b6b]">{x.label}</span>
            </span>
          </div>
        ))}
      </div>
      {parts.length > 0 && (
        <section className="rounded-[28px] border border-pf-e0b94f/40 bg-white p-5 shadow-sm sm:p-7">
          <h3 className="font-serif text-xl font-bold text-pf-6b1f1f">{t.where}</h3>
          <ul className="mt-4 grid gap-2 sm:grid-cols-2">
            {parts.map(([key, v]) => (
              <li key={key} className="flex items-center justify-between gap-3 rounded-xl bg-[#fffaf2] px-3.5 py-2.5 text-sm">
                <span className="min-w-0">
                  <span className="block font-semibold text-pf-3e1815">{t.parts[key] ?? key}</span>
                  <span className="block text-[11px] text-[#8a8580]">{t.times(v.count)}</span>
                </span>
                <span className={cn("shrink-0 font-extrabold", v.points < 0 ? "text-[#8b1d12]" : "text-[#1e7b3a]")}>{`${v.points > 0 ? "+" : ""}${v.points.toLocaleString("en-IN")}`}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
      {data.rules && <PointsRules rules={data.rules} />}
      {data.ledger && <PointsHistory rules={data.rules} />}
    </div>
  );
}
