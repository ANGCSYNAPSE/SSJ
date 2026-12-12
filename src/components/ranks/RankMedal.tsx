"use client";

import { useId } from "react";
import { cn } from "@/lib/utils";
import { metalOf, rankName, type Rank } from "@/lib/ranks";

/** A point on the circle round the medal's middle (angles in degrees, 0 = right, 90 = down). */
const at = (r: number, deg: number) => {
  const a = (deg * Math.PI) / 180;
  return { x: 50 + r * Math.cos(a), y: 50 + r * Math.sin(a) };
};

/** A pointed leaf, drawn from its stalk (0, 0) towards +x, 8.6 long. */
const LEAF = "M0 0 C1.8 -2.5 5.4 -2.8 8.6 0 C5.4 2.8 1.8 2.5 0 0Z";

/** One branch of the laurel: a stem along an arc with pairs of leaves, all pointing up the branch. */
function Branch({ from, to }: { from: number; to: number }) {
  const n = 7;
  const up = to > from ? 1 : -1;
  const leaves = Array.from({ length: n }, (_, i) => {
    const deg = from + ((to - from) * (i + 0.35)) / n;
    const p = at(29.5, deg);
    // along the stem (its tangent, towards the top), each pair spread out and in
    const along = deg + 90 * up;
    const size = 0.78 + 0.22 * (1 - i / n);
    return (
      <g key={i} transform={`translate(${p.x} ${p.y}) rotate(${along}) scale(${size})`}>
        <path d={LEAF} transform={`rotate(${-38 * up})`} />
        <path d={LEAF} transform={`rotate(${38 * up})`} />
      </g>
    );
  });
  const a = at(29.5, from);
  const b = at(29.5, to);
  return (
    <g>
      <path d={`M${a.x} ${a.y} A29.5 29.5 0 0 ${to > from ? 1 : 0} ${b.x} ${b.y}`} fill="none" stroke="currentColor" strokeWidth={1.1} strokeLinecap="round" />
      {leaves}
    </g>
  );
}

/** A five-pointed star at (x, y). */
const star = (x: number, y: number, r: number) =>
  Array.from({ length: 10 }, (_, i) => {
    const rr = i % 2 ? r * 0.45 : r;
    const a = (Math.PI / 5) * i - Math.PI / 2;
    return `${(x + rr * Math.cos(a)).toFixed(2)},${(y + rr * Math.sin(a)).toFixed(2)}`;
  }).join(" ");

/**
 * The medal for a rank, struck in its metal: a thick bevelled rim, a brushed face with a raised laurel and stars, its step
 * (3, 2 or 1) pressed into the middle, stars for how far up the metal they are (one at step 3, all three at step 1), and
 * two metal ribbons with notched ends. The light comes from the top left. Drawn here, so it is sharp at any size; small
 * medals (in a chip) leave out the fine detail.
 */
