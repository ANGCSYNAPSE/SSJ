"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { Check, Link2, Loader2, Share2 } from "lucide-react";
import { ApiError, cardApi, type MemberCardData } from "@/lib/api";
import { shareCardLink } from "@/components/card/MemberCard";
import ContactCard from "@/components/card/ContactCard";
import { siteOrigin } from "@/lib/constants";
import { displayPersonName, asWritten, useCopy, useHindiWords } from "@/lib/hindi";
import AdSlot from "@/components/ui/AdSlot";

const EN = {
  loading: "Loading",
  hidden: "This card is not available",
  broken: "We could not open this card",
  hiddenText: "The link may be wrong, or its owner has stopped sharing it.",
  brokenText: "Please check your connection and try again.",
  home: "Go to Shyam Jagat Foundation",
  title: "Shyam Jagat Foundation Digital Card",
  belongs: (name: string) => `Jai Shri Shyam. This card belongs to ${name}.`,
  share: "Share this card",
  save: "Save as picture",
  copied: "Link copied.",
  noCopy: "Could not copy the link.",
  noSave: "Could not save the picture. Please try again.",
  invite: "Shyam Jagat Foundation is a community of faith and seva. Join us and get your own card.",
  referral: "Referral code",
  alsoWith: "Also with us",
  seva: "Seva",
  join: "Join Shyam Jagat Foundation",
};

const HI: typeof EN = {
  loading: "खुल रहा है",
  hidden: "यह कार्ड उपलब्ध नहीं है",
  broken: "यह कार्ड नहीं खुल सका",
  hiddenText: "लिंक गलत हो सकता है, या इसके स्वामी ने इसे साझा करना बंद कर दिया है।",
  brokenText: "कृपया अपना इंटरनेट जाँचें और फिर प्रयास करें।",
  home: "श्याम जगत फाउंडेशन पर जाएँ",
  title: "श्याम जगत फाउंडेशन डिजिटल कार्ड",
  belongs: (name) => `जय श्री श्याम। यह कार्ड ${name} का है।`,
  share: "यह कार्ड साझा करें",
  save: "चित्र के रूप में सहेजें",
  copied: "लिंक कॉपी हो गया।",
  noCopy: "लिंक कॉपी नहीं हो सका।",
  noSave: "चित्र सहेजा नहीं जा सका। कृपया फिर प्रयास करें।",
  invite: "श्याम जगत फाउंडेशन आस्था और सेवा का परिवार है। हमसे जुड़ें और अपना कार्ड पाएँ।",
  referral: "रेफ़रल कोड",
  alsoWith: "हमारे साथ और भी",
  seva: "सेवा",
  join: "श्याम जगत फाउंडेशन से जुड़ें",
};

