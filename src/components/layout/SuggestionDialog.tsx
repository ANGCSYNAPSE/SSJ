"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { CheckCircle2, Loader2, Send, X } from "lucide-react";
import { ApiError, contactApi } from "@/lib/api";
import { useCopy } from "@/lib/hindi";

const EN = {
  title: "Share a suggestion",
  text: "This website is still being built and some things may not work well yet. Tell us what to fix or add: every suggestion is read by our team.",
  name: "Your name",
  email: "Your email",
  message: "Your suggestion",
  placeholder: "What did not work, or what would you like to see?",
  send: "Send suggestion",
  sending: "Sending…",
  thanks: "Thank you! Your suggestion has reached our team. Jai Shri Shyam!",
  close: "Close",
  failed: "It could not be sent. Please try again.",
};
const HI: typeof EN = {
  title: "अपना सुझाव दें",
  text: "यह वेबसाइट अभी बन रही है, इसमें कुछ कमियाँ हो सकती हैं। बताइए क्या ठीक करें या क्या जोड़ें: हर सुझाव हमारी टीम पढ़ती है।",
  name: "आपका नाम",
  email: "आपका ईमेल",
  message: "आपका सुझाव",
  placeholder: "क्या ठीक से नहीं चला, या आप क्या देखना चाहेंगे?",
  send: "सुझाव भेजें",
  sending: "भेजा जा रहा है…",
  thanks: "धन्यवाद! आपका सुझाव हमारी टीम तक पहुँच गया है। जय श्री श्याम!",
  close: "बंद करें",
  failed: "सुझाव भेजा नहीं जा सका। कृपया फिर से कोशिश करें।",
};

/** A short form for website suggestions. It goes to the team's contact inbox, marked "Website suggestion". */
export default function SuggestionDialog({ onClose }: { onClose: () => void }) {
  const { t } = useCopy(EN, HI);
  const [form, setForm] = useState({ name: "", email: "", message: "" });
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [onClose]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await contactApi.send({ name: form.name.trim(), email: form.email.trim(), subject: "Website suggestion", message: form.message.trim() });
      setDone(true);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.failed);
    } finally {
      setBusy(false);
    }
  };

  const field = "w-full rounded-xl border border-pf-e8d6b8 bg-[#fffaf3] px-3.5 py-2.5 text-sm text-pf-3e1815 outline-none transition focus:border-pf-e47105 focus:ring-2 focus:ring-pf-e47105/20";

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-pf-12060a/60 p-4 backdrop-blur-sm" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={t.title} onClick={(e) => e.stopPropagation()} className="relative w-full max-w-[440px] overflow-hidden rounded-3xl bg-white shadow-2xl">
        <div className="bg-gradient-to-br from-pf-6b1f1f to-pf-a8410d px-6 pb-5 pt-6 text-white">
          <button type="button" onClick={onClose} aria-label={t.close} className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full bg-white/15 transition hover:bg-white/25">
            <X className="h-4 w-4" aria-hidden />
          </button>
          <h2 className="pr-10 font-serif text-2xl font-bold">{t.title}</h2>
          <p className="mt-1.5 text-sm leading-relaxed text-white/85">{t.text}</p>
        </div>
        {done ? (
          <div className="flex flex-col items-center gap-4 px-6 py-8 text-center">
            <CheckCircle2 className="h-12 w-12 text-green-600" aria-hidden />
            <p className="text-sm font-semibold text-pf-3e1815">{t.thanks}</p>
            <button type="button" onClick={onClose} className="rounded-lg bg-pf-e87722 px-6 py-2.5 text-sm font-bold text-white">
              {t.close}
            </button>
          </div>
        ) : (
          <form onSubmit={submit} className="flex flex-col gap-3 px-6 py-5">
            <input required minLength={2} maxLength={100} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder={t.name} aria-label={t.name} autoComplete="name" className={field} />
            <input required type="email" maxLength={200} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder={t.email} aria-label={t.email} autoComplete="email" className={field} />
            <textarea required minLength={5} maxLength={2000} rows={4} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} placeholder={t.placeholder} aria-label={t.message} className={`${field} resize-none`} />
            {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
            <button type="submit" disabled={busy} className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-pf-e47105 to-pf-f0a030 py-3 text-sm font-bold text-white shadow transition hover:brightness-105 disabled:opacity-60">
              {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Send className="h-4 w-4" aria-hidden />}
              {busy ? t.sending : t.send}
            </button>
          </form>
        )}
      </div>
    </div>,
    document.body,
  );
}
