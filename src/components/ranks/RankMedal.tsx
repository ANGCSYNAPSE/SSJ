"use client";

import { useId } from "react";
import { cn } from "@/lib/utils";
import { metalOf, rankName, type Rank } from "@/lib/ranks";

/** A point on the circle round the medal's middle (angles in degrees, 0 = right, 90 = down). */
const at = (r: number, deg: number) => {
  const a = (deg * Math.PI) / 180;
  return { x: 50 + r * Math.cos(a), y: 50 + r * Math.sin(a) };
};

/** One branch of the laurel: leaves along an arc, alternately in and out, each lying along the stem. */
function Branch({ from, to, colour }: { from: number; to: number; colour: string }) {
  const n = 7;
  const leaves = Array.from({ length: n }, (_, i) => {
    const deg = from + ((to - from) * (i + 0.5)) / n;
    const out = i % 2 === 0 ? 2.6 : -2.6;
    const p = at(29 + out, deg);
    // tangent to the circle, tipped towards the top of the medal
    const tilt = deg + 90 + (to > from ? 28 : -28) * (out > 0 ? 1 : -1);
    return <ellipse key={i} cx={p.x} cy={p.y} rx={4.3} ry={1.75} transform={`rotate(${tilt} ${p.x} ${p.y})`} fill={colour} />;
  });
  const a = at(29, from);
  const b = at(29, to);
  return (
    <g opacity={0.62}>
      <path d={`M${a.x} ${a.y} A29 29 0 0 ${to > from ? 1 : 0} ${b.x} ${b.y}`} fill="none" stroke={colour} strokeWidth={0.9} />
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
 * The medal for a rank: a metal disc with a laurel, its step (3, 2 or 1) in the middle, stars for how far up the metal they
 * are (one at step 3, all three at step 1), and two ribbons. Drawn here, so it is sharp at any size.
 */
export default function RankMedal({ rank, size = 48, className, ribbons = true }: { rank: Pick<Rank, "tier" | "division" | "name">; size?: number; className?: string; ribbons?: boolean }) {
  const id = useId().replace(/:/g, "");
  const metal = metalOf(rank.tier);
  if (!metal) return null;
  const step = rank.division ?? null;
  const lit = step ? 4 - step : 3;
  const h = ribbons ? 124 : 96;

  return (
    <svg viewBox={`0 0 100 ${h}`} width={size} height={(size * h) / 100} className={cn("shrink-0 drop-shadow-[0_3px_5px_rgba(40,15,5,0.28)]", className)} role="img" aria-label={rank.name}>
      <defs>
        <linearGradient id={`${id}rim`} x1="0" y1="0" x2="1" y2="1">
          {(metal.rim ?? [metal.hi, metal.mid, metal.lo, metal.mid]).map((c, i, all) => (
            <stop key={i} offset={metal.rim ? i / (all.length - 1) : [0, 0.45, 0.8, 1][i]} stopColor={c} />
          ))}
        </linearGradient>
        <radialGradient id={`${id}face`} cx="0.38" cy="0.32" r="0.8">
          <stop offset="0" stopColor={metal.face[0]} />
          <stop offset="1" stopColor={metal.face[1]} />
        </radialGradient>
        <linearGradient id={`${id}rib`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={metal.ribbon[0]} />
          <stop offset="1" stopColor={metal.ribbon[1]} />
        </linearGradient>
        <clipPath id={`${id}clip`}>
          <circle cx="50" cy="50" r="36.5" />
        </clipPath>
      </defs>

      {ribbons && (
        <g>
          <polygon points="35,76 50,83 38,121 31,112 22,118" fill={`url(#${id}rib)`} />
          <polygon points="65,76 50,83 62,121 69,112 78,118" fill={`url(#${id}rib)`} />
          <path d="M42 81 L33 112 M58 81 L67 112" stroke={metal.ribbon[1]} strokeWidth="1.2" opacity="0.5" />
        </g>
      )}

      {/* the rim and the face */}
      <circle cx="50" cy="50" r="45" fill={`url(#${id}rim)`} />
      <circle cx="50" cy="50" r="44.5" fill="none" stroke={metal.lo} strokeOpacity="0.45" />
      <circle cx="50" cy="50" r="38.6" fill="none" stroke={metal.hi} strokeOpacity="0.75" strokeWidth="1.1" />
      <circle cx="50" cy="50" r="36.5" fill={`url(#${id}face)`} />
      <circle cx="50" cy="50" r="36.5" fill="none" stroke={metal.lo} strokeOpacity="0.55" strokeWidth="1.3" />

      <Branch from={128} to={218} colour={metal.ink} />
      <Branch from={52} to={-38} colour={metal.ink} />

      {/* stars: how far up this metal (one, two or three) */}
      {[38.5, 50, 61.5].map((x, i) => (
        <polygon key={x} points={star(x, i === 1 ? 24.5 : 26.5, 3.7)} fill={i < lit ? metal.ink : "none"} stroke={metal.ink} strokeWidth={i < lit ? 0 : 0.8} opacity={i < lit ? 0.9 : 0.45} />
      ))}

      {/* the step, pressed into the face */}
      {step ? (
        <>
          <text x="50" y="67" textAnchor="middle" fontFamily="Georgia, 'Times New Roman', serif" fontWeight="700" fontSize="34" fill={metal.hi} opacity="0.7">
            {step}
          </text>
          <text x="50" y="66" textAnchor="middle" fontFamily="Georgia, 'Times New Roman', serif" fontWeight="700" fontSize="34" fill={metal.ink}>
            {step}
          </text>
        </>
      ) : null}

      {/* a soft shine across the top */}
      <g clipPath={`url(#${id}clip)`}>
        <ellipse cx="36" cy="28" rx="26" ry="11" transform="rotate(-28 36 28)" fill="#fff" opacity="0.22" />
      </g>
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
