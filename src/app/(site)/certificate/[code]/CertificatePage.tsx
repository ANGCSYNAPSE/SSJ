"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { BadgeCheck, Loader2 } from "lucide-react";
import CertificatePreview from "@/components/certificate/CertificatePreview";
import { LanguageSwitch } from "@/components/certificate/CertificateDialog";
import { memberIdOf } from "@/components/card/MemberCard";
import { hasCertificate } from "@/components/profile/CertificateSection";
import { ApiError, cardApi, type MemberCardData } from "@/lib/api";
import { asDesign, type CertificateDesign, type CertificateLang } from "@/lib/certificate";
import { asWritten, useCopy, useHindiWords } from "@/lib/hindi";
import { hindiNumber } from "@/lib/certificate";
import AdSlot from "@/components/ui/AdSlot";

const EN = {
  loading: "Loading",
  hidden: "This certificate cannot be shown",
  broken: "We could not open this certificate",
  hiddenText: "The link may be wrong, or its owner has not made it public.",
  brokenText: "Please check your connection and try again.",
  home: "Go to Shyam Jagat Foundation",
  genuine: "Genuine certificate",
  title: "Certificate of Appreciation",
  issued: "Issued by Shyam Jagat Foundation to",
  invite: "Shyam Jagat Foundation is a family of faith and seva. Join us and receive your own certificate and membership card.",
  join: "Join Shyam Jagat Foundation",
};

const HI: typeof EN = {
  loading: "खुल रहा है",
  hidden: "यह प्रमाणपत्र दिखाया नहीं जा सकता",
  broken: "यह प्रमाणपत्र नहीं खुल सका",
  hiddenText: "लिंक गलत हो सकता है, या इसके स्वामी ने इसे सार्वजनिक नहीं किया है।",
  brokenText: "कृपया अपना इंटरनेट जाँचें और फिर प्रयास करें।",
  home: "श्याम जगत फाउंडेशन पर जाएँ",
  genuine: "असली प्रमाणपत्र",
  title: "सम्मान पत्र",
  issued: "श्याम जगत फाउंडेशन द्वारा प्रदान किया गया:",
  invite: "श्याम जगत फाउंडेशन आस्था और सेवा का परिवार है। हमसे जुड़ें और अपना सम्मान पत्र एवं सदस्यता कार्ड पाएँ।",
  join: "श्याम जगत फाउंडेशन से जुड़ें",
};

/** A shared certificate, opened from a post: it says whether it is genuine. */
export default function CertificatePage({ code }: { code: string }) {
  const [card, setCard] = useState<MemberCardData | null>(null);
  const [state, setState] = useState<"loading" | "missing" | "error" | "ready">("loading");
  const { t, hindi } = useCopy(EN, HI);
  const [picked, setLang] = useState<CertificateLang>("en");
  const lang: CertificateLang = hindi ? "hi" : picked;
  const say = useHindiWords([card?.name], lang === "hi");
  // The design its owner shared, named in the link.
  const [design, setDesign] = useState<CertificateDesign | null>(null);
  useEffect(() => setDesign(asDesign(new URLSearchParams(window.location.search).get("design"))), []);

  useEffect(() => {
    let cancelled = false;
    cardApi
      .get(code)
      .then((data) => {
        if (cancelled) return;
        setCard(data);
        setState(hasCertificate(data.kinds) ? "ready" : "missing");
      })
      .catch((err) => !cancelled && setState(err instanceof ApiError && err.status === 404 ? "missing" : "error"));
    return () => {
      cancelled = true;
    };
  }, [code]);

  return (
    <>
      <section className="bg-[#fdf6ec] px-4 py-12 sm:px-6 lg:py-16">
        <div key={`${hindi}-${state}`} {...asWritten(hindi, "mx-auto flex max-w-[900px] flex-col items-center gap-7 text-center")}>
          {state === "loading" && <Loader2 className="h-8 w-8 animate-spin text-[#e47105]" aria-label={t.loading} />}

          {(state === "missing" || state === "error") && (
            <div className="flex max-w-[480px] flex-col items-center gap-3 py-10">
              <h1 className="font-serif text-3xl font-bold text-[#3e1815]">{state === "missing" ? t.hidden : t.broken}</h1>
              <p className="text-base text-[#595656]">{state === "missing" ? t.hiddenText : t.brokenText}</p>
              <Link href="/" className="mt-2 rounded-lg bg-[#e47105] px-6 py-3 text-sm font-bold text-white">{t.home}</Link>
            </div>
          )}

          {state === "ready" && card && (
            <>
              <div className="flex flex-col items-center gap-2">
                <span className="flex items-center gap-2 rounded-full bg-green-100 px-4 py-1.5 text-sm font-bold text-green-800">
                  <BadgeCheck className="h-4 w-4" aria-hidden />
                  {t.genuine}
                </span>
                <h1 className="font-serif text-3xl font-bold text-[#3e1815]">{t.title}</h1>
                <p className="text-[#595656]">
                  {`${t.issued} `}
                  <strong key={say(card.name)} className="notranslate" translate="no">{hindi ? say(card.name) : card.name}</strong>
                  {" · "}
                  <span className="notranslate" translate="no">{hindi ? hindiNumber(memberIdOf(card)) : memberIdOf(card)}</span>
                </p>
              </div>
              <LanguageSwitch value={lang} onChange={setLang} />
              {design && (
                <div className="w-full overflow-hidden rounded-xl shadow-[0_18px_44px_rgba(61,10,10,0.22)]">
                  <CertificatePreview lang={lang} design={design} data={{ name: lang === "hi" ? say(card.name) : card.name, memberId: memberIdOf(card), since: card.memberSince, city: card.city ?? card.location }} />
                </div>
              )}
              <div className="flex flex-col items-center gap-3 rounded-2xl border border-[#d4af37]/30 bg-white px-8 py-6">
                <p className="max-w-[420px] text-[#595656]">{t.invite}</p>
                <Link href={card.referralCode ? `/signup?ref=${card.referralCode}` : "/signup"} className="rounded-lg bg-[#e47105] px-6 py-3 text-sm font-bold text-white hover:opacity-90">{t.join}</Link>
              </div>
            </>
          )}
        </div>
      </section>
      <AdSlot format="slim" />
    </>
  );
}
