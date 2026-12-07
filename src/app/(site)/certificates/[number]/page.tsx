"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { BadgeCheck, CircleAlert, Clock, FileDown, ImageDown, Link2, Loader2, Printer, Share2 } from "lucide-react";
import IssuedCertificateCanvas from "@/components/certificate/IssuedCertificateCanvas";
import { ApiError, certificatesApi, type VerifiedCertificate } from "@/lib/api";
import { CERT_H, CERT_W } from "@/lib/certificate";
import { dateFor, drawIssued, languagesOf, nameIn, startLanguage } from "@/lib/issuedCertificate";
import { canvasToBlob, canvasToJpeg, fileSlug, makePdf, saveFile } from "@/lib/pdf";
import { cn } from "@/lib/utils";
import { useHindiWords } from "@/lib/hindi";
import { useLocale } from "@/lib/useLocale";

const STATE: Record<VerifiedCertificate["status"], { tone: "good" | "wait" | "bad" }> = {
  issued: { tone: "good" },
  pending: { tone: "wait" },
  revoked: { tone: "bad" },
  replaced: { tone: "bad" },
  ended: { tone: "bad" },
};

/**
 * A certificate by its number. Anyone holding the number (or scanning its QR code) can check whose it is, what it is for and
 * whether it still stands; it can be seen in each language it has words for, and saved, printed or shared while it is valid.
 */
