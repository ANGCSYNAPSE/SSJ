"use client";

import { useEffect, useState } from "react";
import { DEFAULT_LOCALE, LOCALE_CHANGED, savedLocale, type LocaleCode } from "@/lib/gtranslate";

/**
 * The language the visitor is reading in, for the few labels the site translates itself instead of leaving to the automatic
 * translation (which reads "App" as an application form, for one).
 */
export function useLocale(): LocaleCode {
  const [locale, setLocale] = useState<LocaleCode>(DEFAULT_LOCALE);
  useEffect(() => {
    const read = () => setLocale(savedLocale());
    read();
    window.addEventListener(LOCALE_CHANGED, read);
    return () => window.removeEventListener(LOCALE_CHANGED, read);
  }, []);
  return locale;
}
