"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { CheckCircle2, Circle, Eye, EyeOff, Loader2, X } from "lucide-react";
import { ApiError, meApi } from "@/lib/api";

const inputClass =
  "h-12 w-full rounded-xl border bg-white px-4 pr-11 text-sm text-pf-3e1815 placeholder-[#a39a92] shadow-sm transition focus:outline-none focus:ring-4";

/** The rules a new password must meet (the same as the server's). */
const RULES: { text: string; ok: (p: string) => boolean }[] = [
  { text: "At least 8 characters", ok: (p) => p.length >= 8 },
  { text: "A letter and a number", ok: (p) => /[a-zA-Z]/.test(p) && /\d/.test(p) },
  { text: "At most 72 characters", ok: (p) => p.length > 0 && p.length <= 72 },
];

function PasswordInput({ label, value, onChange, error, autoComplete, inputRef }: { label: string; value: string; onChange: (v: string) => void; error?: string; autoComplete: string; inputRef?: React.Ref<HTMLInputElement> }) {
  const [shown, setShown] = useState(false);
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-[13px] font-semibold text-[#444]">{label}</span>
      <span className="relative">
        <input
          ref={inputRef}
          type={shown ? "text" : "password"}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          autoComplete={autoComplete}
          maxLength={72}
          aria-invalid={Boolean(error)}
          className={`${inputClass} ${error ? "border-red-400 focus:border-red-500 focus:ring-red-100" : "border-[#e8ddd0] focus:border-pf-e87722 focus:ring-pf-e87722/15"}`}
        />
        <button type="button" onClick={() => setShown(!shown)} aria-label={shown ? "Hide password" : "Show password"} className="absolute right-3 top-1/2 -translate-y-1/2 text-pf-8a7d72 hover:text-pf-3e1815">
          {shown ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </span>
      {error && <span className="text-xs text-red-600">{error}</span>}
    </label>
  );
}

/**
 * Changing the password while signed in: the current password, the new one, and the new one again. Each is checked as it is
 * typed; the server checks again. The person stays signed in on this device (other devices are signed out).
 */
export default function ChangePasswordDialog({ onClose }: { onClose: () => void }) {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [again, setAgain] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);
  const first = useRef<HTMLInputElement>(null);

  useEffect(() => {
    first.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [onClose]);

  function check() {
    const e: Record<string, string> = {};
    if (!current) e.currentPassword = "Enter your current password.";
    const broken = RULES.find((r) => !r.ok(next));
    if (!next) e.newPassword = "Enter a new password.";
    else if (broken) e.newPassword = `The new password needs: ${broken.text.toLowerCase()}.`;
    else if (next === current) e.newPassword = "The new password must be different from the current one.";
    if (!again) e.confirmPassword = "Please write the new password again.";
    else if (again !== next) e.confirmPassword = "The two new passwords do not match.";
    return e;
  }

  async function save(ev: React.FormEvent) {
    ev.preventDefault();
    setError(null);
    const found = check();
    setErrors(found);
    if (Object.keys(found).length) return;
    setSaving(true);
    try {
      await meApi.changePassword({ currentPassword: current, newPassword: next, confirmPassword: again });
      setDone(true);
    } catch (err) {
      if (err instanceof ApiError && err.errors?.length) setErrors(Object.fromEntries(err.errors.map((x) => [x.field, x.message])));
      else setError(err instanceof ApiError ? err.message : "Could not change the password. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return createPortal(
    <div className="fixed inset-0 z-[90] flex items-end justify-center bg-black/60 backdrop-blur-[2px] sm:items-center sm:p-6" onMouseDown={(e) => e.target === e.currentTarget && !saving && onClose()}>
      <div role="dialog" aria-modal="true" aria-label="Change password" className="gs-rise flex w-full max-w-[460px] flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl">
        <header className="flex items-start justify-between gap-3 border-b border-[#f0e6d9] px-6 py-5">
          <div>
            <h2 className="font-serif text-2xl font-bold text-pf-6b1f1f">{"Change password"}</h2>
            <p className="mt-1 text-sm text-[#6b6b6b]">{"You stay signed in here. Other devices will need the new password."}</p>
          </div>
          <button type="button" onClick={onClose} disabled={saving} aria-label="Close" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#fdf6ec] text-pf-3e1815 hover:bg-pf-f3e3c3">
            <X className="h-5 w-5" />
          </button>
        </header>

        {done ? (
          <div className="flex flex-col items-center gap-3 px-6 py-10 text-center">
            <CheckCircle2 className="h-12 w-12 text-green-600" aria-hidden />
            <p className="font-serif text-xl font-bold text-pf-3e1815">{"Your password is changed"}</p>
            <p className="text-sm text-[#6b6b6b]">{"Use the new password the next time you sign in."}</p>
            <button type="button" onClick={onClose} className="mt-2 rounded-full bg-pf-e87722 px-8 py-3 text-sm font-bold text-white">
              {"Done"}
            </button>
          </div>
        ) : (
          <form onSubmit={save} noValidate className="flex flex-col gap-4 px-6 py-6">
            <PasswordInput inputRef={first} label="Current password" value={current} onChange={setCurrent} error={errors.currentPassword} autoComplete="current-password" />
            <PasswordInput label="New password" value={next} onChange={setNext} error={errors.newPassword} autoComplete="new-password" />
            <ul className="-mt-1 flex flex-wrap gap-x-4 gap-y-1">
              {RULES.slice(0, 2).map((r) => {
                const ok = r.ok(next);
                return (
                  <li key={r.text} className={`flex items-center gap-1.5 text-xs ${ok ? "text-green-700" : "text-pf-8a7d72"}`}>
                    {ok ? <CheckCircle2 className="h-3.5 w-3.5" aria-hidden /> : <Circle className="h-3.5 w-3.5" aria-hidden />}
                    {r.text}
                  </li>
                );
              })}
            </ul>
            <PasswordInput label="Confirm new password" value={again} onChange={setAgain} error={errors.confirmPassword} autoComplete="new-password" />
            {again && again === next && !errors.confirmPassword && (
              <p className="-mt-2 flex items-center gap-1.5 text-xs text-green-700">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden /> {"The passwords match"}
              </p>
            )}
            {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{error}</p>}
            <div className="mt-1 flex items-center justify-end gap-3">
              <button type="button" onClick={onClose} disabled={saving} className="rounded-full px-5 py-3 text-sm font-semibold text-pf-6b1f1f hover:bg-[#fdf6ec]">
                {"Cancel"}
              </button>
              <button type="submit" disabled={saving} className="inline-flex items-center gap-2 rounded-full bg-pf-e87722 px-7 py-3 text-sm font-bold text-white shadow-[0_10px_24px_rgb(var(--pf-e87722,232_119_34)/0.35)] disabled:opacity-60">
                {saving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
                {saving ? "Saving…" : "Change password"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>,
    document.body,
  );
}
