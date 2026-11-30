"use client";

import { useId } from "react";
import type { ListingTheme, Motif, Skyline } from "@/lib/listingThemes";

/** Each motif drawn with simple shapes in a box 100 wide, centred on 0,0. */
function Shape({ motif }: { motif: Motif }) {
  switch (motif) {
    case "note":
      return (
        <>
          <ellipse cx="-14" cy="26" rx="15" ry="11" transform="rotate(-20 -14 26)" />
          <path d="M-1 24 V-36 C 12 -24 34 -22 30 2 C 26 -12 12 -12 4 -18 V24 Z" />
        </>
      );
    case "drum":
      return (
        <g fill="none" stroke="currentColor" strokeWidth="4">
          <ellipse cx="0" cy="-22" rx="30" ry="12" />
          <ellipse cx="0" cy="-22" rx="12" ry="5" fill="currentColor" />
          <path d="M-30 -22 C -38 6 -26 34 -18 36 H18 C 26 34 38 6 30 -22 M-30 -16 L-12 32 L0 -10 L12 32 L30 -16" />
        </g>
      );
    case "feather":
      return (
        <>
          <path d="M0 48 C -2 20 -2 0 0 -14" fill="none" stroke="currentColor" strokeWidth="3" />
          <path d="M0 -48 C 34 -34 34 12 0 30 C -34 12 -34 -34 0 -48 Z" fillOpacity="0.35" />
          <ellipse cx="0" cy="-14" rx="17" ry="22" fillOpacity="0.6" />
          <ellipse cx="0" cy="-10" rx="8" ry="11" />
        </>
      );
    case "ghungroo":
      return (
        <g>
          <circle cx="0" cy="8" r="26" />
          <circle cx="0" cy="-24" r="9" fill="none" stroke="currentColor" strokeWidth="5" />
          <path d="M-20 14 Q 0 24 20 14" fill="none" stroke="#000" strokeOpacity="0.35" strokeWidth="5" strokeLinecap="round" />
        </g>
      );
    case "lotus":
      return (
        <>
          {[-70, -35, 0, 35, 70].map((a) => (
            <path key={a} d="M0 28 C -20 6 -16 -22 0 -40 C 16 -22 20 6 0 28 Z" transform={`rotate(${a} 0 28)`} fillOpacity={a === 0 ? 1 : 0.6} />
          ))}
          <path d="M-38 34 Q 0 52 38 34 Q 0 40 -38 34 Z" />
        </>
      );
    case "diya":
      return (
        <>
          <path d="M0 -44 C 16 -24 16 -6 0 2 C -16 -6 -16 -24 0 -44 Z" />
          <path d="M-42 10 H 42 C 36 34 18 42 0 42 C -18 42 -36 34 -42 10 Z" />
        </>
      );
    case "arrows":
      return (
        <g>
          {[-24, 0, 24].map((a) => (
            <g key={a} transform={`rotate(${a} 0 44)`}>
              <path d="M-1.8 40 V-30 H1.8 V40 Z M0 -48 L9 -28 H-9 Z" />
              <path d="M0 30 L9 44 L0 39 L-9 44 Z" />
            </g>
          ))}
        </g>
      );
    case "trident":
      return (
        <g fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round">
          <path d="M0 46 V-42 M-24 -34 C -30 -8 -14 4 0 4 C 14 4 30 -8 24 -34 M-14 24 H14" />
          <path d="M0 -46 L-5 -34 M0 -46 L5 -34" />
        </g>
      );
    case "flag":
      return (
        <>
          <rect x="-30" y="-46" width="5" height="94" rx="2" />
          <path d="M-25 -42 L40 -22 L-25 -2 Z" />
        </>
      );
    case "bell":
      return (
        <>
          <circle cx="0" cy="-40" r="7" fill="none" stroke="currentColor" strokeWidth="4" />
          <path d="M-8 -32 C -28 -22 -24 8 -36 24 H36 C 24 8 28 -22 8 -32 Z" />
          <circle cx="0" cy="36" r="8" />
        </>
      );
    case "arch":
      return <path d="M-32 46 V-6 C -32 -22 -20 -22 -18 -32 C -10 -30 -4 -36 0 -48 C 4 -36 10 -30 18 -32 C 20 -22 32 -22 32 -6 V46 H22 V-4 C 22 -18 8 -18 0 -30 C -8 -18 -22 -18 -22 -4 V46 Z" />;
  }
}

