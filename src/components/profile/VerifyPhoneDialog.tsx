"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { CheckCircle2, Loader2, MessageCircle, Smartphone, X } from "lucide-react";
import { ApiError, meApi } from "@/lib/api";
import { cn } from "@/lib/utils";

export type VerifyChannel = "mobile" | "whatsapp";

const COPY: Record<VerifyChannel, { title: string; what: string; colour: string; wash: string }> = {
  mobile: { title: "Verify your mobile", what: "mobile number", colour: "#e87722", wash: "#fff1d8" },
  whatsapp: { title: "Verify your WhatsApp", what: "WhatsApp number", colour: "#1e9e55", wash: "#e3f6ea" },
};

/**
 * Verifies the mobile or WhatsApp number with a 6-digit code. The code is asked for as soon as the dialog opens. While we use our
 * own codes (no SMS service yet) the server hands the code back and it is filled in here by itself, then checked.
 */
export default function VerifyPhoneDialog({ channel = "mobile", onClose, onVerified }: { channel?: VerifyChannel; onClose: () => void; onVerified: () => void }) {
  const copy = COPY[channel];
  const Icon = channel === "whatsapp" ? MessageCircle : Smartphone;
  const [sent, setSent] = useState<{ mobile: string; minutes: number; auto: boolean } | null>(null);
  const [digits, setDigits] = useState<string[]>(Array(6).fill(""));
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [wait, setWait] = useState(0);
  const boxes = useRef<(HTMLInputElement | null)[]>([]);
  const timers = useRef<number[]>([]);
  const started = useRef(false);

  useEffect(() => {
    if (wait <= 0) return;
    const t = window.setTimeout(() => setWait((n) => n - 1), 1000);
    return () => window.clearTimeout(t);
  }, [wait]);
  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const confirm = useCallback(
    async (code: string) => {
      setBusy(true);
      setError(null);
      try {
        await meApi.verifyMobileOtp(code, channel);
        setDone(true);
        timers.current.push(window.setTimeout(onVerified, 1100));
      } catch (e) {
        setError(e instanceof ApiError ? e.message : "Could not check the code. Please try again.");
        setDigits(Array(6).fill(""));
        boxes.current[0]?.focus();
      } finally {
        setBusy(false);
      }
    },
    [channel, onVerified],
  );

  const send = useCallback(async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await meApi.sendMobileOtp(channel);
      if (res.alreadyVerified) {
        onVerified();
        return;
      }
      setSent({ mobile: res.mobile ?? "", minutes: res.minutes ?? 10, auto: Boolean(res.code) });
      setWait(res.resendAfterSeconds ?? 45);
      setDigits(Array(6).fill(""));
      if (res.code) {
        // our own code: type it in, one digit at a time, then check it
        const code = res.code;
        code.split("").forEach((d, i) => {
          timers.current.push(window.setTimeout(() => setDigits((prev) => prev.map((x, j) => (j === i ? d : x))), 260 + i * 120));
        });
        timers.current.push(window.setTimeout(() => void confirm(code), 260 + 6 * 120 + 250));
      } else {
        window.setTimeout(() => boxes.current[0]?.focus(), 50);
      }
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not send the code. Please try again.");
    } finally {
      setBusy(false);
    }
  }, [channel, confirm, onVerified]);

  // ask for the code straight away
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void send();
  }, [send]);

  function setDigit(index: number, value: string) {
    const clean = value.replace(/\D/g, "");
    if (clean.length > 1) {
      // a pasted or auto-filled code
      const next = clean.slice(0, 6).split("");
      setDigits([...next, ...Array(6 - next.length).fill("")]);
      if (next.length === 6) void confirm(next.join(""));
      else boxes.current[next.length]?.focus();
      return;
    }
    const next = [...digits];
    next[index] = clean;
    setDigits(next);
    if (clean && index < 5) boxes.current[index + 1]?.focus();
    if (next.every(Boolean)) void confirm(next.join(""));
  }

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]" role="dialog" aria-modal="true" aria-label={copy.title} onClick={onClose}>
      <div className="w-full max-w-sm overflow-hidden rounded-3xl bg-white shadow-2xl animate-[rankRise_220ms_ease-out]" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-3 px-6 pt-6">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl" style={{ background: copy.wash, color: copy.colour }}>
            {done ? <CheckCircle2 className="h-6 w-6" aria-hidden /> : <Icon className="h-6 w-6" aria-hidden />}
          </span>
          <button type="button" onClick={onClose} aria-label="Close" className="flex h-8 w-8 items-center justify-center rounded-full text-[#8a8580] hover:bg-[#f4ece2] hover:text-pf-6b1f1f">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="px-6 pb-6">
          <h2 className="mt-3 font-serif text-xl font-bold text-pf-6b1f1f">{done ? "Verified" : copy.title}</h2>
          <p className="mt-1 min-h-[40px] text-sm text-[#595656]">
            {done ? (
              `Your ${copy.what} is verified. Thank you!`
            ) : !sent ? (
              `Getting a 6-digit code for your ${copy.what}…`
            ) : (
              <>
                {sent.auto ? "Your code for " : "Enter the code we sent to "}
                <b className="notranslate text-pf-6b1f1f" translate="no">
                  {sent.mobile}
                </b>
                {sent.auto ? " is filled in for you." : `. It is valid for ${sent.minutes} minutes.`}
              </>
            )}
          </p>

          <div className="mt-4 flex justify-between gap-2">
            {digits.map((d, i) => (
              <input
                key={i}
                ref={(el) => {
                  boxes.current[i] = el;
                }}
                value={d}
                inputMode="numeric"
                autoComplete={i === 0 ? "one-time-code" : "off"}
                aria-label={`Digit ${i + 1}`}
                disabled={busy || done || !sent || sent.auto}
                onChange={(e) => setDigit(i, e.target.value)}
                onKeyDown={(e) => e.key === "Backspace" && !digits[i] && i > 0 && boxes.current[i - 1]?.focus()}
                className={cn(
                  "h-12 w-11 rounded-xl border text-center text-lg font-bold transition-all focus:outline-none disabled:bg-white",
                  done ? "border-[#1e9e55] !bg-pf-e3f6ea text-[#1e7b3a]" : d ? "scale-105 border-pf-e87722 text-pf-6b1f1f" : "border-pf-d4af37/50 text-pf-6b1f1f focus:border-pf-e87722",
                )}
              />
            ))}
          </div>

          {error && <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

          {!done && (
            <div className="mt-4 flex items-center justify-between text-sm">
              <button type="button" onClick={() => void send()} disabled={busy || wait > 0} className="font-semibold disabled:text-[#8a8580]" style={{ color: busy || wait > 0 ? undefined : copy.colour }}>
                {wait > 0 ? `Send again in ${wait}s` : "Send a new code"}
              </button>
              {busy && <Loader2 className="h-4 w-4 animate-spin" style={{ color: copy.colour }} aria-label="Working" />}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