/** A shared card, opened from its link or its QR code. */
export default function SharedCardPage() {
  const params = useParams<{ code: string }>();
  const code = params?.code ?? "";
  const [card, setCard] = useState<MemberCardData | null>(null);
  const [state, setState] = useState<"loading" | "missing" | "error" | "ready">("loading");
  const [note, setNote] = useState<"copied" | "noCopy" | "noSave" | null>(null);
  const { t, hindi } = useCopy(EN, HI);
  const say = useHindiWords([card?.bio], hindi);
  const url = `${siteOrigin()}/card/${code}`;

  useEffect(() => {
    let cancelled = false;
    cardApi
      .get(code)
      .then((data) => {
        if (cancelled) return;
        setCard(data);
        setState("ready");
      })
      .catch((err) => !cancelled && setState(err instanceof ApiError && err.status === 404 ? "missing" : "error"));
    return () => {
      cancelled = true;
    };
  }, [code]);

  const share = useCallback(async () => {
    if (!card) return;
    const result = await shareCardLink(url, card.name);
    setNote(result === "copied" ? "copied" : result === "failed" ? "noCopy" : null);
  }, [card, url]);

  return (
    <>
      <section className="bg-[#fdf6ec] px-6 py-12 lg:py-16">
        <div key={`${hindi}-${state}`} {...asWritten(hindi, "mx-auto flex max-w-[860px] flex-col items-center gap-8 text-center")}>
          {state === "loading" && <Loader2 className="h-8 w-8 animate-spin text-[#e47105]" aria-label={t.loading} />}

          {(state === "missing" || state === "error") && (
            <div className="flex max-w-[460px] flex-col items-center gap-3 py-10">
              <h1 className="font-serif text-3xl font-bold text-[#3e1815]">{state === "missing" ? t.hidden : t.broken}</h1>
              <p className="text-base text-[#595656]">
                {state === "missing" ? t.hiddenText : t.brokenText}
              </p>
              <Link href="/" className="mt-2 rounded-lg bg-[#e47105] px-6 py-3 text-sm font-bold text-white">{t.home}</Link>
            </div>
          )}

          {state === "ready" && card && (
            <>
              <div>
                <h1 className="font-serif text-3xl font-bold text-[#3e1815]">{t.title}</h1>
                <p key={displayPersonName(card.name, hindi)} className="notranslate mt-1 text-[#595656]" translate="no">{t.belongs(displayPersonName(card.name, hindi))}</p>
              </div>

              {/* only what is safe to share: never an address, birthday or family; phone and email only if they chose to show them */}
              <ContactCard
                cardUrl={url}
                className="border border-[#e0b94f]/40"
                card={{
                  name: card.name,
                  photoUrl: card.photoUrl,
                  badges: card.kinds,
                  verified: card.verified,
                  location: [card.city, card.state].filter(Boolean).join(", ") || card.location,
                  memberId: card.devoteeId ?? null,
                  since: card.devoteeSince,
                  bio: card.bio ? say(card.bio) : null,
                  links: card.links,
                  contact: card.contact ?? null,
                  referralCode: card.referralCode ?? null,
                  rank: card.rank ?? null,
                }}
              />

              {/* what else they do with us: their listings and the seva they help with */}
              {((card.listings?.length ?? 0) > 0 || (card.seva?.length ?? 0) > 0) && (
                <div className="flex w-full max-w-[400px] flex-col gap-2 rounded-2xl border border-[#d4af37]/30 bg-white px-5 py-4 text-left">
                  <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#9a7a52]">{t.alsoWith}</p>
                  {card.listings?.map((l) => (
                    <p key={l.id} className="text-sm text-[#3e1815]">
                      <strong>{l.label}</strong>
                      {l.name && <span translate="no" className="notranslate">{` · ${l.name}`}</span>}
                      {l.city && <span className="text-[#8c8c8c]">{` · ${l.city}`}</span>}
                    </p>
                  ))}
                  {(card.seva?.length ?? 0) > 0 && <p className="text-sm text-[#3e1815]">{`${t.seva}: ${card.seva!.join(", ")}`}</p>}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-center gap-3">
                <button type="button" onClick={share} className="flex items-center gap-2 rounded-lg bg-[#e47105] px-5 py-3 text-sm font-bold text-white shadow transition-opacity hover:opacity-90">
                  <Share2 className="h-4 w-4" aria-hidden />
                  {t.share}
                </button>
              </div>
              {note && (
                <p key={note} className="flex items-center gap-1.5 text-sm text-green-700">
                  {note === "copied" && <Check className="h-4 w-4" aria-hidden />}
                  {t[note]}
                </p>
              )}

              {!card.referralCode && (
              <div className="mt-4 flex flex-col items-center gap-3 rounded-2xl border border-[#d4af37]/30 bg-white px-8 py-7">
                <Link2 className="h-6 w-6 text-[#e47105]" aria-hidden />
                <p className="max-w-[420px] text-[#595656]">{t.invite}</p>
                <Link href="/signup" className="rounded-lg bg-[#e47105] px-6 py-3 text-sm font-bold text-white transition-opacity hover:opacity-90">{t.join}</Link>
              </div>
              )}
            </>
          )}
        </div>
      </section>
      <AdSlot format="slim" />
    </>
  );
}
