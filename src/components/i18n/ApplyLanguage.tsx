"use client";

import { useEffect } from "react";
import { applyInitialLanguage, savedLocale } from "@/lib/gtranslate";

/**
 * Puts the page into the visitor's language (Hindi on a first visit, afterwards whatever they chose last). It lives in the
 * root of the site, so it happens on every page, the profile and sign-in pages included, whichever is opened first.
 */
export default function ApplyLanguage() {
  useEffect(() => applyInitialLanguage(savedLocale()), []);
  return null;
}
