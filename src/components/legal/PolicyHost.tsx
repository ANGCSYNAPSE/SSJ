"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import type { LegalDocKey } from "@/lib/legal/types";

// The pop-up and the policy texts are fetched only when a policy link is clicked, not with every page.
const PolicyDialog = dynamic(() => import("@/components/legal/PolicyDialog").then((m) => m.PolicyDialog), { ssr: false });

const KEYS: readonly LegalDocKey[] = ["privacy", "terms", "refund"];
const isKey = (v: string | null | undefined): v is LegalDocKey => !!v && (KEYS as readonly string[]).includes(v);

/** Mounted once in the root layout: opens the policy pop-up when any policy link is clicked. */
export function PolicyHost() {
  const [open, setOpen] = useState<{ doc: LegalDocKey; docs: LegalDocKey[] } | null>(null);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = (e.target as Element | null)?.closest?.("a[data-policy]");
      const key = link?.getAttribute("data-policy");
      if (!isKey(key)) return;
      e.preventDefault();
      const docs = (link?.getAttribute("data-policy-docs") ?? key).split(",").filter(isKey);
      setOpen({ doc: key, docs: docs.length ? docs : [key] });
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  return open ? <PolicyDialog initial={open.doc} docs={open.docs} onClose={() => setOpen(null)} /> : null;
}
