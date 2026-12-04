"use client";

import Link from "next/link";
import { useState } from "react";
import { Megaphone, X } from "lucide-react";
import Say from "@/components/i18n/Say";
import { useSiteSettings } from "@/lib/useSiteSettings";
import { cn } from "@/lib/utils";

const TONES = {
  info: "bg-[#e47105] text-white",
  festival: "bg-gradient-to-r from-[#6b1f1f] via-[#8a2a1f] to-[#6b1f1f] text-[#ffe9b0]",
  alert: "bg-[#b91c1c] text-white",
} as const;

/**
 * The notice the admin writes in Settings → Website notice (a festival, an event, an important message), across the top of
 * every page. A visitor may close it; it comes back when the notice changes.
 */
export default function SiteNotice() {
  const settings = useSiteSettings();
  const notice = settings?.announcement ?? null;
  const [closed, setClosed] = useState<string | null>(() => (typeof window === "undefined" ? null : window.sessionStorage.getItem("ssj:notice-closed")));
  if (!notice || closed === notice.text) return null;

  const close = () => {
    window.sessionStorage.setItem("ssj:notice-closed", notice.text);
    setClosed(notice.text);
  };
  const external = /^https?:\/\//i.test(notice.link);
  return (
    <div role="status" className={cn("relative px-10 py-2 text-center text-[13px] font-semibold sm:text-sm", TONES[notice.tone])}>
      <span className="inline-flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5">
        <Megaphone className="h-4 w-4 shrink-0" aria-hidden />
        <span>{notice.text}</span>
        {notice.link &&
          (external ? (
            <a href={notice.link} target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:opacity-80">
              <Say en="Know more" hi="और जानें" />
            </a>
          ) : (
            <Link href={notice.link} className="underline underline-offset-2 hover:opacity-80">
              <Say en="Know more" hi="और जानें" />
            </Link>
          ))}
      </span>
      <button type="button" onClick={close} aria-label="Close the notice" className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-1 opacity-80 hover:bg-white/15 hover:opacity-100">
        <X className="h-4 w-4" aria-hidden />
      </button>
    </div>
  );
}
