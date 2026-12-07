"use client";

import type { ReactNode } from "react";
import { useHindi } from "@/lib/hindi";

/**
 * Words written by hand in both languages, for a line whose parts are styled apart ("About <Shyam Jagat Foundation>"). The automatic
 * translation turns each part on its own and cannot change their order, so Hindi would read "के बारे में श्याम जगत फाउंडेशन".
 * Here the Hindi has its own order, and the translation leaves it alone.
 */
export default function Say({ en, hi }: { en: ReactNode; hi: ReactNode }) {
  const hindi = useHindi();
  return hindi ? (
    <span key="hi" className="notranslate" translate="no">
      {hi}
    </span>
  ) : (
    <span key="en">{en}</span>
  );
}
