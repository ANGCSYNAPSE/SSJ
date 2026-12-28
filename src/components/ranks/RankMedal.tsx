"use client";

import { useId } from "react";
import { cn } from "@/lib/utils";
import { metalOf, rankName, type Emblem as EmblemKind, type Rank } from "@/lib/ranks";

/** A point on the circle round the medal's middle (angles in degrees, 0 = right, 90 = down). */
const at = (r: number, deg: number) => {
  const a = (deg * Math.PI) / 180;
  return { x: 50 + r * Math.cos(a), y: 50 + r * Math.sin(a) };
};

/** A pointed leaf, drawn from its stalk (0, 0) towards +x, 8 long. */
const LEAF = "M0 0 C1.7 -2.3 5 -2.6 8 0 C5 2.6 1.7 2.3 0 0Z";

/** One branch of the laurel: a stem along an arc of radius `r` with pairs of leaves, all pointing up the branch. */
function Branch({ from, to, r }: { from: number; to: number; r: number }) {
  const n = 6;
  const up = to > from ? 1 : -1;
  const leaves = Array.from({ length: n }, (_, i) => {
    const deg = from + ((to - from) * (i + 0.4)) / n;
    const p = at(r, deg);
    const along = deg + 90 * up;
    const size = 0.7 + 0.25 * (1 - i / n);
    return (
      <g key={i} transform={`translate(${p.x} ${p.y}) rotate(${along}) scale(${size})`}>
        <path d={LEAF} transform={`rotate(${-36 * up})`} />
        <path d={LEAF} transform={`rotate(${36 * up})`} />
      </g>
    );
  });
  const a = at(r, from);
  const b = at(r, to);
  return (
    <g>
      <path d={`M${a.x} ${a.y} A${r} ${r} 0 0 ${to > from ? 1 : 0} ${b.x} ${b.y}`} fill="none" stroke="currentColor" strokeWidth={0.9} strokeLinecap="round" />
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

/** The rosette's serrated edge: `n` points between two radii. */
const serrated = (n: number, outer: number, inner: number) =>
  Array.from({ length: n * 2 }, (_, i) => {
    const p = at(i % 2 ? inner : outer, (360 / (n * 2)) * i - 90);
    return `${p.x.toFixed(2)},${p.y.toFixed(2)}`;
  }).join(" ");

/**
 * What stands in the middle of a medal of the new ranks (they have no step number): a star, a pearl, a cut gem, a diamond or a
 * crown, struck up from the face. Drawn round (50, 52) in the medal's 100-wide box; `dy` moves it (the ribbon's medal is lower).
 */
function Emblem({ kind, fill, edge, filter, dy = 0, scale = 1 }: { kind: EmblemKind; fill: string; edge: string; filter?: string; dy?: number; scale?: number }) {
  const common = { fill, stroke: edge, strokeWidth: 1.4, strokeLinejoin: "round" as const, paintOrder: "stroke" as const };
  const facet = { fill: "none", stroke: edge, strokeOpacity: 0.55, strokeWidth: 0.9, strokeLinejoin: "round" as const };
  let shape;
  switch (kind) {
    case "stars":
      shape = (
        <>
          <polygon points={star(50, 51, 15)} {...common} />
          <polygon points={star(31, 62, 6.5)} {...common} />
          <polygon points={star(69, 62, 6.5)} {...common} />
        </>
      );
      break;
    case "pearl":
      shape = (
        <>
          <circle cx="50" cy="53" r="13.5" {...common} />
          <circle cx="45.5" cy="48" r="4" fill="#fff" opacity="0.7" />
        </>
      );
      break;
    case "gem":
      shape = (
        <>
          <polygon points="37,45 43,36 57,36 63,45 50,69" {...common} />
          <path d="M37 45 H63 M43 36 L47 45 L50 36 L53 45 L57 36 M47 45 L50 69 L53 45" {...facet} />
        </>
      );
      break;
    case "diamond":
      shape = (
        <>
          <polygon points="33,45 41,35 59,35 67,45 50,70" {...common} />
          <path d="M33 45 H67 M41 35 L46 45 L50 35 L54 45 L59 35 M46 45 L50 70 L54 45" {...facet} />
        </>
      );
      break;
    case "diamonds":
      shape = (
        <>
          {[39, 61].map((x) => (
            <g key={x}>
              <polygon points={`${x - 11},47 ${x - 6},40 ${x + 6},40 ${x + 11},47 ${x},64`} {...common} />
              <path d={`M${x - 11} 47 H${x + 11} M${x - 3} 47 L${x} 64 L${x + 3} 47`} {...facet} />
            </g>
          ))}
        </>
      );
      break;
    case "crown":
      shape = (
        <>
          <path d="M33 63 L30 40 L41 50 L50 35 L59 50 L70 40 L67 63 Z" {...common} />
          <rect x="33" y="62" width="34" height="6" rx="1.5" {...common} />
          {[30, 50, 70].map((x, i) => (
            <circle key={x} cx={x} cy={i === 1 ? 34 : 39.5} r="2.4" {...common} />
          ))}
        </>
      );
      break;
    default:
      shape = <polygon points={star(50, 53, 17)} {...common} />;
  }
  return (
    <g filter={filter} transform={`translate(0 ${dy}) translate(50 52) scale(${scale}) translate(-50 -52)`}>
      {shape}
    </g>
  );
}

/**
 * The medal for a rank, as an award rosette struck in its metal: a serrated edge, a bevelled ring with a row of beads, a
 * brushed face with a laurel round the step (3, 2 or 1) standing up in the middle, stars for how far up the metal they are
 * (one at step 3, all three at step 1), and two wide metal ribbons, stitched along their edges, with notched ends. The light
 * comes from the top left. Drawn here, so it is sharp at any size; small medals (in a chip) leave out the fine detail.
 */
export default function RankMedal({ rank, size = 48, className, ribbons = true }: { rank: Pick<Rank, "tier" | "division" | "name">; size?: number; className?: string; ribbons?: boolean }) {
  const id = useId().replace(/:/g, "");
  const metal = metalOf(rank.tier);
  if (!metal) return null;
  const step = rank.division ?? null;
  const lit = step ? 4 - step : 3;
  const h = ribbons ? 128 : 100;
  const fine = size >= 30;
  // the laurel and the row of beads only where there is room for them; on a pin the number must read first
  const rich = size >= 110;
  const u = (name: string) => `url(#${id}${name})`;
  const rim = metal.rim ?? [metal.hi, metal.mid, metal.lo, metal.mid, metal.hi, metal.mid, metal.lo];
  const raise = fine ? u("raise") : undefined;

  return (
    <svg viewBox={`0 0 100 ${h}`} width={size} height={(size * h) / 100} className={cn("shrink-0 drop-shadow-[0_4px_6px_rgba(30,10,4,0.4)]", className)} role="img" aria-label={rank.name}>
      <defs>
        <linearGradient id={`${id}rim`} x1="0.1" y1="0" x2="0.9" y2="1">
          {rim.map((c, i) => (
            <stop key={i} offset={i / (rim.length - 1)} stopColor={c} />
          ))}
        </linearGradient>
        {/* the same bands the other way round, so the ring inside the edge reads as a separate bevel */}
        <linearGradient id={`${id}ring`} x1="0.9" y1="1" x2="0.1" y2="0">
          {rim.map((c, i) => (
            <stop key={i} offset={i / (rim.length - 1)} stopColor={c} />
          ))}
        </linearGradient>
        <radialGradient id={`${id}face`} cx="0.36" cy="0.3" r="0.85">
          <stop offset="0" stopColor={metal.face[0]} />
          <stop offset="0.55" stopColor={metal.mid} />
          <stop offset="1" stopColor={metal.face[1]} />
        </radialGradient>
        <linearGradient id={`${id}num`} x1="0" y1="0" x2="0.6" y2="1">
          <stop offset="0" stopColor={metal.hi} />
          <stop offset="0.5" stopColor={metal.face[0]} />
          <stop offset="1" stopColor={metal.mid} />
        </linearGradient>
        <linearGradient id={`${id}sheen`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0.15" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.36" stopColor="#fff" stopOpacity="0.3" />
          <stop offset="0.5" stopColor="#fff" stopOpacity="0.05" />
          <stop offset="0.75" stopColor="#000" stopOpacity="0.14" />
        </linearGradient>
        {/* a ribbon: brushed metal, lit down its middle */}
        <linearGradient id={`${id}rib`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={metal.lo} />
          <stop offset="0.28" stopColor={metal.mid} />
          <stop offset="0.5" stopColor={metal.hi} />
          <stop offset="0.72" stopColor={metal.mid} />
          <stop offset="1" stopColor={metal.lo} />
        </linearGradient>
        <clipPath id={`${id}clip`}>
          <circle cx="50" cy="50" r="32.5" />
        </clipPath>
        <filter id={`${id}brush`} x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.012 0.75" numOctaves="2" seed="7" />
          <feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 1.3 -0.55" />
        </filter>
        <filter id={`${id}vbrush`} x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.75 0.012" numOctaves="2" seed="3" />
          <feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 1.2 -0.5" />
        </filter>
        {/* raised: light on the top left edge, shadow on the bottom right */}
        <filter id={`${id}raise`} x="-10%" y="-10%" width="120%" height="120%">
          <feOffset in="SourceAlpha" dx="-0.5" dy="-0.55" result="up" />
          <feFlood floodColor={metal.hi} floodOpacity="0.95" />
          <feComposite in2="up" operator="in" result="light" />
          <feOffset in="SourceAlpha" dx="0.7" dy="0.85" result="down" />
          <feFlood floodColor={metal.lo} floodOpacity="1" />
          <feComposite in2="down" operator="in" result="shade" />
          <feMerge>
            <feMergeNode in="shade" />
            <feMergeNode in="light" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {ribbons && (
        <g>
          {/* two wide tails with notched ends, spreading out from under the medal */}
          {[
            "M30 64 L52 72 L42 126 L33 117.5 L21 123.5 Z",
            "M70 64 L48 72 L58 126 L67 117.5 L79 123.5 Z",
          ].map((d, i) => (
            <g key={d}>
              <path d={d} fill={u("rib")} stroke={metal.lo} strokeWidth="0.8" strokeLinejoin="round" />
              {fine && (
                <>
                  <path d={d} fill="#fff" filter={u("vbrush")} opacity="0.22" style={{ mixBlendMode: "overlay" }} />
                  {/* the stitching along both edges */}
                  <path
                    d={i ? "M66.5 70 L74 118 M51.5 77 L60 121" : "M33.5 70 L26 118 M48.5 77 L40 121"}
                    stroke={metal.lo}
                    strokeOpacity="0.75"
                    strokeWidth="0.7"
                    strokeDasharray="1.4 1.3"
                    strokeLinecap="round"
                  />
                </>
              )}
            </g>
          ))}
          {fine && <ellipse cx="50" cy="86" rx="21" ry="6" fill="#000" opacity="0.3" style={{ filter: "blur(2px)" }} />}
        </g>
      )}

      {/* the serrated edge, then a bevelled ring inside it */}
      <polygon points={serrated(fine ? 30 : 20, 47, 42.5)} fill={u("rim")} stroke={metal.lo} strokeWidth="0.6" strokeLinejoin="round" filter={raise} />
      <circle cx="50" cy="50" r="40" fill={u("ring")} />
      <circle cx="50" cy="50" r="40" fill="none" stroke={metal.hi} strokeOpacity="0.7" strokeWidth="0.7" />
      {/* a row of beads round the ring */}
      {rich &&
        Array.from({ length: 36 }, (_, i) => {
          const p = at(36.6, i * 10);
          return <circle key={i} cx={p.x} cy={p.y} r="0.95" fill={metal.mid} filter={raise} />;
        })}
      <circle cx="50" cy="50" r="33.6" fill="none" stroke={metal.lo} strokeOpacity="0.6" strokeWidth="1.2" />
      <circle cx="50" cy="50" r="32.5" fill={u("face")} />

      <g clipPath={u("clip")}>{fine && <rect x="15" y="15" width="70" height="70" filter={u("brush")} opacity="0.32" style={{ mixBlendMode: "overlay" }} />}</g>

      {/* the laurel and the stars, struck up from the face */}
      <g filter={raise} fill={metal.mid} color={metal.mid}>
        {rich && (
          <>
            <Branch from={118} to={222} r={25.5} />
            <Branch from={62} to={-42} r={25.5} />
            <polygon points={star(50, 76.5, 2.6)} />
          </>
        )}
        {(step || rich) &&
          [42, 50, 58].map((x, i) => <polygon key={x} points={star(x, i === 1 ? 22.6 : 24, rich ? 2.7 : 3.6)} opacity={i < lit ? 1 : 0.35} />)}
      </g>

      {/* the step, standing up from the face with a dark edge round it */}
      {step ? (
        <text
          x="50"
          y={rich ? 63.5 : 65}
          textAnchor="middle"
          fontFamily="Georgia, 'Times New Roman', serif"
          fontWeight="700"
          fontSize={rich ? 34 : 42}
          fill={rich ? u("num") : metal.ink}
          stroke={rich ? metal.lo : "none"}
          strokeWidth="1.5"
          paintOrder="stroke"
          filter={raise}
        >
          {step}
        </text>
      ) : (
        <Emblem kind={metal.emblem} fill={rich ? u("num") : metal.ink} edge={metal.lo} filter={raise} scale={rich ? 0.92 : 1.12} dy={rich ? 2 : 3} />
      )}

      {/* the sheen of polished metal */}
      <circle cx="50" cy="50" r="40" fill={u("sheen")} />
      <path d="M16 36 A36 36 0 0 1 40 12" fill="none" stroke="#fff" strokeOpacity="0.5" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  );
}

/**
 * The rank as a rosette on a hanging ribbon, made to hang from the top edge of a card: a band of the metal with a notched
 * end, a pleated rosette, and in it a struck medal with the stars, a laurel and the step. Drawn for about 60–100 px wide.
 */
export function RankRibbon({ rank, className, hang = false }: { rank: Pick<Rank, "tier" | "division" | "name">; className?: string; hang?: boolean }) {
  // `hang`: the band carries on far above the picture, so it can come down from the edge of whatever it hangs in (which clips it)
  const top = hang ? -800 : 0;
  const id = useId().replace(/:/g, "");
  const metal = metalOf(rank.tier);
  if (!metal) return null;
  const step = rank.division ?? null;
  const lit = step ? 4 - step : 3;
  const u = (name: string) => `url(#${id}${name})`;
  // the rosette sits low on the band, so only a short tail shows below it
  const cy = 80;
  const pleats = 22;

  return (
    <svg viewBox="0 0 100 146" overflow="visible" className={cn("overflow-visible drop-shadow-[0_6px_8px_rgba(20,6,2,0.45)]", className)} role="img" aria-label={rank.name}>
      <defs>
        <linearGradient id={`${id}band`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={metal.lo} />
          <stop offset="0.18" stopColor={metal.mid} />
          <stop offset="0.45" stopColor={metal.hi} />
          <stop offset="0.62" stopColor={metal.mid} />
          <stop offset="1" stopColor={metal.lo} />
        </linearGradient>
        <radialGradient id={`${id}pleat`} cx="0.5" cy="0.35" r="0.7">
          <stop offset="0" stopColor={metal.hi} />
          <stop offset="0.55" stopColor={metal.mid} />
          <stop offset="1" stopColor={metal.lo} />
        </radialGradient>
        <linearGradient id={`${id}rim`} x1="0.15" y1="0" x2="0.85" y2="1">
          <stop offset="0" stopColor={metal.hi} />
          <stop offset="0.45" stopColor={metal.mid} />
          <stop offset="1" stopColor={metal.lo} />
        </linearGradient>
        <radialGradient id={`${id}face`} cx="0.38" cy="0.3" r="0.85">
          <stop offset="0" stopColor={metal.hi} />
          <stop offset="0.45" stopColor={metal.face[0]} />
          <stop offset="1" stopColor={metal.face[1]} />
        </radialGradient>
        <filter id={`${id}raise`} x="-10%" y="-10%" width="120%" height="120%">
          <feOffset in="SourceAlpha" dx="-0.45" dy="-0.5" result="up" />
          <feFlood floodColor="#fff" floodOpacity="0.85" />
          <feComposite in2="up" operator="in" result="light" />
          <feOffset in="SourceAlpha" dx="0.6" dy="0.75" result="down" />
          <feFlood floodColor={metal.lo} floodOpacity="1" />
          <feComposite in2="down" operator="in" result="shade" />
          <feMerge>
            <feMergeNode in="shade" />
            <feMergeNode in="light" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* the band, coming down from the card's edge and ending in a notch */}
      <path d={`M27 ${top} H73 V144 L50 130 L27 144 Z`} fill={u("band")} />
      {!hang && <path d="M27 0 H73 V5 H27Z" fill="#000" opacity="0.28" />}
      <path d={`M31 ${top} V137 M69 ${top} V137`} stroke="#fff" strokeOpacity="0.25" strokeWidth="0.6" />

      {/* the pleated rosette */}
      {Array.from({ length: pleats }, (_, i) => {
        const p = at(37, (360 / pleats) * i);
        return <circle key={i} cx={p.x} cy={p.y - 50 + cy} r="8.6" fill={u("pleat")} stroke={metal.lo} strokeOpacity="0.55" strokeWidth="0.5" />;
      })}
      <circle cx="50" cy={cy} r="37" fill={u("pleat")} />
      {Array.from({ length: pleats }, (_, i) => {
        const a = at(39, (360 / pleats) * (i + 0.5));
        const b = at(28, (360 / pleats) * (i + 0.5));
        return <path key={i} d={`M${a.x} ${a.y - 50 + cy} L${b.x} ${b.y - 50 + cy}`} stroke={metal.lo} strokeOpacity="0.5" strokeWidth="0.7" />;
      })}

      {/* the medal */}
      <circle cx="50" cy={cy} r="30" fill={u("rim")} />
      <circle cx="50" cy={cy} r="26.6" fill={u("face")} />
      <circle cx="50" cy={cy} r="26.6" fill="none" stroke={metal.lo} strokeOpacity="0.5" strokeWidth="0.8" />
      <g transform={`translate(0 ${cy - 50})`} filter={u("raise")} fill={metal.mid} color={metal.mid}>
        <g transform="translate(50 50) scale(0.82) translate(-50 -50)">
          <Branch from={122} to={212} r={24} />
          <Branch from={58} to={-32} r={24} />
        </g>
        {[38, 44, 50, 56, 62].map((x, i) => {
          const y = 34.5 + Math.abs(i - 2) * 1.6;
          // five stars as in a struck medal; the middle ones show how far up the metal they are
          const on = i === 0 || i === 4 ? lit === 3 : i === 2 ? true : lit >= 2;
          return <polygon key={x} points={star(x, y, 2.3)} opacity={on ? 1 : 0.35} />;
        })}
      </g>
      {step ? (
        <text x="50" y={cy + 11} textAnchor="middle" fontFamily="Georgia, 'Times New Roman', serif" fontWeight="700" fontSize="30" fill={metal.ink} filter={u("raise")}>
          {step}
        </text>
      ) : (
        <Emblem kind={metal.emblem} fill={metal.ink} edge={metal.lo} filter={u("raise")} dy={cy - 50 + 4} scale={0.82} />
      )}
      <path d={`M27 ${cy - 10} A24 24 0 0 1 44 ${cy - 23}`} fill="none" stroke="#fff" strokeOpacity="0.55" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  );
}

/** "🏅 Gold" as a small pill in the rank's colour. */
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
