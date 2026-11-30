"use client";

import { useEffect } from "react";
import { referralStore, tidyCode } from "@/lib/referral";

/** Notes the referral code in a link (?ref=...) on whichever page it opens. Placed once in the root layout. */
export default function ReferralCapture() {
  useEffect(() => {
    const code = tidyCode(new URLSearchParams(window.location.search).get("ref") ?? "");
    if (code.length >= 6) referralStore.set(code);
  }, []);
  return null;
}
