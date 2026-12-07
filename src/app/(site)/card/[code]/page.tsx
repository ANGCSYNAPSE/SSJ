"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { Check, Download, Link2, Loader2, Share2 } from "lucide-react";
import { ApiError, cardApi, type MemberCardData } from "@/lib/api";
import { CardPair, downloadCardPicture, shareCardLink } from "@/components/card/MemberCard";
import HangingCards from "@/components/card/HangingCards";
import { SocialIcons } from "@/components/profile/socialLinks";
import { siteOrigin } from "@/lib/constants";
import { asWritten, useCopy, useHindiWords } from "@/lib/hindi";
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
  const say = useHindiWords([card?.name, card?.bio], hindi);
  const [busy, setBusy] = useState(false);
  const exportRef = useRef<HTMLDivElement>(null);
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

  async function save() {
    if (!card || !exportRef.current) return;
    setBusy(true);
    try {
      await downloadCardPicture(exportRef.current, card.name);
    } catch {
      setNote("noSave");
    } finally {
      setBusy(false);
    }
  }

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
                <p key={say(card.name)} className="mt-1 text-[#595656]">{t.belongs(say(card.name))}</p>
              </div>

              <div className="w-full max-w-[760px]">
                <HangingCards card={card} url={url} />
              </div>

              {(card.bio || Object.keys(card.links ?? {}).length > 0) && (
                <div className="flex max-w-[520px] flex-col items-center gap-4 rounded-2xl border border-[#d4af37]/30 bg-white px-8 py-6">
                  {card.bio && <p key={say(card.bio)} className="font-serif text-lg italic leading-relaxed text-[#3e1815]">{say(card.bio)}</p>}
                  <SocialIcons links={card.links} size={46} className="justify-center" />
                </div>
              )}

              <div className="flex flex-wrap items-center justify-center gap-3">
                <button type="button" onClick={share} className="flex items-center gap-2 rounded-lg bg-[#e47105] px-5 py-3 text-sm font-bold text-white shadow transition-opacity hover:opacity-90">
                  <Share2 className="h-4 w-4" aria-hidden />
                  {t.share}
                </button>
                <button type="button" onClick={save} disabled={busy} className="flex items-center gap-2 rounded-lg border border-[#e47105] px-5 py-3 text-sm font-bold text-[#e47105] transition-colors hover:bg-[#e47105]/10 disabled:opacity-60">
                  {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Download className="h-4 w-4" aria-hidden />}
                  {t.save}
                </button>
              </div>
              {note && (
                <p key={note} className="flex items-center gap-1.5 text-sm text-green-700">
                  {note === "copied" && <Check className="h-4 w-4" aria-hidden />}
                  {t[note]}
                </p>
              )}

              <div className="mt-4 flex flex-col items-center gap-3 rounded-2xl border border-[#d4af37]/30 bg-white px-8 py-7">
                <Link2 className="h-6 w-6 text-[#e47105]" aria-hidden />
                <p className="max-w-[420px] text-[#595656]">{t.invite}</p>
                {card.referralCode && (
                  <p className="text-sm text-[#6b4f4f]">
                    {`${t.referral}: `}
                    <strong className="notranslate tracking-[0.18em] text-[#6b1f1f]" translate="no">{card.referralCode}</strong>
                  </p>
                )}
                <Link href={card.referralCode ? `/signup?ref=${card.referralCode}` : "/signup"} className="rounded-lg bg-[#e47105] px-6 py-3 text-sm font-bold text-white transition-opacity hover:opacity-90">{t.join}</Link>
              </div>

              {/* Kept off-screen: this is the picture that "Save as picture" downloads. */}
              <div aria-hidden style={{ position: "fixed", left: -10000, top: 0 }}>
                <div ref={exportRef}>
                  <CardPair card={card} url={url} forExport />
                </div>
              </div>
            </>
          )}
        </div>
      </section>
      <AdSlot format="slim" />
    </>
  );
}
