"use client";

import { useEffect, useState } from "react";
import { Check, Loader2, Pencil, X } from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import { ApiError, referralApi, type CodeCheck } from "@/lib/api";
import { useCopy } from "@/lib/hindi";
import { cn } from "@/lib/utils";

const EN = {
  change: "Choose my own code",
  label: "My new code",
  hint: "5 to 12 letters and numbers, e.g. your name: RAMESHJI. Your old code and links keep working.",
  offerHint: (list: string) => `End it with ${list} and whoever joins with your code gets that many bonus points. No other number can go at the end.`,
  suggested: "Suggestions",
  pts: (n: number) => `+${n} pts`,
  checking: "Checking",
  save: "Save code",
  cancel: "Cancel",
  saved: (code: string) => `Done! Your code is now ${code}. Your old code still works.`,
  failed: "Could not change the code. Please try again.",
};

const HI: typeof EN = {
  change: "अपना कोड स्वयं चुनें",
  label: "मेरा नया कोड",
  hint: "5 से 12 अक्षर और अंक, जैसे आपका नाम: RAMESHJI। आपका पुराना कोड और लिंक भी काम करते रहेंगे।",
  offerHint: (list) => `अंत में ${list} लगाएँ, तो आपके कोड से जुड़ने वाले को उतने बोनस अंक मिलेंगे। अंत में कोई और अंक नहीं लग सकता।`,
  suggested: "सुझाव",
  pts: (n) => `+${n} अंक`,
  checking: "जाँच हो रही है",
  save: "कोड सहेजें",
  cancel: "रद्द करें",
  saved: (code) => `हो गया! अब आपका कोड ${code} है। पुराना कोड भी काम करता रहेगा।`,
  failed: "कोड बदला नहीं जा सका। कृपया फिर प्रयास करें।",
};

/** Codes the server keeps for Shyam Jagat Foundation (the same list it checks). */
const RESERVED = /^(ADMIN|ADMINISTRATOR|SHYAMJAGAT|SHYAM|SHRISHYAM|SJADMIN|SUPPORT|HELP|OFFICIAL|TEST|NULL|UNDEFINED|REFERRAL|REFER)$/;

/**
 * Codes made from a person's name, for each offer: Shubham Kumar with 100 -> SHUBH100 (first 5 letters, always first), then
 * SHUBHAM100, SHUBHAMK100, SK100, SH100.
 * Each is 5 to 12 letters and numbers with at least two letters before the number (what the server accepts).
 */
export function suggestCodes(name: string, offers: number[], current = ""): { code: string; offer: number | null }[] {
  const words = name.toUpperCase().normalize("NFKD").replace(/[^A-Z\s]/g, " ").split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const [first, second] = words;
  const bases = [first, first.slice(0, 5), second ? first + second[0] : "", second ? first[0] + second[0] : "", first.slice(0, 2)].filter((b) => b.length >= 2);
  const out: { code: string; offer: number | null }[] = [];
  const add = (code: string, offer: number | null) => {
    if (code.length >= 5 && code.length <= 12 && code !== current && !RESERVED.test(code) && !out.some((o) => o.code === code)) out.push({ code, offer });
  };
  // first: the first 5 letters of the name and each offer (SHUBH100, SHUBH300), then the other shapes
  for (const n of offers) add(`${first.slice(0, 5)}${n}`, n);
  for (const n of offers) for (const b of bases) add(`${b}${n}`, n);
  // plain ones (no offer): the name, or the name and the first letter of the surname
  add(first, null);
  if (second) add(first + second, null);
  return out.slice(0, 8);
}

/**
 * Lets a person pick their own referral code (their name, a lucky number...). Each code belongs to one person only: the
 * server checks it as they type, and their old code keeps bringing people to them.
 */
