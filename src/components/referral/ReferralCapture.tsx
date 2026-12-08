"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { captureFromUrl } from "@/lib/referral";

/**
 * Notes the referral code in a link (?ref=...) on whichever page it opens. Placed once in the root layout, and run again on
 * every move to another page, so a link followed inside the site (a member's card → "Join") is caught too.
 */
export default function ReferralCapture() {
  const pathname = usePathname();
  useEffect(() => {
    captureFromUrl();
  }, [pathname]);
  return null;
}
