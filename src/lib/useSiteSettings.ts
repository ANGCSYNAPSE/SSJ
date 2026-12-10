"use client";

import { useSyncExternalStore } from "react";
import { settingsApi, type PublicSettings } from "@/lib/api";
import { asDesign, type CertificateDesign } from "@/lib/certificate";

/** One copy, shared by everything that needs it (the footer, the notice bar, the membership card). */
let current: PublicSettings | null = null;
let askedAt = 0;
let asking = false;
const listeners = new Set<() => void>();

/** Coming back to the page asks again, but no more often than this. */
const FRESH_MS = 5_000;

function ask() {
  if (asking || Date.now() - askedAt < FRESH_MS) return;
  asking = true;
  askedAt = Date.now();
  settingsApi
    .get()
    .then((settings) => {
      current = settings;
      listeners.forEach((tell) => tell());
    })
    .catch(() => {
      askedAt = 0; // try again on the next page, or when the visitor comes back to this one
    })
    .finally(() => {
      asking = false;
    });
}

const onReturn = () => {
  if (document.visibilityState === "visible") ask();
};

function subscribe(tell: () => void) {
  if (listeners.size === 0) {
    window.addEventListener("focus", onReturn);
    document.addEventListener("visibilitychange", onReturn);
  }
  listeners.add(tell);
  ask();
  return () => {
    listeners.delete(tell);
    if (listeners.size === 0) {
      window.removeEventListener("focus", onReturn);
      document.removeEventListener("visibilitychange", onReturn);
    }
  };
}

/**
 * The settings the admin chose on the Settings page (contact details, social links, the notice, live darshan), or null
 * until they arrive (and when they cannot be read). Callers keep their built-in values until then. Asked for again whenever
 * the visitor comes back to the page, so what the admin has just saved shows without a reload.
 */
export function useSiteSettings(): PublicSettings | null {
  return useSyncExternalStore(
    subscribe,
    () => current,
    () => null,
  );
}

/** The certificate design the admin chose for everyone (Royal Blue until the settings arrive or if none was chosen). */
export function useCertificateDesign(): CertificateDesign {
  return asDesign(useSiteSettings()?.certificate?.design);
}
