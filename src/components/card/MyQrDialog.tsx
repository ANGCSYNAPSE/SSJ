"use client";

import { useEffect, useState } from "react";
import { ArrowLeft, Check, Download, Loader2, Share2, X } from "lucide-react";
import { ApiError, cardApi, type MyCard } from "@/lib/api";
import ContactCard from "@/components/card/ContactCard";
import { shareCardLink, useQr } from "@/components/card/MemberCard";
import { siteOrigin } from "@/lib/constants";

/** Their card's link, on this website's own address. (The server's copy depends on its settings, and once said "localhost".) */
const linkOf = (data: MyCard) => `${siteOrigin()}/card/${data.card.code}`;

/**
 * The QR code on the profile, opened large in the middle of the screen so it can be scanned, shared or saved. Tapping the
 * code shows the small contact card that people see when they scan it.
 */
export default function MyQrDialog({ onClose }: { onClose: () => void }) {
  const [data, setData] = useState<MyCard | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [view, setView] = useState<"qr" | "card">("qr");
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const url = data ? linkOf(data) : null;
  const qr = useQr(url);

  useEffect(() => {
    let cancelled = false;
    cardApi
      .me()
      .then((d) => !cancelled && setData(d))
      .catch((e) => !cancelled && setError(e instanceof ApiError ? e.message : "Could not open your QR code. Please try again."));
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  useEffect(() => {
    if (!note) return;
    const t = window.setTimeout(() => setNote(null), 2200);
    return () => window.clearTimeout(t);
  }, [note]);

  async function share() {
    if (!data || !url) return;
    const result = await shareCardLink(url, data.card.name);
    if (result === "copied") setNote("Link copied.");
    else if (result === "failed") setNote("Could not copy the link.");
  }

  function download() {
    if (!qr || !data) return;
    const a = document.createElement("a");
    a.href = qr;
    a.download = `shyam-jagat-qr-${data.card.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "card"}.png`;
    a.click();
  }

  async function turnOnSharing() {
    setBusy(true);
    try {
      setData(await cardApi.update({ enabled: true }));
      setNote("Your card is shared now.");
    } catch (e) {
      setNote(e instanceof ApiError ? e.message : "Could not turn on sharing.");
    } finally {
      setBusy(false);
    }
  }

  const card = data?.card;

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center overflow-y-auto bg-black/55 p-4 backdrop-blur-[2px]" role="dialog" aria-modal="true" aria-label="My QR code" onClick={onClose}>
      {view === "card" && card ? (
        <div className="flex w-full max-w-[400px] flex-col items-center gap-3 animate-[rankRise_220ms_ease-out]" onClick={(e) => e.stopPropagation()}>
          <ContactCard
            onClose={onClose}
            cardUrl={url ?? undefined}
            card={{
              name: card.name,
              photoUrl: card.photoUrl,
              badges: card.kinds,
              verified: card.verified,
              location: [card.city, card.state].filter(Boolean).join(", ") || card.location,
              since: card.devoteeSince,
              bio: card.bio ?? null,
              links: card.links,
              // what others see: email only when they chose to show it
              contact: data?.showContact ? (card.contact ?? null) : null,
              // your own number, on your own card
              phone: card.contact?.phone ?? null,
              referralCode: card.referralCode ?? null,
              rank: card.rank ?? null,
            }}
          />
          <button type="button" onClick={() => setView("qr")} className="flex items-center gap-1.5 rounded-full bg-white/90 px-4 py-2 text-sm font-bold text-maroon shadow transition hover:bg-white">
            <ArrowLeft className="h-4 w-4" aria-hidden />
            Back to QR code
          </button>
        </div>
      ) : (
        <div className="relative w-full max-w-[360px] overflow-hidden rounded-[28px] bg-white text-center shadow-2xl animate-[rankRise_220ms_ease-out]" onClick={(e) => e.stopPropagation()}>
          <div className="bg-gradient-to-br from-[#5a1414] via-[#7d2412] to-[#b5470d] px-6 pb-14 pt-6 text-white">
            <button type="button" onClick={onClose} aria-label="Close" className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full bg-white/15 transition hover:bg-white/25">
              <X className="h-5 w-5" />
            </button>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#ffd66b]">Jai Shri Shyam</p>
            <h2 className="mt-1 font-serif text-xl font-bold">{card?.name ?? "My QR code"}</h2>
            <p className="mt-0.5 text-xs text-white/75">Scan to see my card</p>
          </div>

          <div className="-mt-10 px-6 pb-6">
            <button
              type="button"
              onClick={() => card && setView("card")}
              disabled={!card}
              aria-label="Open my card"
              title="Tap to open my card"
              className="mx-auto flex aspect-square w-full max-w-[250px] items-center justify-center rounded-2xl border border-[#e0b94f]/50 bg-white p-3 shadow-[0_12px_28px_rgba(62,24,21,0.18)] transition hover:-translate-y-0.5 hover:shadow-[0_16px_34px_rgba(62,24,21,0.22)]"
            >
              {error ? (
                <span className="px-2 text-sm text-red-700">{error}</span>
              ) : qr ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={qr} alt="QR code for my card" className="h-full w-full rounded-lg" />
              ) : (
                <Loader2 className="h-8 w-8 animate-spin text-[#e47105]" aria-label="Loading" />
              )}
            </button>
            <p className="mt-2 text-xs text-[#8a8580]">Tap the code to see your card</p>

            {data && !data.enabled && (
              <div className="mt-3 rounded-xl bg-[#fff1d8] px-3 py-2.5 text-left text-xs text-[#7a4a12]">
                Your card is private, so the code will not open for others yet.{" "}
                <button type="button" onClick={() => void turnOnSharing()} disabled={busy} className="font-bold text-[#e47105] underline disabled:opacity-60">
                  Share my card
                </button>
              </div>
            )}

            <div className="mt-4 flex gap-2">
              <button type="button" onClick={() => void share()} disabled={!url} className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#e47105] to-[#f0a030] py-3 text-sm font-bold text-white shadow transition hover:brightness-105 disabled:opacity-60">
                <Share2 className="h-4 w-4" aria-hidden />
                Share
              </button>
              <button type="button" onClick={download} disabled={!qr} className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#e8d7bf] py-3 text-sm font-bold text-maroon transition hover:border-[#e47105] disabled:opacity-60">
                <Download className="h-4 w-4" aria-hidden />
                Save
              </button>
            </div>
            {note && (
              <p className="mt-3 flex items-center justify-center gap-1 text-xs font-semibold text-[#1e7b3a]" role="status">
                <Check className="h-3.5 w-3.5" aria-hidden />
                {note}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
