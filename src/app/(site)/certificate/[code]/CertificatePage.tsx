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
import { siteOrigin } from "@/lib/constants";

/** A shared certificate, opened from a post or from the QR code printed on it: it says whether it is genuine. */
export default function CertificatePage({ code }: { code: string }) {
  const [card, setCard] = useState<MemberCardData | null>(null);
  const [state, setState] = useState<"loading" | "missing" | "error" | "ready">("loading");
  const [lang, setLang] = useState<CertificateLang>("hi");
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
    <section className="bg-[#fdf6ec] px-4 py-12 sm:px-6 lg:py-16">
      <div className="mx-auto flex max-w-[900px] flex-col items-center gap-7 text-center">
        {state === "loading" && <Loader2 className="h-8 w-8 animate-spin text-[#e47105]" aria-label="Loading" />}

        {(state === "missing" || state === "error") && (
          <div className="flex max-w-[480px] flex-col items-center gap-3 py-10">
            <h1 className="font-serif text-3xl font-bold text-[#3e1815]">{state === "missing" ? "This certificate cannot be shown" : "We could not open this certificate"}</h1>
            <p className="text-base text-[#595656]">{state === "missing" ? "The link may be wrong, or its owner has not made it public." : "Please check your connection and try again."}</p>
            <Link href="/" className="mt-2 rounded-lg bg-[#e47105] px-6 py-3 text-sm font-bold text-white">{"Go to Shyam Jagat"}</Link>
          </div>
        )}

        {state === "ready" && card && (
          <>
            <div className="flex flex-col items-center gap-2">
              <span className="flex items-center gap-2 rounded-full bg-green-100 px-4 py-1.5 text-sm font-bold text-green-800">
                <BadgeCheck className="h-4 w-4" aria-hidden />
                {"Genuine certificate"}
              </span>
              <h1 className="font-serif text-3xl font-bold text-[#3e1815]">{"Certificate of Appreciation"}</h1>
              <p className="text-[#595656]">
                {"Issued by Shree Shyam Jagat to "}
                <strong className="notranslate" translate="no">{card.name}</strong>
                {" · "}
                <span className="notranslate" translate="no">{memberIdOf(card)}</span>
              </p>
            </div>
            <LanguageSwitch value={lang} onChange={setLang} />
            {design && (
              <div className="w-full overflow-hidden rounded-xl shadow-[0_18px_44px_rgba(61,10,10,0.22)]">
                <CertificatePreview lang={lang} design={design} data={{ name: card.name, memberId: memberIdOf(card), since: card.memberSince, city: card.city ?? card.location, verifyUrl: `${siteOrigin()}/certificate/${code}?design=${design}` }} />
              </div>
            )}
            <div className="flex flex-col items-center gap-3 rounded-2xl border border-[#d4af37]/30 bg-white px-8 py-6">
              <p className="max-w-[420px] text-[#595656]">{"Shyam Jagat is a family of faith and seva. Join us and receive your own certificate and membership card."}</p>
              <Link href={card.referralCode ? `/signup?ref=${card.referralCode}` : "/signup"} className="rounded-lg bg-[#e47105] px-6 py-3 text-sm font-bold text-white hover:opacity-90">{"Join Shyam Jagat"}</Link>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
