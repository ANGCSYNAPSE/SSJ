"use client";

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown, Plus, X } from "lucide-react";
import { cn } from "@/lib/utils";

const box =
  "w-full rounded-xl border-[1.5px] border-border bg-cream-light px-4 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground focus:border-primary";
const chip = "inline-flex h-8 items-center gap-1 rounded-full border border-primary bg-primary px-3 text-xs font-semibold text-white";

/** Several choices from a list, picked in a dropdown: the chosen ones show as chips in the box, each with its own ×. */
export function DropdownMulti({ id, options, value, onChange }: { id: string; options: string[]; value: string[]; onChange: (v: string[]) => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLUListElement>(null);
  // the list floats over the page (outside every card, so nothing cuts it off), under the box or above it when there is no room below
  const [place, setPlace] = useState<CSSProperties | null>(null);
  useLayoutEffect(() => {
    if (!open) return;
    const put = () => {
      const r = ref.current?.getBoundingClientRect();
      if (!r) return;
      const below = window.innerHeight - r.bottom - 16;
      const above = r.top - 16;
      const up = below < 220 && above > below;
      const room = Math.max(140, Math.min(256, (up ? above : below) - 8));
      setPlace({ position: "fixed", left: r.left, width: r.width, maxHeight: room, ...(up ? { bottom: window.innerHeight - r.top + 8 } : { top: r.bottom + 8 }) });
    };
    put();
    window.addEventListener("resize", put);
    window.addEventListener("scroll", put, true);
    return () => {
      window.removeEventListener("resize", put);
      window.removeEventListener("scroll", put, true);
    };
  }, [open, value.length]);
  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && !list.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", away);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", away);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);
  const toggle = (o: string) => onChange(value.includes(o) ? value.filter((v) => v !== o) : [...value, o]);
  // a saved choice no longer in the list still shows, so it can be taken off
  const all = [...options, ...value.filter((v) => !options.includes(v))];

  return (
    <div ref={ref} className="relative">
      <div
        id={id}
        role="combobox"
        aria-controls={`${id}-list`}
        aria-expanded={open}
        aria-haspopup="listbox"
        tabIndex={0}
        onClick={() => setOpen((o) => !o)}
        onKeyDown={(e) => (e.key === "Enter" || e.key === " " || e.key === "ArrowDown") && (e.preventDefault(), setOpen(true))}
        className={cn(box, "flex min-h-10 cursor-pointer flex-wrap items-center gap-2 py-1 pr-10")}
      >
        {value.length === 0 && <span className="text-muted-foreground">Select…</span>}
        {value.map((v) => (
          <span key={v} className={chip}>
            {v}
            <button type="button" aria-label={`Remove ${v}`} onClick={(e) => (e.stopPropagation(), toggle(v))} className="rounded-full hover:bg-white/20">
              <X className="h-3.5 w-3.5" aria-hidden />
            </button>
          </span>
        ))}
        <ChevronDown className={cn("pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-primary transition-transform", open && "rotate-180")} aria-hidden />
      </div>
      {open && place &&
        createPortal(
          <ul ref={list} id={`${id}-list`} role="listbox" aria-multiselectable className="z-[200] overflow-auto rounded-xl border border-border p-1 shadow-xl" style={{ ...place, backgroundColor: "#ffffff" }}>
            {all.map((o) => {
              const on = value.includes(o);
              return (
                <li key={o} role="option" aria-selected={on}>
                  <button type="button" onClick={() => toggle(o)} className={cn("flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm hover:bg-cream-light", on && "font-semibold text-maroon")}>
                    <span className={cn("flex h-4 w-4 shrink-0 items-center justify-center rounded border", on ? "border-primary bg-primary text-white" : "border-border")}>
                      {on && <Check className="h-3 w-3" aria-hidden />}
                    </span>
                    {o}
                  </button>
                </li>
              );
            })}
          </ul>,
          document.body,
        )}
    </div>
  );
}

/**
 * Where they perform: one "Pan India" switch, and any states or cities they type themselves. Each place
 * they added shows as a chip with its own ×.
 */
export function PlacesInput({ id, value, onChange, everywhere = "Pan India" }: { id: string; value: string[]; onChange: (v: string[]) => void; everywhere?: string }) {
  const [typed, setTyped] = useState("");
  const pan = value.includes(everywhere);
  const places = value.filter((v) => v !== everywhere);
  const add = () => {
    const name = typed.trim().replace(/\s+/g, " ").slice(0, 120);
    if (name.length < 2) return;
    if (!value.some((v) => v.toLowerCase() === name.toLowerCase())) onChange([...value, name]);
    setTyped("");
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          aria-pressed={pan}
          onClick={() => onChange(pan ? places : [everywhere, ...places])}
          className={cn("inline-flex h-8 items-center gap-1 rounded-full border px-3 text-xs font-semibold transition-colors", pan ? "border-primary bg-primary text-white" : "border-border bg-cream-light text-maroon hover:border-primary")}
        >
          {pan && <Check className="h-3.5 w-3.5" aria-hidden />} {everywhere}
        </button>
        {places.map((p) => (
          <span key={p} className={chip}>
            {p}
            <button type="button" aria-label={`Remove ${p}`} onClick={() => onChange(value.filter((v) => v !== p))} className="rounded-full hover:bg-white/20">
              <X className="h-3.5 w-3.5" aria-hidden />
            </button>
          </span>
        ))}
      </div>
      <div className="flex gap-2">
        <input
          id={id}
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), add())}
          autoComplete="off"
          placeholder="Add a state or city, e.g. Rajasthan or Jaipur"
          className={cn(box, "h-10")}
        />
        <button type="button" onClick={add} disabled={typed.trim().length < 2} className="inline-flex h-10 shrink-0 items-center gap-1 rounded-xl border-[1.5px] border-primary px-4 text-sm font-semibold text-primary transition-colors hover:bg-primary hover:text-white disabled:opacity-40">
          <Plus className="h-4 w-4" aria-hidden /> Add
        </button>
      </div>
    </div>
  );
}