export default function RankMedal({ rank, size = 48, className, ribbons = true }: { rank: Pick<Rank, "tier" | "division" | "name">; size?: number; className?: string; ribbons?: boolean }) {
  const id = useId().replace(/:/g, "");
  const metal = metalOf(rank.tier);
  if (!metal) return null;
  const step = rank.division ?? null;
  const lit = step ? 4 - step : 3;
  const h = ribbons ? 126 : 100;
  const fine = size >= 30;
  const u = (name: string) => `url(#${id}${name})`;
  const rim = metal.rim ?? [metal.hi, metal.mid, metal.lo, metal.mid, metal.hi, metal.mid, metal.lo];

  return (
    <svg viewBox={`0 0 100 ${h}`} width={size} height={(size * h) / 100} className={cn("shrink-0 drop-shadow-[0_4px_6px_rgba(30,10,4,0.4)]", className)} role="img" aria-label={rank.name}>
      <defs>
        {/* the rim: bands of light and shade, as polished metal round a circle catches them */}
        <linearGradient id={`${id}rim`} x1="0.1" y1="0" x2="0.9" y2="1">
          {rim.map((c, i) => (
            <stop key={i} offset={i / (rim.length - 1)} stopColor={c} />
          ))}
        </linearGradient>
        {/* the inner lip: lit below, shaded above, so the face sits lower than the rim */}
        <linearGradient id={`${id}lip`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={metal.lo} />
          <stop offset="0.5" stopColor={metal.mid} />
          <stop offset="1" stopColor={metal.hi} />
        </linearGradient>
        <radialGradient id={`${id}face`} cx="0.36" cy="0.3" r="0.85">
          <stop offset="0" stopColor={metal.face[0]} />
          <stop offset="0.55" stopColor={metal.mid} />
          <stop offset="1" stopColor={metal.face[1]} />
        </radialGradient>
        {/* a broad sheen across the face */}
        <linearGradient id={`${id}sheen`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0.15" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.38" stopColor="#fff" stopOpacity="0.34" />
          <stop offset="0.5" stopColor="#fff" stopOpacity="0.06" />
          <stop offset="0.72" stopColor="#000" stopOpacity="0.16" />
        </linearGradient>
        <linearGradient id={`${id}rib`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={metal.lo} />
          <stop offset="0.3" stopColor={metal.hi} />
          <stop offset="0.55" stopColor={metal.mid} />
          <stop offset="1" stopColor={metal.lo} />
        </linearGradient>
        <clipPath id={`${id}clip`}>
          <circle cx="50" cy="50" r="35.6" />
        </clipPath>
        {/* fine brushing, left to right */}
        <filter id={`${id}brush`} x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.012 0.75" numOctaves="2" seed="7" />
          <feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 1.3 -0.55" />
        </filter>
        {/* raised: light on the top left edge, shadow on the bottom right */}
        <filter id={`${id}raise`} x="-10%" y="-10%" width="120%" height="120%">
          <feOffset in="SourceAlpha" dx="-0.55" dy="-0.6" result="up" />
          <feFlood floodColor={metal.hi} floodOpacity="0.95" />
          <feComposite in2="up" operator="in" result="light" />
          <feOffset in="SourceAlpha" dx="0.75" dy="0.9" result="down" />
          <feFlood floodColor={metal.lo} floodOpacity="1" />
          <feComposite in2="down" operator="in" result="shade" />
          <feMerge>
            <feMergeNode in="shade" />
            <feMergeNode in="light" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        {/* pressed in: the opposite */}
        <filter id={`${id}press`} x="-10%" y="-10%" width="120%" height="120%">
          <feOffset in="SourceAlpha" dx="0.7" dy="0.9" result="down" />
          <feFlood floodColor={metal.hi} floodOpacity="0.9" />
          <feComposite in2="down" operator="in" result="light" />
          <feMerge>
            <feMergeNode in="light" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {ribbons && (
        <g>
          {/* two metal tails with notched ends, under the medal */}
          <path d="M33 74 L47 80 L41 121 L34.5 113 L27 119 Z" fill={u("rib")} stroke={metal.lo} strokeOpacity="0.55" strokeWidth="0.7" strokeLinejoin="round" />
          <path d="M67 74 L53 80 L59 121 L65.5 113 L73 119 Z" fill={u("rib")} stroke={metal.lo} strokeOpacity="0.55" strokeWidth="0.7" strokeLinejoin="round" />
          {fine && (
            <>
              <path d="M38.5 79 L33.6 113 M61.5 79 L66.4 113" stroke={metal.hi} strokeOpacity="0.5" strokeWidth="0.8" />
              {/* the medal's shadow falling on the ribbons */}
              <ellipse cx="50" cy="88" rx="22" ry="7" fill="#000" opacity="0.28" style={{ filter: "blur(2px)" }} />
            </>
          )}
        </g>
      )}

      {/* the rim: a thick polished band, its outer and inner edges catching the light */}
      <circle cx="50" cy="50" r="45.5" fill={u("rim")} />
      <circle cx="50" cy="50" r="45" fill="none" stroke={metal.lo} strokeOpacity="0.7" strokeWidth="0.9" />
      <circle cx="50" cy="50" r="43.4" fill="none" stroke={metal.hi} strokeOpacity="0.55" strokeWidth="0.8" />
      <circle cx="50" cy="50" r="38" fill="none" stroke={u("lip")} strokeWidth="2.6" />
      <circle cx="50" cy="50" r="35.6" fill={u("face")} />

      <g clipPath={u("clip")}>
        {fine && <rect x="10" y="10" width="80" height="80" filter={u("brush")} opacity="0.32" style={{ mixBlendMode: "overlay" }} />}
        {/* a raised ring just inside the edge */}
        <circle cx="50" cy="50" r="33.3" fill="none" stroke={metal.mid} strokeWidth="0.9" filter={fine ? u("raise") : undefined} />
      </g>

      {/* the laurel and the stars, struck up from the face */}
      <g filter={fine ? u("raise") : undefined} fill={metal.mid} color={metal.mid}>
        {fine && (
          <>
            <Branch from={130} to={222} />
            <Branch from={50} to={-42} />
          </>
        )}
        {[38.5, 50, 61.5].map((x, i) => (
          <polygon key={x} points={star(x, i === 1 ? 24 : 26, fine ? 3.9 : 5)} opacity={i < lit ? 1 : 0.35} />
        ))}
      </g>

      {/* the step, pressed into the face */}
      {step ? (
        <text x="50" y="65.5" textAnchor="middle" fontFamily="Georgia, 'Times New Roman', serif" fontWeight="700" fontSize="33" fill={metal.ink} filter={fine ? u("press") : undefined}>
          {step}
        </text>
      ) : null}

      {/* the sheen of polished metal */}
      <circle cx="50" cy="50" r="35.6" fill={u("sheen")} />
      <path d="M14 38 A37 37 0 0 1 42 9.5" fill="none" stroke="#fff" strokeOpacity="0.55" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

/** "🏅 Silver 2" as a small pill in the rank's colour. */
export function RankChip({ rank, hindi = false, className }: { rank: Rank; hindi?: boolean; className?: string }) {
  const metal = metalOf(rank.tier);
  if (!metal) return null;
  return (
    <span
      className={cn("inline-flex items-center gap-1.5 rounded-full py-0.5 pl-0.5 pr-3 text-xs font-bold", className)}
      style={{ background: metal.wash, color: metal.lo, boxShadow: `inset 0 0 0 1px ${metal.mid}` }}
      title={`Rank: ${rank.name}`}
    >
      <RankMedal rank={rank} size={20} ribbons={false} className="drop-shadow-none" />
      <span translate="no" className="notranslate">
        {rankName(rank, hindi)}
      </span>
    </span>
  );
}

/** The ring round a photo in the rank's metal (a gradient), or null for no rank. */
export const rankRing = (rank: Pick<Rank, "tier"> | null | undefined) => {
  const metal = metalOf(rank?.tier);
  return metal ? `linear-gradient(135deg, ${metal.hi}, ${metal.mid} 45%, ${metal.lo} 80%, ${metal.mid})` : null;
};
