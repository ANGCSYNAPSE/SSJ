"use client";

import { useEffect, useState } from "react";
import { Check, Loader2, Pencil, X } from "lucide-react";
import { ApiError, referralApi, type CodeCheck } from "@/lib/api";
import { useCopy } from "@/lib/hindi";
import { cn } from "@/lib/utils";

const EN = {
  change: "Change my code",
  addSecond: "Add a second code",
  changeSecond: "Change my second code",
  label: "My new code",
  hint: "Any 4 to 20 letters or numbers: your name (RAMESHSHARMA) or your mobile number. Your old code and links keep working.",
  checking: "Checking",
  save: "Save code",
  cancel: "Cancel",
  saved: (code: string) => `Done! ${code} is now your code. Your old code still works.`,
  failed: "Could not save the code. Please try again.",
};

const HI: typeof EN = {
  change: "मेरा कोड बदलें",
  addSecond: "दूसरा कोड जोड़ें",
  changeSecond: "मेरा दूसरा कोड बदलें",
  label: "मेरा नया कोड",
  hint: "4 से 20 अक्षर या अंक: आपका नाम (RAMESHSHARMA) या आपका मोबाइल नंबर। आपका पुराना कोड और लिंक भी काम करते रहेंगे।",
  checking: "जाँच हो रही है",
  save: "कोड सहेजें",
  cancel: "रद्द करें",
  saved: (code) => `हो गया! अब ${code} आपका कोड है। पुराना कोड भी काम करता रहेगा।`,
  failed: "कोड सहेजा नहीं जा सका। कृपया फिर प्रयास करें।",
};

/**
 * Lets a person write their own referral code (their name, their mobile number...). Each person may keep two: `slot` 1 is the
 * main code, 2 the second. Each code belongs to one person only: the server checks it as they type, and a code they replace
 * keeps bringing people to them.
 */
export default function ReferralCodeEditor({
  current,
  slot = 1,
  tone = "dark",
  onChanged,
  startOpen = false,
  onClose,
}: {
  /** The code in this slot now ("" when the second code is not chosen yet). */
  current: string;
  slot?: 1 | 2;
  /** "light" on a white card, "dark" (the default) on the maroon strip. */
  tone?: "dark" | "light";
  onChanged: (code: string) => void;
  /** Opened straight away (from a pen button elsewhere); onClose is called when it is closed or saved. */
  startOpen?: boolean;
  onClose?: () => void;
}) {
  const { t } = useCopy(EN, HI);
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
    if (!open || value.length < 4) {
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
      const result = await referralApi.changeCode(value, slot);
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
          {slot === 2 ? (current ? t.changeSecond : t.addSecond) : t.change}
        </button>
        {message && <p className={cn("text-center text-xs", message.ok ? "text-[#b8f5c8]" : "text-[#ffc4b8]")}>{message.text}</p>}
      </div>
    );
  }

  const ready = check?.available && check.code === value && !checking;
  const light = tone === "light";
  const muted = light ? "text-[#8a7d72]" : "text-white/70";
  const good = light ? "text-green-700" : "text-[#b8f5c8]";
  const bad = light ? "text-red-600" : "text-[#ffc4b8]";
  return (
    <div className={cn("mt-3 w-full rounded-2xl border p-3.5", light ? "border-[#eadfcd] bg-[#fffaf2]" : "border-[#ffd66b]/50 bg-white/10")}>
      <label htmlFor={`new-referral-code-${slot}`} className={cn("text-xs font-bold", light ? "text-[#6b1f1f]" : "text-[#ffd66b]")}>
        {t.label}
      </label>
      <div className="mt-1.5 flex gap-2">
        <input
          id={`new-referral-code-${slot}`}
          autoFocus
          value={value}
          maxLength={20}
          placeholder={current || "9876543210"}
          onChange={(e) => setValue(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))}
          onKeyDown={(e) => e.key === "Enter" && ready && save()}
          className="notranslate min-w-0 flex-1 rounded-xl border-2 border-[#ffd66b] bg-white px-3 py-2 text-lg font-extrabold tracking-[0.18em] text-[#6b1f1f] placeholder:text-[#c9b48f] focus:outline-none"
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
          className={cn("flex shrink-0 items-center rounded-xl border px-2.5", light ? "border-[#e8ddd0] text-[#6b1f1f] hover:bg-[#fdf3e3]" : "border-white/40 text-white/80 hover:bg-white/10")}
        >
          <X className="h-4 w-4" aria-hidden />
        </button>
      </div>
      <p className={cn("mt-1.5 min-h-[1rem] text-xs", checking ? muted : check ? (check.available ? good : bad) : muted)} aria-live="polite">
        {checking ? `${t.checking}…` : check && check.code === value ? check.message : t.hint}
      </p>
      {message && !message.ok && <p className={cn("mt-1 text-xs", bad)}>{message.text}</p>}
    </div>
  );
}
