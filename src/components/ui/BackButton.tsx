"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { cn } from "@/lib/utils";

/** How many pages this visit has moved between inside the site. Zero means the visitor landed straight on this page. */
let moves = 0;

/** Placed once in the root layout: it notes every move between pages, so "Back" knows whether there is a page of ours to go back to. */
export function NavigationTracker() {
  const pathname = usePathname();
  const last = useRef(pathname);
  useEffect(() => {
    if (last.current !== pathname) {
      last.current = pathname;
      moves += 1;
    }
  }, [pathname]);
  return null;
}

/**
 * A "Back" button for a detail page. It returns to the page the visitor came from (with its place and filters as they left
 * them); someone who opened the page from a shared link goes to `href`, the list it belongs to.
 */
export default function BackButton({ href, label, className }: { href: string; label: string; className?: string }) {
  const router = useRouter();
  return (
    <Link
      href={href}
      onClick={(e) => {
        if (moves === 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault();
        router.back();
      }}
      className={cn(
        "inline-flex w-fit items-center gap-2 rounded-full border border-[#e0b94f]/70 bg-white/95 py-2 pl-3 pr-4 text-sm font-bold text-[#6b1f1f] shadow-[0_6px_18px_rgba(62,24,21,0.14)] transition-all hover:-translate-x-0.5 hover:bg-white",
        className,
      )}
    >
      <ArrowLeft className="h-4 w-4 text-[#e47105]" aria-hidden />
      {label}
    </Link>
  );
}
