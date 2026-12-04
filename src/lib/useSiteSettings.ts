"use client";

import { useEffect, useState } from "react";
import { settingsApi, type PublicSettings } from "@/lib/api";

/** Asked once per page load and shared by everything that needs it (the footer, the notice bar). */
let pending: Promise<PublicSettings | null> | null = null;

/**
 * The settings the admin chose on the Settings page (contact details, social links, the notice, live darshan), or null
 * until they arrive (and when they cannot be read). Callers keep their built-in values until then.
 */
export function useSiteSettings(): PublicSettings | null {
  const [settings, setSettings] = useState<PublicSettings | null>(null);
  useEffect(() => {
    let cancelled = false;
    pending ??= settingsApi.get().catch(() => {
      pending = null; // try again on the next page
      return null;
    });
    void pending.then((s) => !cancelled && setSettings(s));
    return () => {
      cancelled = true;
    };
  }, []);
  return settings;
}