export default function ReferralCodeEditor({
  current,
  offers = [],
  onChanged,
  startOpen = false,
  onClose,
}: {
  current: string;
  offers?: number[];
  onChanged: (code: string) => void;
  /** Opened straight away (from a pen button elsewhere); onClose is called when it is closed or saved. */
  startOpen?: boolean;
  onClose?: () => void;
}) {
  const { t } = useCopy(EN, HI);
  const { user } = useAuth();
  const suggestions = suggestCodes(user?.fullName ?? "", offers, current);
  const [open, setOpenState] = useState(startOpen);
  const setOpen = (next: boolean) => {
    setOpenState(next);
    if (!next) onClose?.();
  };
  const [value, setValue] = useState("");
  const [check, setCheck] = useState<CodeCheck | null>(null);
  const [checking, setChecking] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  // asked a moment after the person stops typing
  useEffect(() => {
    if (!open || value.length < 5) {
      // also stops a check that was on its way, so "Checking..." never stays on an empty box
      setCheck(null);
      setChecking(false);
      return;
    }
    let cancelled = false;
    setChecking(true);
    const timer = window.setTimeout(() => {
      referralApi
        .checkMine(value)
        .then((result) => !cancelled && setCheck(result))
        .catch(() => !cancelled && setCheck(null))
        .finally(() => !cancelled && setChecking(false));
    }, 450);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [value, open]);

  async function save() {
    setSaving(true);
    setMessage(null);
    try {
      const result = await referralApi.changeCode(value);
      setMessage({ ok: true, text: t.saved(result.code) });
      setOpen(false);
      setValue("");
      onChanged(result.code);
    } catch (error) {
      setMessage({ ok: false, text: error instanceof ApiError ? error.message : t.failed });
    } finally {
      setSaving(false);
    }
  }

  if (!open) {
    return (
      <div className="mt-2 flex flex-col items-center gap-1">
        <button
          type="button"
          onClick={() => {
            setOpen(true);
            setMessage(null);
          }}
          className="flex items-center gap-1.5 rounded-full border border-[#ffd66b]/60 px-3 py-1 text-xs font-bold text-[#ffe9b0] transition-colors hover:bg-white/10"
        >
          <Pencil className="h-3.5 w-3.5" aria-hidden />
          {t.change}
        </button>
        {message && <p className={cn("text-center text-xs", message.ok ? "text-[#b8f5c8]" : "text-[#ffc4b8]")}>{message.text}</p>}
      </div>
    );
  }

  const ready = check?.available && check.code === value && !checking;
  return (
    <div className="mt-3 w-full rounded-2xl border border-[#ffd66b]/50 bg-white/10 p-3.5">
      <label htmlFor="new-referral-code" className="text-xs font-bold text-[#ffd66b]">
        {t.label}
      </label>
      <div className="mt-1.5 flex gap-2">
        <input
          id="new-referral-code"
          autoFocus
          value={value}
          maxLength={12}
          placeholder={current}
          onChange={(e) => setValue(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))}
          onKeyDown={(e) => e.key === "Enter" && ready && save()}
          className="notranslate min-w-0 flex-1 rounded-xl border-2 border-[#ffd66b] bg-[#fffaf0] px-3 py-2 text-lg font-extrabold tracking-[0.18em] text-[#6b1f1f] placeholder:text-[#c9b48f] focus:outline-none"
          translate="no"
        />
        <button
          type="button"
          onClick={save}
          disabled={!ready || saving}
          title={t.save}
          className="flex shrink-0 items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#f47700] to-[#ff9417] px-3 text-sm font-bold text-white disabled:opacity-50"
        >
          {saving ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Check className="h-4 w-4" aria-hidden />}
          <span className="hidden sm:inline">{t.save}</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setOpen(false);
            setValue("");
          }}
          title={t.cancel}
          aria-label={t.cancel}
          className="flex shrink-0 items-center rounded-xl border border-white/40 px-2.5 text-white/80 hover:bg-white/10"
        >
          <X className="h-4 w-4" aria-hidden />
        </button>
      </div>
      <p className={cn("mt-1.5 min-h-[1rem] text-xs", checking ? "text-white/70" : check ? (check.available ? "text-[#b8f5c8]" : "text-[#ffc4b8]") : "text-white/70")} aria-live="polite">
        {checking ? `${t.checking}…` : check && check.code === value ? check.message : t.hint}
      </p>
      {offers.length > 0 && <p className="mt-1 text-xs text-[#ffe08f]">{t.offerHint(offers.join(" / "))}</p>}
      {suggestions.length > 0 && (
        <div className="mt-2.5">
          <p className="text-[11px] font-bold uppercase tracking-wide text-white/60">{t.suggested}</p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {suggestions.map((s) => (
              <button
                key={s.code}
                type="button"
                onClick={() => setValue(s.code)}
                className={cn(
                  "notranslate flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-extrabold tracking-wider transition-colors",
                  value === s.code ? "border-[#ffd66b] bg-[#ffd66b] text-[#6b1f1f]" : "border-[#ffd66b]/50 text-[#ffe9b0] hover:bg-white/10",
                )}
                translate="no"
              >
                {s.code}
                {s.offer ? <span className={cn("rounded-full px-1.5 text-[10px] font-bold tracking-normal", value === s.code ? "bg-[#6b1f1f]/10" : "bg-[#ffd66b]/20 text-[#ffd66b]")}>{t.pts(s.offer)}</span> : null}
              </button>
            ))}
          </div>
        </div>
      )}
      {message && !message.ok && <p className="mt-1 text-xs text-[#ffc4b8]">{message.text}</p>}
    </div>
  );
}