/** The shapes along the foot of the picture, across a width of 1200 with the ground at 500. */
function Foot({ kind, color }: { kind: Skyline; color: string }) {
  if (kind === "temple") {
    const spire = (x: number, w: number, h: number) =>
      `M${x - w} 500 V${500 - h * 0.42} C ${x - w} ${500 - h * 0.8} ${x - w * 0.35} ${500 - h * 0.78} ${x} ${500 - h} C ${x + w * 0.35} ${500 - h * 0.78} ${x + w} ${500 - h * 0.8} ${x + w} ${500 - h * 0.42} V500 Z`;
    const spires: [number, number, number][] = [[80, 46, 110], [190, 62, 170], [330, 40, 96], [860, 44, 104], [1000, 78, 230], [1130, 50, 134]];
    return (
      <g fill={color}>
        {spires.map(([x, w, h]) => (
          <g key={x}>
            <path d={spire(x, w, h)} />
            <path d={`M${x - 1.5} ${500 - h} V${500 - h - 30} H${x + 1.5} V${500 - h} Z M${x + 1.5} ${500 - h - 30} L${x + 30} ${500 - h - 22} L${x + 1.5} ${500 - h - 14} Z`} />
          </g>
        ))}
        <rect y="470" width="1200" height="30" />
      </g>
    );
  }
  if (kind === "arches") {
    return (
      <path
        fill={color}
        d={`M0 500 V390 H1200 V500 H1160 ${Array.from({ length: 10 }, (_, i) => {
          const x = 1160 - i * 120;
          return `V450 C ${x} 425 ${x - 25} 428 ${x - 28} 412 C ${x - 36} 416 ${x - 40} 410 ${x - 40} 404 C ${x - 40} 410 ${x - 44} 416 ${x - 52} 412 C ${x - 55} 428 ${x - 80} 425 ${x - 80} 450 V500 H${x - 120}`;
        }).join(" ")} Z`}
      />
    );
  }
  if (kind === "waves") {
    return (
      <g fill="none" stroke={color} strokeWidth="3">
        {[0, 1, 2, 3, 4].map((i) => (
          <path key={i} d={`M0 ${420 + i * 18} C 200 ${340 + i * 22} 400 ${520 + i * 4} 620 ${430 + i * 14} S 1000 ${350 + i * 24} 1200 ${420 + i * 16}`} />
        ))}
      </g>
    );
  }
  if (kind === "circles") {
    return (
      <g fill="none" stroke={color} strokeWidth="3">
        {[60, 110, 160, 210, 260].map((r) => (
          <circle key={r} cx="1040" cy="500" r={r} strokeDasharray={r % 100 === 10 ? "2 12" : undefined} strokeLinecap="round" />
        ))}
      </g>
    );
  }
  return (
    <g>
      <path d="M0 380 Q 300 450 600 390 T 1200 390" fill="none" stroke={color} strokeWidth="3" />
      {Array.from({ length: 22 }, (_, i) => {
        const x = 25 + i * 55;
        const t = (x % 600) / 600;
        const y = x < 600 ? 380 + 70 * 2 * t * (1 - t) + 10 * t * t : 390 - 60 * 2 * t * (1 - t);
        return <path key={i} d={`M${x - 16} ${y} L${x + 16} ${y + 2} L${x} ${y + 40} Z`} fill={color} />;
      })}
    </g>
  );
}

