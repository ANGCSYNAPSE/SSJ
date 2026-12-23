"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Gift } from "lucide-react";
import { AuthField } from "@/components/auth/AuthShell";
import { TextField } from "@/components/auth/TextField";
import { ApiError, referralApi } from "@/lib/api";
import { captureFromUrl, MIN_CODE, referralStore, tidyCode } from "@/lib/referral";
import { displayPersonName, asWritten, useCopy } from "@/lib/hindi";

const EN = {
  invitedBy: "Invited by",
  bonus: (points: number) => `You will get ${points} points when your registration is complete.`,
  volunteer: "A volunteer account is free, so no referral points are given.",
};
const HI: typeof EN = {
  invitedBy: "आपको बुलाने वाले",
  bonus: (points) => `पंजीकरण पूरा होने पर आपको ${points} अंक मिलेंगे।`,
  volunteer: "स्वयंसेवक खाता निःशुल्क है, इसलिए इस पर रेफ़रल अंक नहीं मिलते।",
};

/**
 * "Referral code (optional)" on the signup forms. It starts with the code the person arrived with, and says whose code it is
 * as soon as a real one is typed. What is in the box is what gets sent with the registration (see authApi.signupStart).
 */
export default function ReferralField({ error, onEdit, noPoints = false }: { error?: string; onEdit?: () => void; noPoints?: boolean }) {
  const [code, setCode] = useState("");
  const [owner, setOwner] = useState<{ name: string; points?: number } | null>(null);
  const { t, hindi } = useCopy(EN, HI);
  const [unknown, setUnknown] = useState(false);

  // the code in the link they came by wins; otherwise the one kept from earlier (this runs before the layout's own capture)
  useEffect(() => setCode(captureFromUrl() || referralStore.get()), []);

  useEffect(() => {
    setOwner(null);
    setUnknown(false);
    if (code.length < MIN_CODE) return;
    let cancelled = false;
    const timer = window.setTimeout(() => {
      referralApi
        .check(code)
        .then((found) => !cancelled && setOwner(found))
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
        <div key={`${hindi}-${displayPersonName(owner.name, hindi)}`} {...asWritten(hindi, "flex items-start gap-1.5 text-xs font-semibold text-green-700")}>
          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
          <span>
            {`${t.invitedBy}: `}
            <span className="notranslate" translate="no">{displayPersonName(owner.name, hindi)}</span>
            {noPoints ? (
              <span className="block font-medium text-[#8a6d3b]">{t.volunteer}</span>
            ) : owner.points ? (
              <span className="block font-medium">{t.bonus(owner.points)}</span>
            ) : null}
          </span>
        </div>
      )}
    </div>
  );
}
