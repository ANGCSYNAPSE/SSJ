"use client";

import { useEffect } from "react";
import { createPortal } from "react-dom";
import { ArrowRight, Loader2, WalletCards, X } from "lucide-react";
import { asWritten, useCopy } from "@/lib/hindi";

const EN = {
  title: "Online payment is not working just now",
  text: "Please skip the payment for now. No money will be taken, and you can pay the registration fee later from your profile.",
  skip: "Skip for now",
  close: "Go back",
  closeLabel: "Close",
};

const HI: typeof EN = {
  title: "ऑनलाइन भुगतान अभी काम नहीं कर रहा है",
  text: "कृपया अभी भुगतान छोड़ दें। कोई राशि नहीं ली जाएगी, और आप पंजीकरण शुल्क बाद में अपनी प्रोफ़ाइल से दे सकते हैं।",
  skip: "अभी छोड़ें",
  close: "वापस जाएँ",
  closeLabel: "बंद करें",
};

/**
 * Shown, while online payment is paused, to anyone who chooses to pay: it says so, and offers to go on without paying.
 * No payment window is opened.
 */
export default function PaymentPausedDialog({ open, busy = false, error, onSkip, onClose }: { open: boolean; busy?: boolean; error?: string | null; onSkip: () => void; onClose: () => void }) {
  const { t, hindi } = useCopy(EN, HI);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !busy && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, busy, onClose]);

  if (!open) return null;

  return createPortal(
    <div className="fixed inset-0 z-[120] flex items-center justify-center bg-[#12060a]/70 p-4 backdrop-blur-sm" onMouseDown={(e) => e.target === e.currentTarget && !busy && onClose()}>
      <div key={String(hindi)} role="alertdialog" aria-modal="true" aria-label={t.title} {...asWritten(hindi, "gs-rise relative w-full max-w-[400px] rounded-3xl border border-[#d4af37]/40 bg-gradient-to-b from-[#fff8ec] to-[#fde9c8] p-6 text-center shadow-[0_30px_80px_rgba(0,0,0,0.45)]")}>
        <button type="button" onClick={onClose} disabled={busy} aria-label={t.closeLabel} className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-white/80 text-maroon hover:bg-white">
          <X className="h-4 w-4" aria-hidden />
        </button>
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#e87722] text-white">
          <WalletCards className="h-7 w-7" aria-hidden />
        </span>
        <h2 className="mt-3 font-serif text-xl font-bold leading-snug text-maroon">{t.title}</h2>
        <p className="mt-2 text-sm leading-relaxed text-[#595656]">{t.text}</p>
        {error && <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
        <div className="mt-5 flex flex-col gap-2">
          <button type="button" onClick={onSkip} disabled={busy} autoFocus className="flex items-center justify-center gap-2 rounded-[14px] bg-gradient-to-r from-[#f47700] to-[#ff9417] py-3 text-base font-bold text-white shadow-md disabled:opacity-60">
            {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <ArrowRight className="h-4 w-4" aria-hidden />}
            {t.skip}
          </button>
          <button type="button" onClick={onClose} disabled={busy} className="rounded-[14px] py-2 text-sm font-semibold text-maroon hover:bg-white/60">
            {t.close}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
