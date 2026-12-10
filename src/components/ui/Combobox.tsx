"use client";

import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { Check, ChevronDown, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export interface ComboOption {
  value: string;
  label: string;
  /** smaller words beside it ("Union Territory", "Danta Ramgarh tehsil") */
  hint?: string;
}

/** At most this many are drawn at once; typing finds the rest. */
const SHOWN = 80;
const clean = (s: string) => s.replace(/›/g, " ").trim().replace(/\s+/g, " ").slice(0, 60);

/** A dropdown that can be typed in to find a choice. With `allowCustom`, a name that is not in the list can be used as typed. */
export default function Combobox({
  id,
  value,
  onChange,
  options,
  placeholder,
  disabled,
  loading,
  invalid,
  allowCustom,
  describedBy,
}: {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  options: ComboOption[];
  placeholder?: string;
  disabled?: boolean;
  loading?: boolean;
  invalid?: boolean;
  allowCustom?: boolean;
  describedBy?: string;
}) {
  const listId = useId();
  const list = useRef<HTMLUListElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);

  const chosen = options.find((o) => o.value === value);
  const shownValue = chosen?.label ?? value;

  // the names that start with what was typed, then those that only contain it
  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    const starts: ComboOption[] = [];
    const has: ComboOption[] = [];
    for (const o of options) {
      const name = o.label.toLowerCase();
      if (name.startsWith(q)) starts.push(o);
      else if (name.includes(q)) has.push(o);
    }
    return [...starts, ...has];
  }, [options, query]);

  const shown = matches.slice(0, SHOWN);
  const typed = clean(query);
  const custom = allowCustom && typed.length >= 2 && !options.some((o) => o.label.toLowerCase() === typed.toLowerCase()) ? typed : null;
  const count = shown.length + (custom ? 1 : 0);

  useEffect(() => {
    // scrolls the list alone, never the page
    const ul = list.current;
    const li = open ? (ul?.children[active] as HTMLElement | undefined) : undefined;
    if (!ul || !li) return;
    if (li.offsetTop < ul.scrollTop) ul.scrollTop = li.offsetTop;
    else if (li.offsetTop + li.offsetHeight > ul.scrollTop + ul.clientHeight) ul.scrollTop = li.offsetTop + li.offsetHeight - ul.clientHeight;
  }, [active, open]);

  function show() {
    if (disabled || open) return;
    setQuery("");
    setActive(Math.max(0, options.slice(0, SHOWN).findIndex((o) => o.value === value)));
    setOpen(true);
  }
  function pick(v: string) {
    onChange(v);
    setOpen(false);
  }
  function pickAt(i: number) {
    if (shown[i]) pick(shown[i].value);
    else if (custom && i === shown.length) pick(custom);
  }

  function onKeyDown(e: KeyboardEvent) {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!open) return show();
      if (count) setActive((a) => (a + (e.key === "ArrowDown" ? 1 : count - 1)) % count);
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (open) pickAt(active);
      else show();
    } else if (e.key === "Escape" && open) {
      e.stopPropagation();
      setOpen(false);
    }
  }

  const row = (i: number) => cn("flex cursor-pointer items-center gap-2 px-3.5 py-2.5 text-sm text-[#3e1815]", i === active && "bg-[#ffe0b5]");

  return (
    <div className="relative">
      <input
        id={id}
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={open && count ? `${listId}-${active}` : undefined}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        autoComplete="off"
        spellCheck={false}
        translate="no"
        disabled={disabled}
        value={open ? query : shownValue}
        placeholder={open && shownValue ? shownValue : loading ? "Loading…" : placeholder}
        onChange={(e) => {
          setOpen(true);
          setQuery(e.target.value);
          setActive(0);
        }}
        onFocus={show}
        onClick={show}
        onBlur={() => setOpen(false)}
        onKeyDown={onKeyDown}
        className={cn(
          "notranslate w-full truncate rounded-xl border bg-white py-3 pl-3.5 pr-10 text-[15px] text-[#3e1815] shadow-sm transition placeholder:text-[#8a8580] focus:border-[#e87722] focus:outline-none focus:ring-2 focus:ring-[#e87722]/20 disabled:cursor-not-allowed disabled:bg-[#f6f2ec] disabled:opacity-70",
          invalid ? "border-red-400" : "border-[#e8d7bf]",
        )}
      />
      {loading ? (
        <Loader2 className="pointer-events-none absolute right-3 top-1/2 -mt-2 h-4 w-4 animate-spin text-[#9a7a52]" aria-hidden />
      ) : (
        <ChevronDown className={cn("pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9a7a52] transition-transform", open && "rotate-180")} aria-hidden />
      )}

      {open && (
        // a solid colour that is not bg-white, which the profile's glass panels make see-through.
        // pressing the list keeps the cursor in the box, so it does not close first
        <div className="absolute inset-x-0 top-full z-30 mt-1.5 overflow-hidden rounded-xl border border-[#dcb98a] bg-[#fff5e4] shadow-[0_16px_40px_rgba(62,24,21,0.28)]" onMouseDown={(e) => e.preventDefault()}>
          <ul ref={list} id={listId} role="listbox" translate="no" className="notranslate relative max-h-64 overflow-y-auto py-1">
            {shown.map((o, i) => (
              <li key={o.value} id={`${listId}-${i}`} role="option" aria-selected={o.value === value} onMouseEnter={() => setActive(i)} onClick={() => pickAt(i)} className={row(i)}>
                <span className="min-w-0 flex-1 truncate">{o.label}</span>
                {o.hint && <span className="max-w-[45%] shrink-0 truncate text-xs text-[#7a5a3a]">{o.hint}</span>}
                {o.value === value && <Check className="h-4 w-4 shrink-0 text-[#e87722]" aria-hidden />}
              </li>
            ))}
            {custom && (
              <li id={`${listId}-${shown.length}`} role="option" aria-selected={false} onMouseEnter={() => setActive(shown.length)} onClick={() => pick(custom)} className={cn(row(shown.length), "font-semibold text-[#b45309]")}>
                {`Use “${custom}”`}
              </li>
            )}
          </ul>
          {!count && <p className="px-3.5 pb-3 pt-1 text-sm text-[#6b5a52]">{loading ? "Loading…" : allowCustom ? "Type the name to add it." : "No match found."}</p>}
          {matches.length > SHOWN && <p className="border-t border-[#ecd7b5] px-3.5 py-2 text-xs text-[#6b5a52]">{`${matches.length.toLocaleString("en-IN")} places. Type to find yours.`}</p>}
        </div>
      )}
    </div>
  );
}
