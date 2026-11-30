"use client";

import { useEffect, useRef, useState } from "react";
import { Download, EyeOff, Link2, Loader2, Lock, Printer, QrCode, Share2 } from "lucide-react";
import { ApiError, cardApi, type MyCard } from "@/lib/api";
import { CardPair, downloadCardPicture, downloadCardPrint, shareCardLink } from "@/components/card/MemberCard";
import HangingCards from "@/components/card/HangingCards";
import { Mandala } from "@/components/seva/DharmaIcons";
import Ornament from "@/components/ui/Ornament";
import { siteOrigin } from "@/lib/constants";
import { cn } from "@/lib/utils";

/**
 * The person's own digital card on their profile: the card hangs from a rail by its cords, with its QR code on the back, and the
 * switch that makes it shareable. While sharing is off, the card's link opens nothing for anyone else, and the QR says so. Once
 * on, they can share the link or save the card as a picture.
 *
 * The link is built from the address of the site the person is on, so the QR and the link always open this site's own card page.
 */
export default function DigitalCardSection({ syncKey, onEdit }: { syncKey?: string; onEdit?: () => void }) {
  const [data, setData] = useState<MyCard | null>(null);
  const [origin, setOrigin] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ kind: "error" | "info"; text: string } | null>(null);
  const exportRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setOrigin(siteOrigin());
    cardApi
      .me()
      .then(setData)
      .catch(() => setMessage({ kind: "error", text: "Could not load your card." }));
  }, []);

  // The page says something on the card changed (name, photo, links...): fetch the card again so it matches at once.
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    cardApi
      .me()
      .then(setData)
      .catch(() => undefined);
  }, [syncKey]);

  async function setSharing(enabled: boolean) {
    setBusy(true);
    setMessage(null);
    try {
      setData(await cardApi.update({ enabled }));
      setMessage({ kind: "info", text: enabled ? "Your card can now be shared." : "Your card is private again." });
    } catch (err) {
      setMessage({ kind: "error", text: err instanceof ApiError ? err.message : "Could not change this. Please try again." });
    } finally {
      setBusy(false);
    }
  }

  async function setShowContact(showContact: boolean) {
    setBusy(true);
    setMessage(null);
    try {
      setData(await cardApi.update({ showContact }));
      setMessage({ kind: "info", text: showContact ? "Your phone and email now show on your card." : "Your phone and email are hidden from your card." });
    } catch (err) {
      setMessage({ kind: "error", text: err instanceof ApiError ? err.message : "Could not change this. Please try again." });
    } finally {
      setBusy(false);
    }
  }

  if (!data) return message ? <p className="text-sm text-red-600">{message.text}</p> : null;

  const link = `${origin || new URL(data.url).origin}/card/${data.card.code}`;
  // What the card could still show, if the person added it.
  const missing = [
    !data.card.photoUrl && "your photo",
    !data.card.location && "your city",
    data.card.memberId && !data.card.address && "your address",
  ].filter(Boolean) as string[];

  async function share() {
    const result = await shareCardLink(link, data!.card.name);
    if (result === "copied") setMessage({ kind: "info", text: "Link copied. Paste it anywhere to share." });
    else if (result === "failed") setMessage({ kind: "error", text: "Could not copy the link." });
  }

  async function save(as: "picture" | "print") {
    if (!exportRef.current) return;
    setBusy(true);
    try {
      await (as === "print" ? downloadCardPrint : downloadCardPicture)(exportRef.current, data!.card.name);
    } catch {
      setMessage({ kind: "error", text: "Could not save the card. Please try again." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="relative isolate overflow-hidden rounded-[28px] border border-[#e0b94f]/40 bg-gradient-to-br from-[#fffdf8] via-[#fff7e6] to-[#fdecc8] p-5 shadow-[0_16px_40px_rgba(107,31,31,0.08)] sm:p-8">
      <span aria-hidden className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-[#e47105] via-[#ffd04f] to-[#e47105]" />
      <Mandala className="gs-spin-slow pointer-events-none absolute -right-24 -top-24 -z-10 h-[360px] w-[360px] text-[#e47105]/15" />
      <Mandala petals={12} className="hl-spin-rev pointer-events-none absolute -bottom-28 -left-24 -z-10 h-[300px] w-[300px] text-[#c2570c]/10" />

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 max-w-[640px]">
          <h2 className="font-serif text-2xl font-bold text-[#6b1f1f]">{"My Membership Card"}</h2>
          <Ornament className="mt-2" />
          <p className="mt-3 text-sm leading-relaxed text-[#595656]">
            {data.enabled
              ? "Your card is shareable. Anyone with the link, or the QR code on the back, can see your name, photo, city, membership number, approved registrations and referral code. Your phone, email and address show to them only if you switch that on below."
              : "Your card is private: only you can see it. Switch sharing on to get a link and a QR code that others can open."}
          </p>
          <p className="mt-2 inline-flex items-center gap-2 rounded-full bg-white/80 px-3.5 py-1.5 text-xs font-semibold text-[#6b1f1f] shadow-sm">
            <QrCode className="h-3.5 w-3.5 text-[#e47105]" aria-hidden />
            {"Your QR code carries the Shyam Jagat logo in its centre."}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setSharing(!data.enabled)}
          disabled={busy}
          className={cn("flex shrink-0 items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold transition-all hover:-translate-y-0.5 disabled:opacity-60", data.enabled ? "border border-[#d4af37]/60 bg-white text-maroon hover:bg-[#fff8ec]" : "bg-gradient-to-r from-[#f47700] to-[#ff9417] text-white shadow-[0_10px_24px_rgba(244,119,0,0.35)]")}
        >
          {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : data.enabled ? <EyeOff className="h-4 w-4" aria-hidden /> : <Share2 className="h-4 w-4" aria-hidden />}
          <span key={String(data.enabled)}>{data.enabled ? "Make it private" : "Turn on sharing"}</span>
        </button>
      </div>

      {!data.enabled && (
        <div className="gs-rise mt-5 flex items-start gap-3 rounded-2xl border border-amber-300/70 bg-amber-50 px-4 py-3.5 text-sm text-amber-900">
          <Lock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          <p>
            <strong>{"The QR code and the link do not open yet."}</strong>
            {" While sharing is off, anyone who scans it sees nothing. Turn sharing on, and the card opens for them."}
          </p>
        </div>
      )}

      {missing.length > 0 && (
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#e0b94f]/60 bg-white px-4 py-3.5 text-sm text-[#3e1815]">
          <p>
            {"To fill your card, add: "}
            <strong>{missing.join(", ")}</strong>
            {"."}
          </p>
          {onEdit && (
            <button type="button" onClick={onEdit} className="rounded-lg bg-[#e47105] px-4 py-2 text-xs font-bold text-white transition-opacity hover:opacity-90">
              {"Add these details"}
            </button>
          )}
        </div>
      )}

      {data.showContact !== undefined && (
        <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-2xl border border-[#e0b94f]/60 bg-white px-4 py-3.5 text-sm text-[#3e1815]">
          <input type="checkbox" checked={data.showContact} disabled={busy} onChange={(e) => setShowContact(e.target.checked)} className="mt-0.5 h-4 w-4 shrink-0 accent-[#e47105]" />
          <span>
            <strong>{"Show my phone, email and address to people I share with"}</strong>
            <span className="mt-0.5 block text-xs text-[#6b4f4f]">{"The card you download or print always carries them. When this is on, anyone with your link sees them too."}</span>
          </span>
        </label>
      )}

      {/* the card, hanging from its rail */}
      <div className="mt-6 rounded-3xl bg-gradient-to-b from-[#f7e7c6]/70 to-[#fbf1da]/60 px-3 pb-10 pt-6 shadow-[inset_0_2px_16px_rgba(107,31,31,0.08)] sm:px-6">
        <HangingCards card={data.card} url={link} locked={!data.enabled} />
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <button type="button" onClick={() => save("print")} disabled={busy} className="flex items-center gap-2 rounded-xl bg-[#6b1f1f] px-5 py-3 text-sm font-bold text-white shadow transition-all hover:-translate-y-0.5 disabled:opacity-60">
          <Printer className="h-4 w-4" aria-hidden />
          {"Download for printing (PDF)"}
        </button>
        <button type="button" onClick={() => save("picture")} disabled={busy} className="flex items-center gap-2 rounded-xl border border-[#e47105] bg-white px-5 py-3 text-sm font-bold text-[#e47105] transition-all hover:-translate-y-0.5 hover:bg-[#e47105]/10 disabled:opacity-60">
          <Download className="h-4 w-4" aria-hidden />
          {"Save as picture"}
        </button>
        {data.enabled && (
          <>
            <button type="button" onClick={share} className="flex items-center gap-2 rounded-xl bg-[#e47105] px-5 py-3 text-sm font-bold text-white shadow transition-all hover:-translate-y-0.5 hover:opacity-95">
              <Share2 className="h-4 w-4" aria-hidden />
              {"Share my card"}
            </button>
            <a href={link} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 px-1 text-sm font-semibold text-[#e47105] hover:underline">
              <Link2 className="h-4 w-4" aria-hidden />
              {"Open my card page"}
            </a>
          </>
        )}
      </div>
      {message && <p className={cn("mt-3 text-sm", message.kind === "error" ? "text-red-600" : "text-green-700")}>{message.text}</p>}

      {/* Kept off-screen: the picture that "Save as picture" downloads. */}
      <div aria-hidden style={{ position: "fixed", left: -10000, top: 0 }}>
        <div ref={exportRef}>
          <CardPair card={data.card} url={link} forExport />
        </div>
      </div>
    </section>
  );
}
