"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Gift } from "lucide-react";
import { AuthField } from "@/components/auth/AuthShell";
import { TextField } from "@/components/auth/TextField";
import { ApiError, referralApi } from "@/lib/api";
import { referralStore, tidyCode } from "@/lib/referral";

/**
 * "Referral code (optional)" on the signup forms. It starts with the code the person arrived with, and says whose code it is
 * as soon as a real one is typed. What is in the box is what gets sent with the registration (see authApi.signupStart).
 */
export default function ReferralField({ error, onEdit }: { error?: string; onEdit?: () => void }) {
  const [code, setCode] = useState("");
  const [owner, setOwner] = useState<string | null>(null);
  const [unknown, setUnknown] = useState(false);

  useEffect(() => setCode(referralStore.get()), []);

  useEffect(() => {
    setOwner(null);
    setUnknown(false);
    if (code.length < 8) return;
    let cancelled = false;
    const timer = window.setTimeout(() => {
      referralApi
        .check(code)
        .then((found) => !cancelled && setOwner(found.name))
        // Only a clear "no such code" is worth saying; any other trouble is left for the registration itself.
        .catch((err) => !cancelled && setUnknown(err instanceof ApiError && err.status === 404));
    }, 400);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [code]);

  const problem = error ?? (unknown ? "This referral code was not found. Check it, or leave the box empty." : undefined);

  return (
    <div className="flex flex-col gap-1.5">
      <AuthField label={"Referral Code (optional)"} htmlFor="referralCode" error={problem}>
        <TextField
          id="referralCode"
          icon={Gift}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          placeholder={"Enter a friend's code"}
          value={code}
          onChange={(e) => {
            const next = tidyCode(e.target.value);
            setCode(next);
            referralStore.set(next);
            onEdit?.();
          }}
        />
      </AuthField>
      {owner && !error && (
        <p className="flex items-center gap-1.5 text-xs font-semibold text-green-700">
          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden />
          {"Invited by: "}
          <span className="notranslate" translate="no">{owner}</span>
        </p>
      )}
    </div>
  );
}
