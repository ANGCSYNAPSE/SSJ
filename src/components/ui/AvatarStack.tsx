"use client";

import { cn } from "@/lib/utils";

export interface StackItem {
  id?: string;
  name: string;
  src?: string | null;
}

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");

/**
 * Overlapping round photos, with "+N" for the rest. Hovering the stack spreads it a little; hovering a face lifts it and shows
 * the name. Photos that are missing show initials. Inside a link, pass no `onAvatarClick` (the faces are then plain pictures,
 * not buttons, so there is never a button inside a link).
 */
export default function AvatarStack({
  items,
  total,
  max = 4,
  size = 36,
  onAvatarClick,
  className,
}: {
  items: StackItem[];
  /** Everyone there, when more than `items`: the rest are shown as "+N". */
  total?: number;
  max?: number;
  size?: number;
  onAvatarClick?: (item: StackItem) => void;
  className?: string;
}) {
  const shown = items.slice(0, max);
  const rest = Math.max(0, (total ?? items.length) - shown.length);
  if (!shown.length && !rest) return null;
  const overlap = Math.round(size * 0.32);

  return (
    <span className={cn("group/stack inline-flex items-center", className)} style={{ ["--overlap" as string]: `-${overlap}px` }}>
      {shown.map((item, i) => {
        const face = (
          <>
            {item.src ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={item.src} alt="" className="h-full w-full rounded-full object-cover" loading="lazy" />
            ) : (
              <span className="notranslate flex h-full w-full items-center justify-center rounded-full bg-gradient-to-br from-[#f9e29c] to-[#d48a12] font-bold text-[#5a1d0f]" style={{ fontSize: Math.max(9, size * 0.34) }} translate="no">
                {initials(item.name)}
              </span>
            )}
            {/* the name, above the face it belongs to */}
            <span
              role="tooltip"
              translate="no"
              className="notranslate pointer-events-none absolute bottom-full left-1/2 z-30 mb-2 -translate-x-1/2 translate-y-1 whitespace-nowrap rounded-lg bg-[#3e1815] px-2.5 py-1 text-[11px] font-semibold text-white opacity-0 shadow-lg transition-all duration-150 group-hover/face:translate-y-0 group-hover/face:opacity-100"
            >
              {item.name}
            </span>
          </>
        );
        const look = cn(
          "group/face relative block shrink-0 rounded-full bg-white p-[2px] shadow-[0_2px_6px_rgba(62,24,21,0.18)] ring-1 ring-[#e8d7bf] transition-all duration-200 ease-out",
          "hover:z-20 hover:-translate-y-1 hover:scale-110 hover:ring-[#d48a12]",
          // spread a little while the stack is hovered
          i > 0 && "[margin-left:var(--overlap)] group-hover/stack:ml-[-4px]",
        );
        const style = { width: size, height: size, zIndex: shown.length - i };
        return onAvatarClick ? (
          <button key={item.id ?? i} type="button" aria-label={item.name} onClick={() => onAvatarClick(item)} className={look} style={style}>
            {face}
          </button>
        ) : (
          <span key={item.id ?? i} aria-label={item.name} className={look} style={style}>
            {face}
          </span>
        );
      })}
      {rest > 0 && (
        <span
          className={cn(
            "relative flex shrink-0 items-center justify-center rounded-full border-2 border-white bg-[#f4ece2] font-bold text-[#6b4f4f] shadow-[0_2px_6px_rgba(62,24,21,0.12)] transition-all duration-200",
            shown.length > 0 && "[margin-left:var(--overlap)] group-hover/stack:ml-[-4px]",
          )}
          style={{ width: size, height: size, fontSize: Math.max(10, size * 0.32) }}
          aria-label={`${rest} more`}
        >
          {`+${rest > 99 ? "99" : rest}`}
        </span>
      )}
    </span>
  );
}
