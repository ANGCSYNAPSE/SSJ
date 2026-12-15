"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRightLeft, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export interface StackItem {
  id?: string;
  name: string;
  src?: string | null;
  /** They moved to serve in another place: "Executive Member · Goa / North Goa / Bardez" (shows a small transfer mark). */
  movedTo?: string | null;
  /** A second line under the name when hovered (their post: "General Secretary"). */
  subtitle?: string | null;
  /** Opens their profile when the face is tapped. */
  onOpen?: () => void;
}

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");

/** One round face: the photo or initials, lifting on hover with the name above it. */
function Face({ item, size, style, className }: { item: StackItem; size: number; style?: React.CSSProperties; className?: string }) {
  // a face that opens a profile is a button; the rest are pictures
  const Tag = item.onOpen ? "button" : "span";
  return (
    <Tag
      {...(item.onOpen
        ? {
            type: "button" as const,
            onClick: (e: React.MouseEvent) => {
              e.preventDefault();
              e.stopPropagation();
              item.onOpen?.();
            },
          }
        : {})}
      aria-label={[item.name, item.subtitle, item.movedTo && `now serving as ${item.movedTo}`].filter(Boolean).join(", ")}
      className={cn(
        "group/face relative block shrink-0 rounded-full bg-white p-[2px] shadow-[0_2px_6px_rgba(62,24,21,0.18)] ring-1 ring-[#e8d7bf] transition-all duration-300 ease-out hover:z-20 hover:-translate-y-1 hover:scale-110 hover:ring-[#d48a12]",
        className,
      )}
      style={{ width: size, height: size, ...style }}
    >
      {item.src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={item.src} alt="" className="h-full w-full rounded-full object-cover" loading="lazy" width={40} height={40} />
      ) : (
        <span className="notranslate flex h-full w-full items-center justify-center rounded-full bg-gradient-to-br from-[#f9e29c] to-[#d48a12] font-bold text-[#5a1d0f]" style={{ fontSize: Math.max(9, size * 0.34) }} translate="no">
          {initials(item.name)}
        </span>
      )}
      <span
        role="tooltip"
        translate="no"
        className="notranslate pointer-events-none absolute bottom-full left-1/2 z-40 mb-2 -translate-x-1/2 translate-y-1 whitespace-nowrap rounded-lg bg-[#3e1815] px-2.5 py-1 text-[11px] font-semibold text-white opacity-0 shadow-lg transition-all duration-150 group-hover/face:translate-y-0 group-hover/face:opacity-100"
      >
        {item.name}
        {item.subtitle && <span className="block text-[10px] font-medium text-[#ffe9b0]">{item.subtitle}</span>}
        {item.movedTo && <span className="block text-[10px] font-medium text-[#ffe9b0]">{`Now serving: ${item.movedTo}`}</span>}
      </span>
      {/* moved to serve in another place: a small transfer mark on the photo */}
      {item.movedTo && (
        <span
          aria-hidden
          className="absolute -bottom-0.5 -right-0.5 z-10 flex items-center justify-center rounded-full bg-[#1d6fb8] text-white ring-2 ring-white"
          style={{ width: Math.max(13, Math.round(size * 0.44)), height: Math.max(13, Math.round(size * 0.44)) }}
        >
          <ArrowRightLeft style={{ width: Math.max(8, Math.round(size * 0.26)), height: Math.max(8, Math.round(size * 0.26)) }} strokeWidth={2.75} />
        </span>
      )}
    </Tag>
  );
}

/** The round button at the end: "+N" opens everyone, "−" closes. */
function Toggle({ label, title, onClick, size, open, dark }: { label: string; title: string; onClick: () => void; size: number; open: boolean; dark: boolean }) {
  return (
    <button
      type="button"
      onClick={(e) => {
        // the stack may sit inside a card that is itself a link
        e.preventDefault();
        e.stopPropagation();
        onClick();
      }}
      aria-expanded={open}
      title={title}
      className={cn(
        "relative flex shrink-0 items-center justify-center rounded-full font-bold transition-all duration-200 hover:scale-105 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#d48a12]",
        open
          ? dark
            ? "border-2 border-[#ffd66b] bg-white/10 text-[#ffe9b0]"
            : "border-2 border-[#3e1815] bg-[#f4ece2] text-[#3e1815]"
          : "border-2 border-white bg-[#f4ece2] text-[#6b4f4f] shadow-[0_2px_6px_rgba(62,24,21,0.12)] hover:bg-[#fff1dc]",
      )}
      style={{ width: size, height: size, fontSize: Math.max(10, size * (open ? 0.5 : 0.32)) }}
    >
      {label}
    </button>
  );
}

