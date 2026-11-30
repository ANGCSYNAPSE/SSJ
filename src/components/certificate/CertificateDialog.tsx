"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Facebook, FileDown, ImageDown, Instagram, Linkedin, Loader2, MessageCircle, Share2, Smartphone, X } from "lucide-react";
import CertificatePreview from "@/components/certificate/CertificatePreview";
import DesignPicker from "@/components/certificate/DesignPicker";
import { CERT_H, CERT_W, drawCertificate, drawShare, shareCaption, type CertificateData, type CertificateDesign, type CertificateLang, type ShareShape } from "@/lib/certificate";
import { CONTACT } from "@/lib/constants";
import { canvasToBlob, canvasToJpeg, fileSlug, makePdf, saveFile } from "@/lib/pdf";
import { cn } from "@/lib/utils";

type Target = "any" | "status" | "whatsapp" | "instagram" | "linkedin" | "facebook";

const TARGETS: { key: Exclude<Target, "any">; label: string; icon: typeof Share2; colour: string; shape: ShareShape }[] = [
  { key: "whatsapp", label: "WhatsApp", icon: MessageCircle, colour: "#1faa53", shape: "square" },
  { key: "status", label: "WhatsApp status", icon: Smartphone, colour: "#128c7e", shape: "story" },
  { key: "instagram", label: "Instagram", icon: Instagram, colour: "#d62976", shape: "square" },
  { key: "linkedin", label: "LinkedIn", icon: Linkedin, colour: "#0a66c2", shape: "wide" },
  { key: "facebook", label: "Facebook", icon: Facebook, colour: "#1877f2", shape: "square" },
];

export function LanguageSwitch({ value, onChange }: { value: CertificateLang; onChange: (lang: CertificateLang) => void }) {
  return (
    <div className="notranslate inline-flex w-fit rounded-full bg-[#fff1d8] p-1" role="group" aria-label="Language of the certificate" translate="no">
      {(["hi", "en"] as const).map((code) => (
        <button key={code} type="button" onClick={() => onChange(code)} aria-pressed={value === code} className={cn("rounded-full px-4 py-1.5 text-sm font-bold", value === code ? "bg-[#e47105] text-white shadow" : "text-[#6b1f1f]")}>
          {code === "hi" ? "हिंदी" : "English"}
        </button>
      ))}
    </div>
  );
}

/**
 * The certificate opened large, in a picture frame: choose its design and language, save it for printing, and post it. On a
 * phone the post buttons hand the picture to the phone's share sheet, which opens WhatsApp (chat or status), Instagram,
 * LinkedIn and the rest. A computer cannot do that, so the picture is saved and the site opens with the words ready.
 */