/** A repeatable stream of numbers between 0 and 1 from a seed. */
function numbers(seed: number) {
  let a = seed || 1;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * The artwork behind a profile: its theme's colours, a soft glow, a great turning rosette, its subject's motif scattered about
 * and a silhouette along the foot. Drawn entirely in SVG and arranged from the profile's own seed. `veil` leaves out the
 * background colour, for laying the artwork over a photograph.
 */
export default function ListingArt({ theme, seed, veil = false, className = "" }: { theme: ListingTheme; seed: number; veil?: boolean; className?: string }) {
  const id = useId().replace(/:/g, "");
  const next = numbers(seed);
  const rosette = { x: next() > 0.5 ? 180 + next() * 160 : 860 + next() * 180, y: 120 + next() * 140, r: 190 + next() * 90, petals: 12 + Math.floor(next() * 5) * 2 };
  // Spread across the width in turn, so they never bunch together.
  const scattered = Array.from({ length: 9 }, (_, i) => ({
    x: 60 + i * 135 + (next() - 0.5) * 90,
    y: 50 + next() * 260,
    size: 0.28 + next() * 0.5,
    turn: (next() - 0.5) * 44,
    opacity: 0.1 + next() * 0.2,
  }));
  const dots = Array.from({ length: 34 }, () => ({ x: next() * 1200, y: next() * 420, r: 0.8 + next() * 2.4, o: 0.2 + next() * 0.5 }));

  return (
    <svg viewBox="0 0 1200 500" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden>
      <defs>
        <linearGradient id={`${id}-bg`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={theme.main} />
          <stop offset="1" stopColor={theme.deep} />
        </linearGradient>
        <radialGradient id={`${id}-glow`}>
          <stop offset="0" stopColor={theme.glow} stopOpacity="0.65" />
          <stop offset="1" stopColor={theme.glow} stopOpacity="0" />
        </radialGradient>
      </defs>
      {!veil && <rect width="1200" height="500" fill={`url(#${id}-bg)`} />}
      <circle cx={rosette.x} cy={rosette.y} r={rosette.r * 1.5} fill={`url(#${id}-glow)`} opacity={veil ? 0.5 : 1} />
      <g transform={`translate(${rosette.x} ${rosette.y})`} fill="none" stroke={theme.gold} strokeWidth="1.2" opacity="0.32">
        {Array.from({ length: rosette.petals }, (_, i) => (
          <path key={i} d={`M0 ${-rosette.r * 0.34} C ${rosette.r * 0.22} ${-rosette.r * 0.55} ${rosette.r * 0.22} ${-rosette.r * 0.8} 0 ${-rosette.r} C ${-rosette.r * 0.22} ${-rosette.r * 0.8} ${-rosette.r * 0.22} ${-rosette.r * 0.55} 0 ${-rosette.r * 0.34} Z`} transform={`rotate(${(i * 360) / rosette.petals})`} />
        ))}
        <circle r={rosette.r * 0.33} />
        <circle r={rosette.r * 0.26} />
        <circle r={rosette.r * 1.08} strokeDasharray="3 9" />
      </g>
      <g fill={theme.gold} color={theme.gold}>
        {dots.map((d, i) => (
          <circle key={i} cx={d.x} cy={d.y} r={d.r} opacity={d.o} />
        ))}
        {scattered.map((s, i) => (
          <g key={i} transform={`translate(${s.x} ${s.y}) rotate(${s.turn}) scale(${s.size})`} opacity={s.opacity}>
            <Shape motif={theme.motif} />
          </g>
        ))}
      </g>
      <g opacity={veil ? 0.35 : 0.3}>
        <Foot kind={theme.skyline} color={veil ? theme.gold : theme.glow} />
      </g>
    </svg>
  );
}

/** A single motif as an icon, for headings on a profile. */
export function MotifIcon({ motif, className = "" }: { motif: Motif; className?: string }) {
  return (
    <svg viewBox="-52 -52 104 104" className={className} fill="currentColor" aria-hidden>
      <Shape motif={motif} />
    </svg>
  );
}
