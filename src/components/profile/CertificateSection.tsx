"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Eye, Loader2, Lock } from "lucide-react";
import CertificateDialog, { LanguageSwitch } from "@/components/certificate/CertificateDialog";
import CertificatePreview from "@/components/certificate/CertificatePreview";
import DesignPicker from "@/components/certificate/DesignPicker";
import { memberIdOf } from "@/components/card/MemberCard";
import Ornament from "@/components/ui/Ornament";
import { cardApi, type MyCard } from "@/lib/api";
import { asDesign, type CertificateDesign, type CertificateLang } from "@/lib/certificate";
import { siteOrigin } from "@/lib/constants";
import { asWritten, useCopy, useHindiWords } from "@/lib/hindi";

/** Who receives a certificate: those who have joined, as members or as approved volunteers. */
export const hasCertificate = (kinds: string[]) => kinds.includes("Member") || kinds.includes("Volunteer");

const CHOICE = "ssj-certificate-design";

const EN = {
  title: "My Certificate of Appreciation",
  intro: "With love from the Shyam Jagat family. Choose a design, then print it and frame it, or share your joy with others.",
  preview: "Preview",
  previewMine: "Preview my certificate",
  previewAll: "Preview, print and share",
  choose: "Choose your design",
  failed: "Your certificate could not be loaded.",
  retry: "Try again",
  locked: "Your certificate is ready for you as soon as you become a member (or an approved volunteer) of Shyam Jagat.",
  join: "Become a member",
  loading: "Loading",
};

const HI: typeof EN = {
  title: "मेरा सम्मान पत्र",
  intro: "श्याम जगत परिवार की ओर से स्नेह सहित। कोई डिज़ाइन चुनें, उसे प्रिंट करके फ़्रेम में लगाएँ, या अपनी खुशी सबके साथ साझा करें।",
  preview: "पूर्वावलोकन",
  previewMine: "मेरा प्रमाणपत्र देखें",
  previewAll: "देखें, प्रिंट करें और साझा करें",
  choose: "अपना डिज़ाइन चुनें",
  failed: "आपका प्रमाणपत्र नहीं खुल सका।",
  retry: "फिर प्रयास करें",
  locked: "श्याम जगत के सदस्य (या स्वीकृत स्वयंसेवक) बनते ही आपका प्रमाणपत्र तैयार हो जाएगा।",
  join: "सदस्य बनें",
  loading: "खुल रहा है",
};

/**
 * The member's certificate of appreciation: choose one of the designs, open the preview, and from there print it or post it.
 */