export default function CertificateDialog({ data, lang, onLang, design, onDesign, link, isPublic, onPublic, busy, onClose }: {
  data: CertificateData;
  lang: CertificateLang;
  onLang: (lang: CertificateLang) => void;
  design: CertificateDesign;
  onDesign: (design: CertificateDesign) => void;
  /** The address that goes with a post. */
  link: string;
  isPublic: boolean;
  onPublic: (enabled: boolean) => void;
  busy: boolean;
  onClose: () => void;
}) {
  const [canvas, setCanvas] = useState<HTMLCanvasElement | null>(null);
  const [files, setFiles] = useState<Record<ShareShape, File> | null>(null);
  const [saving, setSaving] = useState<"pdf" | "png" | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const slug = `${fileSlug(data.name)}-${design}`;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const before = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = before;
    };
  }, [onClose]);

  // The pictures to post are made as soon as the preview is drawn: a phone only opens its share sheet for a tap, so nothing
  // may be left to wait for when the button is pressed.
  useEffect(() => {
    setFiles(null);
    if (!canvas) return;
    let cancelled = false;
    (async () => {
      const made = await Promise.all(
        (["square", "story", "wide"] as const).map(async (shape) => {
          const blob = await canvasToBlob(drawShare(canvas, shape, lang, CONTACT.website, design));
          return [shape, new File([blob], `shyam-jagat-${shape}-${slug}.png`, { type: "image/png" })] as const;
        }),
      );
      if (!cancelled) setFiles(Object.fromEntries(made) as Record<ShareShape, File>);
    })().catch(() => !cancelled && setNote("The pictures for posting could not be made. You can still download the certificate."));
    return () => {
      cancelled = true;
    };
  }, [canvas, lang, design, slug]);

  const caption = shareCaption(lang, link);
  const copy = () => void navigator.clipboard?.writeText(caption).catch(() => undefined);

  function post(target: Target) {
    if (!files) return;
    const chosen = TARGETS.find((t) => t.key === target);
    const file = files[chosen?.shape ?? "square"];
    setNote(null);
    copy(); // some apps (Instagram) drop the words that come with a picture, so they are on the clipboard too
    if (navigator.canShare?.({ files: [file] })) {
      navigator.share({ files: [file], text: caption }).catch((err) => {
        if (!(err instanceof DOMException && err.name === "AbortError")) setNote("The share sheet could not open. Use “Download picture” and post it from the app.");
      });
      if (target === "instagram") setNote("Choose Instagram in the list. The words are copied: paste them as your caption.");
      if (target === "status") setNote("Choose WhatsApp, then “My status”.");
      return;
    }
    // A computer: open the site first (a browser allows a new tab only straight from the click), then save the picture.
    const open = (url: string) => window.open(url, "_blank", "noopener,noreferrer");
    if (target === "whatsapp" || target === "status") open(`https://wa.me/?text=${encodeURIComponent(caption)}`);
    if (target === "linkedin") open(`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(link)}`);
    if (target === "facebook") open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(link)}`);
    if (target === "instagram") open("https://www.instagram.com/");
    saveFile(file, file.name);
    setNote("The picture is saved and the words are copied. Attach the picture to your post and paste the words.");
  }

  /** The saved files are drawn afresh at the full printing size. */
  async function save(kind: "pdf" | "png") {
    setSaving(kind);
    setNote(null);
    try {
      const full = await drawCertificate(data, lang, design, 1);
      if (kind === "png") saveFile(await canvasToBlob(full), `shyam-jagat-certificate-${slug}.png`);
      else saveFile(makePdf(297, 210, [{ jpeg: await canvasToJpeg(full), pixelWidth: CERT_W, pixelHeight: CERT_H, x: 0, y: 0, width: 297, height: 210 }]), `shyam-jagat-certificate-${slug}.pdf`);
    } catch {
      setNote("Could not make the file. Please try again.");
    } finally {
      setSaving(null);
    }
  }

  return createPortal(
    <div className="fixed inset-0 z-[95] overflow-y-auto bg-[#12060a]/85 p-3 backdrop-blur-sm sm:p-6" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-label="Certificate preview" className="mx-auto flex max-w-[1240px] flex-col gap-5 rounded-3xl bg-[#fffaf1] p-4 shadow-2xl sm:p-6">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-serif text-2xl font-bold text-[#6b1f1f]">{"Certificate preview"}</h2>
          <div className="flex items-center gap-3">
            <LanguageSwitch value={lang} onChange={onLang} />
            <button type="button" onClick={onClose} aria-label="Close" className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#3e1815] shadow hover:bg-[#fdf0d5]">
              <X className="h-5 w-5" />
            </button>
          </div>
        </header>

        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
          <div className="flex min-w-0 flex-col gap-4">
            {/* The picture frame shows how it will look on a wall; the files are the certificate itself. */}
            <div className="rounded-md p-3 shadow-[0_24px_50px_rgba(40,18,6,0.45)] sm:p-5" style={{ background: "linear-gradient(135deg,#8a572c 0%,#4a2a13 30%,#6e4020 55%,#3b200e 100%)" }}>
              <div className="border-2 border-[#d9b45a] bg-white p-1 shadow-[inset_0_0_14px_rgba(0,0,0,0.35)] sm:p-1.5">
                <CertificatePreview data={data} lang={lang} design={design} scale={0.5} onDrawn={setCanvas} />
              </div>
            </div>
            {/* The small pictures keep the plain address in their QR code, so choosing a design does not draw them all again. */}
            <DesignPicker data={{ ...data, verifyUrl: data.verifyUrl.split("?")[0] }} lang={lang} value={design} onChoose={onDesign} className="lg:grid-cols-6" />
          </div>

          <div className="flex flex-col gap-5">
            <section className="flex flex-col gap-2.5 rounded-2xl border border-[#e0b94f]/50 bg-white p-4">
              <h3 className="font-serif text-lg font-bold text-[#6b1f1f]">{"Print and frame"}</h3>
              <button type="button" onClick={() => save("pdf")} disabled={saving !== null} className="flex items-center justify-center gap-2 rounded-xl bg-[#6b1f1f] px-4 py-3 text-sm font-bold text-white shadow disabled:opacity-60">
                {saving === "pdf" ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <FileDown className="h-4 w-4" aria-hidden />}
                <span>{"Download for printing (A4 PDF)"}</span>
              </button>
              <button type="button" onClick={() => save("png")} disabled={saving !== null} className="flex items-center justify-center gap-2 rounded-xl border border-[#e47105] px-4 py-3 text-sm font-bold text-[#e47105] hover:bg-[#e47105]/10 disabled:opacity-60">
                {saving === "png" ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <ImageDown className="h-4 w-4" aria-hidden />}
                <span>{"Download picture"}</span>
              </button>
            </section>

            <section className="flex flex-col gap-2.5 rounded-2xl border border-[#e0b94f]/50 bg-white p-4">
              <h3 className="font-serif text-lg font-bold text-[#6b1f1f]">{"Share as a post"}</h3>
              <button type="button" onClick={() => post("any")} disabled={!files} className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#f47700] to-[#ff9417] px-4 py-3.5 text-sm font-bold text-white shadow-[0_10px_24px_rgba(244,119,0,0.35)] disabled:opacity-50">
                {files ? <Share2 className="h-4 w-4" aria-hidden /> : <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
                {/* One label throughout: words that change here are missed by the page translation and stay in English. */}
                <span>{"Share now"}</span>
              </button>
              <div className="grid grid-cols-2 gap-2">
                {TARGETS.map((t) => (
                  <button key={t.key} type="button" onClick={() => post(t.key)} disabled={!files} className="notranslate flex items-center justify-center gap-1.5 rounded-xl px-2 py-2.5 text-[12.5px] font-bold text-white last:col-span-2 disabled:opacity-50" style={{ background: t.colour }} translate="no">
                    <t.icon className="h-4 w-4 shrink-0" aria-hidden />
                    {t.label}
                  </button>
                ))}
              </div>
              <label className="mt-1 flex cursor-pointer items-start gap-3 text-sm text-[#3e1815]">
                <input type="checkbox" checked={isPublic} disabled={busy} onChange={(e) => onPublic(e.target.checked)} className="mt-0.5 h-4 w-4 shrink-0 accent-[#e47105]" />
                <span>
                  <strong>{"Make my certificate page public"}</strong>
                  <span className="mt-0.5 block text-xs text-[#6b4f4f]">{"Then the link in your post, and the QR code, open a page that confirms it is genuine. This also shares your digital card."}</span>
                </span>
              </label>
              {note && <p role="status" className="text-sm font-medium text-[#7a4a00]">{note}</p>}
            </section>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