export default function CertificatePage({ params }: { params: { number: string } }) {
  const [found, setCertificate] = useState<VerifiedCertificate | null>(null);
  const site = useLocale();
  const [error, setError] = useState<string | null>(null);
  const [lang, setLang] = useState<string | null>(null);
  const [canvas, setCanvas] = useState<HTMLCanvasElement | null>(null);
  const [busy, setBusy] = useState<"pdf" | "png" | "print" | "share" | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [printable, setPrintable] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    certificatesApi
      .verify(params.number)
      .then((found) => {
        if (cancelled) return;
        setCertificate(found);
        setLang(startLanguage(found, new URLSearchParams(window.location.search).get("lang") ?? site));
      })
      .catch((err) => !cancelled && setError(err instanceof ApiError ? err.message : "The certificate could not be checked. Please try again."));
    return () => {
      cancelled = true;
    };
    // the site's language is followed by the effect below; this one only fetches
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.number]);

  // The certificate follows the website's language: switching the site to Hindi shows it in Hindi, if it has Hindi words.
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("lang")) return; // a link asking for a language keeps it
    if (found && languagesOf(found).some((l) => l.code === site)) setLang(site);
  }, [site, found]);

  // In Hindi the holder's name is written in Hindi too, spelled by the page translation (a spelling the holder saved wins).
  const say = useHindiWords([found?.holder], lang === "hi" && Boolean(found && !found.holderNames?.hi?.trim()));
  const certificate = useMemo(
    () => (found && lang === "hi" && !found.holderNames?.hi?.trim() && say(found.holder) !== found.holder ? { ...found, holderNames: { ...found.holderNames, hi: say(found.holder) } } : found),
    [found, lang, say],
  );
  const languages = useMemo(() => (certificate ? languagesOf(certificate) : []), [certificate]);

  // printing shows the certificate alone, at its full size, on an A4 sheet lying on its side
  useEffect(() => {
    if (!printable) return;
    const done = () => setPrintable(null);
    window.addEventListener("afterprint", done);
    const timer = window.setTimeout(() => window.print(), 50);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("afterprint", done);
    };
  }, [printable]);

  if (error) {
    return (
      <div className="flex min-h-[420px] flex-col items-center justify-center gap-4 px-6 text-center">
        <CircleAlert className="h-10 w-10 text-[#8b1d12]" aria-hidden />
        <h1 className="font-serif text-3xl font-bold text-[#3e1815]">{"Certificate not found"}</h1>
        <p className="max-w-[460px] text-sm text-[#595656]">{error}</p>
        <Link href="/" className="rounded-lg border border-primary px-6 py-3 text-sm font-bold text-primary">
          {"Go to the home page"}
        </Link>
      </div>
    );
  }

  if (!certificate || !lang) {
    return (
      <div role="status" className="flex h-[420px] items-center justify-center gap-2 text-[#8c8c8c]">
        <Loader2 className="h-5 w-5 animate-spin" aria-hidden />
        {"Checking the certificate…"}
      </div>
    );
  }

  const valid = certificate.status === "issued";
  const tone = STATE[certificate.status].tone;
  const slug = `shyam-jagat-${fileSlug(certificate.holder) || "certificate"}-${certificate.number.toLowerCase()}`;
  const link = certificate.verifyUrl || (typeof window !== "undefined" ? window.location.href.split("?")[0] : "");

  async function full() {
    return drawIssued(certificate!, lang!, 1);
  }

  async function save(kind: "pdf" | "png") {
    setBusy(kind);
    setNote(null);
    try {
      const drawn = await full();
      if (kind === "png") saveFile(await canvasToBlob(drawn), `${slug}.png`);
      else saveFile(makePdf(297, 210, [{ jpeg: await canvasToJpeg(drawn), pixelWidth: CERT_W, pixelHeight: CERT_H, x: 0, y: 0, width: 297, height: 210 }]), `${slug}.pdf`);
    } catch {
      setNote("The file could not be made. Please try again.");
    } finally {
      setBusy(null);
    }
  }

  async function print() {
    setBusy("print");
    try {
      setPrintable((await full()).toDataURL("image/jpeg", 0.92));
    } catch {
      setNote("The certificate could not be prepared for printing.");
    } finally {
      setBusy(null);
    }
  }

  async function share() {
    setNote(null);
    const text = `${certificate!.typeNames[lang!] ?? certificate!.typeName}: ${nameIn(certificate!, lang!)}. Jai Shri Shyam 🙏`;
    try {
      if (canvas && navigator.canShare) {
        setBusy("share");
        const file = new File([await canvasToBlob(canvas)], `${slug}.png`, { type: "image/png" });
        if (navigator.canShare({ files: [file] })) {
          await navigator.share({ files: [file], text: `${text} ${link}` });
          return;
        }
      }
      if (navigator.share) {
        await navigator.share({ title: certificate!.typeName, text, url: link });
        return;
      }
      await navigator.clipboard.writeText(link);
      setNote("The link is copied. Paste it wherever you want to share it.");
    } catch (err) {
      if (!(err instanceof DOMException && err.name === "AbortError")) setNote("Sharing did not open. Use the download buttons instead.");
    } finally {
      setBusy(null);
    }
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(link);
      setNote("The link is copied.");
    } catch {
      setNote(link);
    }
  }

  const banner = {
    good: "This certificate is genuine and valid.",
    wait: "This certificate is waiting for the team's approval, so it is not valid yet.",
    bad:
      certificate.status === "replaced"
        ? `This certificate was replaced${certificate.endedAt ? ` on ${dateFor(certificate.endedAt, "en")}` : ""}. Its replacement is below.`
        : certificate.status === "ended"
          ? `This certificate stopped counting${certificate.endedAt ? ` on ${dateFor(certificate.endedAt, "en")}` : ""}: ${certificate.endedBecause ?? "what it records has ended."}`
          : `This certificate was revoked${certificate.endedAt ? ` on ${dateFor(certificate.endedAt, "en")}` : ""} and is no longer valid.`,
  }[tone];

  return (
    <div className="flex flex-col items-center gap-6 bg-cream px-4 py-10 sm:px-6 lg:py-14">
      {printable && (
        <>
          <style>{`@media print {
            @page { size: A4 landscape; margin: 0; }
            html, body { height: 210mm !important; overflow: hidden !important; }
            body * { visibility: hidden !important; }
            #sj-print, #sj-print * { visibility: visible !important; }
            #sj-print { position: fixed; inset: 0; width: 297mm; height: 210mm; }
          }`}</style>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img id="sj-print" src={printable} alt="" className="hidden print:block" />
        </>
      )}

      <div
        className={cn(
          "flex w-full max-w-[980px] items-center gap-3 rounded-xl px-5 py-3 text-sm font-bold print:hidden",
          tone === "good" && "bg-[#eaf7ee] text-[#1e7b3a]",
          tone === "wait" && "bg-[#fff6e0] text-[#8a5a00]",
          tone === "bad" && "bg-[#fdf0ef] text-[#8b1d12]",
        )}
      >
        {tone === "good" ? <BadgeCheck className="h-5 w-5 shrink-0" aria-hidden /> : tone === "wait" ? <Clock className="h-5 w-5 shrink-0" aria-hidden /> : <CircleAlert className="h-5 w-5 shrink-0" aria-hidden />}
        <span>
          {banner}
          {certificate.replacedBy && (
            <>
              {" "}
              <Link href={`/certificates/${certificate.replacedBy}`} className="underline">
                {"See the new certificate"}
              </Link>
            </>
          )}
        </span>
      </div>

      <div className="grid w-full max-w-[980px] gap-6 lg:grid-cols-[minmax(0,1fr)_280px] lg:items-start print:hidden">
        <div className="flex min-w-0 flex-col gap-3">
          {languages.length > 1 && (
            <div className="notranslate inline-flex w-fit flex-wrap rounded-full bg-[#fff1d8] p-1" role="group" aria-label="Language of the certificate" translate="no">
              {languages.map((l) => (
                <button
                  key={l.code}
                  type="button"
                  onClick={() => setLang(l.code)}
                  aria-pressed={lang === l.code}
                  className={cn("rounded-full px-4 py-1.5 text-sm font-bold", lang === l.code ? "bg-[#e47105] text-white shadow" : "text-[#6b1f1f]")}
                >
                  {l.name}
                </button>
              ))}
            </div>
          )}
          <div className="relative rounded-md p-2.5 shadow-[0_24px_50px_rgba(40,18,6,0.35)] sm:p-4" style={{ background: "linear-gradient(135deg,#8a572c 0%,#4a2a13 30%,#6e4020 55%,#3b200e 100%)" }}>
            <div className="border-2 border-[#d9b45a] bg-white p-1 shadow-[inset_0_0_14px_rgba(0,0,0,0.35)]">
              <IssuedCertificateCanvas certificate={certificate} lang={lang} scale={0.5} onDrawn={setCanvas} />
            </div>
            {!valid && (
              <span className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <span className="-rotate-12 rounded-lg border-[3px] border-[#c0392b] bg-white/70 px-3 py-1 font-serif text-base font-bold text-[#c0392b] sm:border-4 sm:px-6 sm:py-2 sm:text-4xl">
                  {certificate.status === "pending" ? "NOT YET APPROVED" : "NO LONGER VALID"}
                </span>
              </span>
            )}
          </div>
        </div>

        <aside className="flex flex-col gap-4">
          <dl className="flex flex-col gap-2.5 rounded-2xl border border-[#e0b94f]/50 bg-white p-4 text-sm">
            {[
              ["Holder", certificate.holder],
              ["Certificate", certificate.typeName],
              ["For", certificate.title === certificate.typeName ? "" : certificate.title],
              ["Issued on", dateFor(certificate.issuedAt, "en")],
              ["Number", certificate.number],
            ]
              .filter(([, value]) => value)
              .map(([label, value]) => (
              <div key={label}>
                <dt className="text-[11px] font-bold uppercase tracking-wide text-[#8c8c8c]">{label}</dt>
                <dd translate={label === "Holder" || label === "Number" ? "no" : undefined} className={cn("font-semibold text-[#3e1815]", (label === "Holder" || label === "Number") && "notranslate", label === "Number" && "font-mono")}>
                  {value}
                </dd>
              </div>
            ))}
            {certificate.eventSlug && (
              <Link href={`/events/${certificate.eventSlug}`} className="text-sm font-bold text-primary hover:underline">
                {"See the event"}
              </Link>
            )}
          </dl>

          {valid && (
            <div className="flex flex-col gap-2.5 rounded-2xl border border-[#e0b94f]/50 bg-white p-4">
              <button type="button" onClick={() => save("pdf")} disabled={busy !== null} className="flex items-center justify-center gap-2 rounded-xl bg-[#6b1f1f] px-4 py-3 text-sm font-bold text-white shadow disabled:opacity-60">
                {busy === "pdf" ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <FileDown className="h-4 w-4" aria-hidden />}
                {"Download PDF (A4)"}
              </button>
              <button type="button" onClick={() => save("png")} disabled={busy !== null} className="flex items-center justify-center gap-2 rounded-xl border border-[#e47105] px-4 py-3 text-sm font-bold text-[#e47105] hover:bg-[#e47105]/10 disabled:opacity-60">
                {busy === "png" ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <ImageDown className="h-4 w-4" aria-hidden />}
                {"Download picture"}
              </button>
              <button type="button" onClick={print} disabled={busy !== null} className="flex items-center justify-center gap-2 rounded-xl border border-[#d4af37] px-4 py-3 text-sm font-bold text-[#6b1f1f] hover:bg-[#fff8e6] disabled:opacity-60">
                {busy === "print" ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Printer className="h-4 w-4" aria-hidden />}
                {"Print"}
              </button>
              <button type="button" onClick={share} disabled={busy !== null || !canvas} className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#f47700] to-[#ff9417] px-4 py-3 text-sm font-bold text-white shadow disabled:opacity-50">
                {busy === "share" ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Share2 className="h-4 w-4" aria-hidden />}
                {"Share"}
              </button>
              <button type="button" onClick={copyLink} className="flex items-center justify-center gap-2 text-sm font-bold text-[#6b1f1f] hover:underline">
                <Link2 className="h-4 w-4" aria-hidden />
                {"Copy the link"}
              </button>
              {note && (
                <p role="status" className="text-sm font-medium text-[#7a4a00]">
                  {note}
                </p>
              )}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
