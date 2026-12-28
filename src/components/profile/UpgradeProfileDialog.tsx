"use client";

import { useEffect } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Sparkles, X } from "lucide-react";
import { CATEGORIES } from "@/components/auth/signup/categories";
import type { DashboardProfile } from "@/lib/api";
import { cn } from "@/lib/utils";

/**
 * "Upgrade profile": every role a person can register in (artist, musician, dancer, temple, dharamshala, mandal). A new
 * one opens its sign-up form; one they already have opens its own form to finish or update.
 */
export default function UpgradeProfileDialog({ profiles, onClose }: { profiles: Pick<DashboardProfile, "category" | "missing">[]; onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [onClose]);

  const mine = new Map(profiles.map((p) => [p.category, p]));
  return (
    <div className="fixed inset-0 z-[90] flex items-end justify-center bg-black/60 backdrop-blur-[2px] sm:items-center sm:p-6" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-labelledby="upgrade-profile-title" className="gs-rise flex max-h-[92dvh] w-full max-w-[560px] flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl">
        <header className="relative flex items-start justify-between gap-3 overflow-hidden bg-gradient-to-br from-pf-4d1313 via-pf-3a0f0f to-pf-240707 px-6 py-5 text-white">
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-pf-ffd66b">
              <Sparkles className="h-3.5 w-3.5" aria-hidden /> {"Upgrade profile"}
            </p>
            <h2 id="upgrade-profile-title" className="mt-1 font-serif text-2xl font-bold leading-tight">
              {"Add a role"}
            </h2>
            <p className="mt-1 text-sm text-white/75">{"Pick a role and fill its form. Reviewed in 24–48 hours."}</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20">
            <X className="h-4 w-4" aria-hidden />
          </button>
        </header>

        <ul className="grid gap-2.5 overflow-y-auto p-4 sm:grid-cols-2 sm:p-5">
          {CATEGORIES.map((c) => {
            const have = mine.get(c.key);
            const left = have?.missing.length ?? 0;
            const href = have ? `/complete-profile?category=${c.key}` : `/add-role?category=${c.key}`;
            return (
              <li key={c.key}>
                <Link
                  href={href}
                  className={cn(
                    "group flex h-full items-center gap-3 rounded-2xl border px-3.5 py-3 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_10px_24px_rgb(var(--pf-c2570c,194_87_12)/0.14)]",
                    have ? "border-green-200 bg-green-50/60 hover:border-green-400" : "border-pf-f0e3cc bg-[#fffdf8] hover:border-pf-e0b94f",
                  )}
                >
                  <span className={cn("flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white shadow-[0_6px_14px_rgb(var(--pf-f47700,244_119_0)/0.25)]", have ? "bg-gradient-to-br from-green-600 to-green-700" : "bg-gradient-to-br from-pf-f47700 to-pf-ff9417")}>
                    <c.icon className="h-5 w-5" aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[15px] font-bold text-pf-3e1815">{c.label}</span>
                    {have ? (
                      <span className="mt-0.5 flex items-center gap-1 text-[11.5px] font-semibold text-green-800">
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden />
                        {left > 0 ? `Registered · ${left} detail${left > 1 ? "s" : ""} to add` : "Registered · update details"}
                      </span>
                    ) : (
                      <span className="block [overflow-wrap:anywhere] text-[11.5px] leading-snug text-[#8a8580]">{c.blurb}</span>
                    )}
                  </span>
                  <ArrowRight className="h-4 w-4 shrink-0 text-pf-e47105 transition-transform group-hover:translate-x-1" aria-hidden />
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