export default function CertificateSection({ syncKey }: { syncKey?: string }) {
  const [data, setData] = useState<MyCard | null>(null);
  const [failed, setFailed] = useState(false);
  const { t, hindi } = useCopy(EN, HI);
  const [picked, setLang] = useState<CertificateLang>("en");
  const lang: CertificateLang = hindi ? "hi" : picked;
  const [design, setDesign] = useState<CertificateDesign>("shyam");
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [origin, setOrigin] = useState("");

  const load = useCallback(() => {
    cardApi
      .me()
      .then((next) => {
        setData(next);
        setFailed(false);
      })
      .catch(() => setFailed(true));
  }, []);
  useEffect(() => {
    setOrigin(siteOrigin());
    load();
  }, [load, syncKey]);
  // The design they chose last time.
  useEffect(() => {
    try {
      setDesign(asDesign(window.localStorage.getItem(CHOICE)));
    } catch {
      /* storage blocked: the default design */
    }
  }, []);

  const choose = (next: CertificateDesign) => {
    setDesign(next);
    try {
      window.localStorage.setItem(CHOICE, next);
    } catch {
      /* not remembered, that is all */
    }
  };
  const close = useCallback(() => setOpen(false), []);

  const card = data?.card;
  const say = useHindiWords([card?.name], lang === "hi");
  const name = card ? say(card.name) : "";
  const certificate = useMemo(() => (card ? { name, memberId: memberIdOf(card), since: card.memberSince, city: card.city ?? card.location } : null), [card, name]);

  if (!data || !card) {
    return failed ? (
      <div className="rounded-2xl border border-[#d4af37]/30 bg-white p-6 text-center text-sm text-[#595656]">
        <span key={String(hindi)} {...asWritten(hindi)}>{`${t.failed} `}</span>
        <button type="button" onClick={load} className="font-bold text-[#e47105] hover:underline">{t.retry}</button>
      </div>
    ) : (
      <div className="flex justify-center py-10"><Loader2 className="h-6 w-6 animate-spin text-[#e47105]" aria-label={t.loading} /></div>
    );
  }

  const shell = "relative overflow-hidden rounded-[28px] border border-[#e0b94f]/40 bg-white p-5 shadow-[0_16px_40px_rgba(107,31,31,0.08)] sm:p-8";
  const heading = (
    <>
      <span aria-hidden className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-[#e47105] via-[#ffd04f] to-[#e47105]" />
      <h2 className="font-serif text-2xl font-bold text-[#6b1f1f]">{t.title}</h2>
      <Ornament className="mt-2" />
    </>
  );

  if (!hasCertificate(card.kinds)) {
    return (
      <section key={String(hindi)} {...asWritten(hindi, shell)}>
        {heading}
        <div className="mt-5 flex flex-col items-center gap-3 rounded-2xl border border-dashed border-[#d4af37]/60 bg-[#fffbf3] px-5 py-8 text-center">
          <Lock className="h-6 w-6 text-[#b8860b]" aria-hidden />
          <p className="max-w-[460px] text-sm leading-relaxed text-[#595656]">{t.locked}</p>
          <Link href="/complete-registration" className="rounded-xl bg-[#e47105] px-5 py-3 text-sm font-bold text-white">{t.join}</Link>
        </div>
      </section>
    );
  }

  // The link that goes with a post: the certificate's page while it is public, otherwise an invitation to join.
  const link = data.enabled ? `${origin}/certificate/${card.code}?design=${design}` : `${origin}/signup${card.referralCode ? `?ref=${card.referralCode}` : ""}`;

  async function makePublic(enabled: boolean) {
    setBusy(true);
    try {
      setData(await cardApi.update({ enabled }));
    } catch {
      /* the tick box simply stays as it was */
    } finally {
      setBusy(false);
    }
  }

  return (
    <section key={String(hindi)} {...asWritten(hindi, shell)}>
      {heading}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-[560px] text-sm leading-relaxed text-[#595656]">{t.intro}</p>
        <LanguageSwitch value={lang} onChange={setLang} />
      </div>

      {certificate && (
        <>
          <button type="button" onClick={() => setOpen(true)} aria-label={t.previewMine} className="group relative mx-auto mt-5 block w-full max-w-[640px] overflow-hidden rounded-xl border border-[#e0b94f]/60 shadow-[0_18px_44px_rgba(61,10,10,0.18)]">
            <CertificatePreview data={certificate} lang={lang} design={design} scale={0.36} />
            <span className="absolute inset-0 flex items-center justify-center bg-black/0 transition-colors group-hover:bg-black/25">
              <span className="flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-bold text-[#6b1f1f] opacity-0 shadow-lg transition-opacity group-hover:opacity-100">
                <Eye className="h-4 w-4" aria-hidden />
                {t.preview}
              </span>
            </span>
          </button>
          <button type="button" onClick={() => setOpen(true)} className="mx-auto mt-4 flex w-full max-w-[640px] items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#f47700] to-[#ff9417] px-5 py-3.5 text-sm font-bold text-white shadow-[0_10px_24px_rgba(244,119,0,0.35)] transition-transform hover:-translate-y-0.5">
            <Eye className="h-4 w-4" aria-hidden />
            {t.previewAll}
          </button>

          <h3 className="mb-3 mt-7 font-serif text-lg font-bold text-[#6b1f1f]">{t.choose}</h3>
          <DesignPicker data={certificate} lang={lang} value={design} onChoose={choose} />

          {open && (
            <CertificateDialog data={certificate} lang={lang} onLang={setLang} design={design} onDesign={choose} link={link} isPublic={data.enabled} onPublic={makePublic} busy={busy} onClose={close} />
          )}
        </>
      )}
    </section>
  );
}