/**
 * Overlapping round photos with "+N" for the rest. "+N" opens everyone side by side (more are fetched with `loadMore` when
 * only a few came with the page) and "−" closes them again. The open row floats over the same spot, wrapping within
 * `panelWidth`, so nothing around it moves. Hovering a face lifts it and shows the name.
 */
export default function AvatarStack({
  items,
  total,
  max = 4,
  size = 36,
  loadMore,
  openMax = 24,
  tone = "light",
  className,
}: {
  items: StackItem[];
  /** Everyone there, when more than `items`. */
  total?: number;
  max?: number;
  size?: number;
  /** Fetches everyone (or more of them) when the stack is opened. */
  loadMore?: () => Promise<StackItem[]>;
  /** The most faces shown when open. */
  openMax?: number;
  /** "dark" on a maroon background. */
  tone?: "light" | "dark";
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [all, setAll] = useState<StackItem[] | null>(null);
  const [loading, setLoading] = useState(false);
  const box = useRef<HTMLSpanElement>(null);

  // close when tapping elsewhere or pressing Escape
  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    const key = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", away);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("mousedown", away);
      document.removeEventListener("keydown", key);
    };
  }, [open]);

  const count = Math.max(total ?? items.length, items.length);
  const shown = items.slice(0, max);
  const rest = count - shown.length;
  if (!shown.length) return null;
  const overlap = Math.round(size * 0.32);

  const toggle = () => {
    const next = !open;
    setOpen(next);
    if (next && loadMore && all === null && count > items.length) {
      setLoading(true);
      loadMore()
        .then((more) => {
          // the faces already here first, then the rest, each person once
          const seen = new Set(items.map((i) => i.id ?? i.name));
          setAll([...items, ...more.filter((m) => !seen.has(m.id ?? m.name))]);
        })
        .catch(() => setAll(items))
        .finally(() => setLoading(false));
    }
  };

  const everyone = (all ?? items).slice(0, openMax);
  const notShown = count - everyone.length;

  return (
    <span ref={box} className={cn("relative inline-flex justify-center", className)}>
      {/* closed: the stack (it keeps its place while open, so nothing around it moves) */}
      <span className={cn("group/stack inline-flex items-center transition-opacity duration-200", open && "pointer-events-none opacity-0")} aria-hidden={open}>
        {shown.map((item, i) => (
          <Face
            key={item.id ?? i}
            item={item}
            size={size}
            // each face sits over the one before it, and "+N" over them all, as in a fanned hand of cards
            style={{ zIndex: i + 1, marginLeft: i > 0 ? -overlap : 0 }}
            className={i > 0 ? "group-hover/stack:!ml-[-4px]" : undefined}
          />
        ))}
        {rest > 0 ? (
          <span style={{ marginLeft: -overlap, zIndex: shown.length + 1 }} className="relative transition-all duration-300 group-hover/stack:!ml-[-4px]">
            <Toggle label={`+${rest > 99 ? "99" : rest}`} title={`Show all ${count}`} onClick={toggle} size={size} open={false} dark={tone === "dark"} />
          </span>
        ) : null}
      </span>

      {/* open: everyone side by side, over the same spot, with "−" to close */}
      {open && (
        <span
          className={cn(
            "absolute left-1/2 top-[-6px] z-30 flex w-max max-w-[min(var(--stack-panel,220px),90vw)] -translate-x-1/2 animate-[stackOpen_180ms_ease-out] flex-wrap items-center justify-center gap-1.5 rounded-2xl p-1.5 shadow-[0_14px_34px_rgba(62,24,21,0.22)]",
            tone === "dark" ? "bg-[#5a1a14] ring-1 ring-[#ffd66b]/30" : "bg-white ring-1 ring-[#e8d7bf]",
          )}
        >
          {everyone.map((item, i) => (
            <Face key={item.id ?? i} item={item} size={size} />
          ))}
          {loading && (
            <span className="flex shrink-0 items-center justify-center rounded-full bg-[#f4ece2] text-[#9a7a52]" style={{ width: size, height: size }}>
              <Loader2 className="h-4 w-4 animate-spin" aria-label="Loading" />
            </span>
          )}
          {!loading && notShown > 0 && (
            <span className={cn("px-1 text-[11px] font-bold", tone === "dark" ? "text-[#ffe9b0]" : "text-[#6b4f4f]")}>{`+${notShown} more`}</span>
          )}
          <Toggle label="−" title="Show fewer" onClick={toggle} size={size} open dark={tone === "dark"} />
        </span>
      )}
    </span>
  );
}
