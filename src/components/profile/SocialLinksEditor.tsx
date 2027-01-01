"use client";

import { useEffect, useRef, useState } from "react";
import { Plus, X } from "lucide-react";
import type { LinkKey, SocialLinks } from "@/lib/api";
import { PLATFORMS, handleOf, linkFrom } from "@/components/profile/socialLinks";
import { cn } from "@/lib/utils";

export type LinkRows = { key: LinkKey; handle: string }[];

/** The rows for the links already on the account, in display order. */
export const rowsFrom = (links?: SocialLinks | null): LinkRows =>
  PLATFORMS.filter((p) => links?.[p.key]).map((p) => ({ key: p.key, handle: handleOf(p, links![p.key]) }));

/** Every platform's full link from the rows, null for one that is not there (so a removed link is cleared). */
export const linksFrom = (rows: LinkRows): Record<LinkKey, string | null> =>
  Object.fromEntries(PLATFORMS.map((p) => [p.key, linkFrom(p, rows.find((r) => r.key === p.key)?.handle ?? "")])) as Record<LinkKey, string | null>;

/**
 * Their links, one row each: the platform, their name on it (the address in front is filled in for them) and a ×. "Add a link"
 * offers the platforms not added yet. These are the round buttons on their public page.
 */
export default function SocialLinksEditor({ rows, onChange, errors }: { rows: LinkRows; onChange: (rows: LinkRows) => void; errors?: Partial<Record<LinkKey, string>> }) {
  const [picking, setPicking] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const unused = PLATFORMS.filter((p) => !rows.some((r) => r.key === p.key));
  useEffect(() => {
    if (!picking) return;
    const away = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setPicking(false);
    document.addEventListener("mousedown", away);
    return () => document.removeEventListener("mousedown", away);
  }, [picking]);

  return (
    <div className="flex flex-col gap-2">
      {rows.map((row) => {
        const p = PLATFORMS.find((x) => x.key === row.key)!;
        const Icon = p.icon;
        return (
          <div key={row.key}>
            <div className={cn("flex h-10 items-center overflow-hidden rounded-xl border-[1.5px] bg-cream-light focus-within:border-primary", errors?.[row.key] ? "border-red-400" : "border-border")}>
              <span className="flex h-full w-36 shrink-0 items-center gap-2 border-r border-border px-3 text-sm font-semibold text-maroon">
                <Icon className="h-4 w-4 shrink-0" color={p.colour} aria-hidden /> <span className="truncate">{p.label}</span>
              </span>
              {p.prefix && <span className="hidden shrink-0 pl-3 text-sm text-muted-foreground sm:inline">{p.prefix}</span>}
              <input
                value={row.handle}
                onChange={(e) => onChange(rows.map((r) => (r.key === row.key ? { ...r, handle: e.target.value } : r)))}
                placeholder={p.placeholder}
                aria-label={`${p.label} link`}
                autoFocus={!row.handle}
                className={cn("h-full min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground", p.prefix ? "sm:pl-0 pl-3" : "pl-3")}
              />
              <button type="button" onClick={() => onChange(rows.filter((r) => r.key !== row.key))} aria-label={`Remove ${p.label}`} className="flex h-full w-10 shrink-0 items-center justify-center text-muted-foreground hover:text-red-600">
                <X className="h-4 w-4" aria-hidden />
              </button>
            </div>
            {errors?.[row.key] && <p className="mt-1 text-xs font-medium text-red-600">{errors[row.key]}</p>}
          </div>
        );
      })}
      {rows.length === 0 && <p className="text-sm text-muted-foreground">No links yet.</p>}
      {unused.length > 0 && (
        <div ref={ref} className="relative w-fit">
          <button type="button" onClick={() => setPicking((v) => !v)} className="inline-flex h-10 items-center gap-2 rounded-xl border-[1.5px] border-dashed border-primary px-4 text-sm font-semibold text-primary hover:bg-primary/5">
            <Plus className="h-4 w-4" aria-hidden /> Add a link
          </button>
          {picking && (
            <ul className="absolute left-0 z-50 mt-2 w-56 rounded-xl border border-border p-1 shadow-xl" style={{ backgroundColor: "#ffffff" }}>
              {unused.map((p) => (
                <li key={p.key}>
                  <button
                    type="button"
                    onClick={() => {
                      onChange([...rows, { key: p.key, handle: "" }]);
                      setPicking(false);
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm hover:bg-cream-light"
                  >
                    <p.icon className="h-4 w-4" color={p.colour} aria-hidden /> {p.label}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
