"use client";

import { useEffect, useRef, useState } from "react";
import { RotateCw } from "lucide-react";
import { CARD_H, CARD_W, CardBack, CardFront, useQr } from "@/components/card/MemberCard";
import type { MemberCardData } from "@/lib/api";
import { asWritten, useCopy } from "@/lib/hindi";

const EN = { toFront: "Show the front of the card", toBack: "Show the back of the card", sides: "Which side of the card", front: "Front", code: "Back", tap: "Tap the card to turn it over" };
const HI: typeof EN = { toFront: "कार्ड का आगे का भाग देखें", toBack: "कार्ड का पीछे का भाग देखें", sides: "कार्ड का कौन सा भाग", front: "आगे", code: "पीछे", tap: "पलटने के लिए कार्ड पर दबाएँ" };

/** The words printed along the lanyard. */
const STRAP = { en: "SHYAM JAGAT FOUNDATION", hi: "श्याम जगत फाउंडेशन" };

/** Where the parts of the lanyard sit, from the rail down; the card hangs just under the tab, so nothing covers its words. */
const L = { ribbonTop: 14, ribbon: 112, crimp: 11, height: 182 };

/**
 * The lanyard a card hangs by, like a printed ID-card strap: a brass ring on the rail, a maroon ribbon with the foundation's
 * name printed along it, a brass crimp, a ring, a swivel and a clasp, and a clear tab that the clasp holds. The tab sits above the
 * card's top edge, so the strap never covers the card's title. It is drawn as a picture, so it stays sharp at any size.
 */
function Lanyard({ hindi }: { hindi: boolean }) {
  const bottom = L.ribbonTop + L.ribbon;
  const mid = L.ribbonTop + L.ribbon / 2;
  const ring = bottom + L.crimp;
  return (
    <svg width="48" height={L.height} viewBox={`0 0 48 ${L.height}`} className="relative z-10 block overflow-visible" aria-hidden>
      <defs>
        <linearGradient id="strap-brass" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f6dc8c" />
          <stop offset="0.55" stopColor="#c9962a" />
          <stop offset="1" stopColor="#8a5a12" />
        </linearGradient>
        <linearGradient id="strap-ribbon" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#6e1010" />
          <stop offset="0.5" stopColor="#9b1d1d" />
          <stop offset="1" stopColor="#6e1010" />
        </linearGradient>
      </defs>
      {/* the ring on the rail */}
      <circle cx="24" cy="9" r="7" fill="none" stroke="url(#strap-brass)" strokeWidth="3.2" />
      {/* the ribbon, folded over the ring, with gold stitching down both edges */}
      <path d={`M14 ${L.ribbonTop} Q24 6 34 ${L.ribbonTop}`} fill="#7d1515" />
      <rect x="14" y={L.ribbonTop} width="20" height={L.ribbon} rx="1.5" fill="url(#strap-ribbon)" />
      <line x1="15.6" y1={L.ribbonTop + 2} x2="15.6" y2={bottom - 2} stroke="#f6c453" strokeWidth="0.6" strokeDasharray="2 1.6" opacity="0.8" />
      <line x1="32.4" y1={L.ribbonTop + 2} x2="32.4" y2={bottom - 2} stroke="#f6c453" strokeWidth="0.6" strokeDasharray="2 1.6" opacity="0.8" />
      {/* the foundation's name, printed along the ribbon */}
      <text
        x="24"
        y={mid}
        transform={`rotate(90 24 ${mid})`}
        textAnchor="middle"
        dominantBaseline="central"
        fill="#ffe7a3"
        fontSize={hindi ? 9.5 : 7.2}
        fontWeight={700}
        letterSpacing={hindi ? 0.4 : 1}
        textLength={L.ribbon - 14}
        lengthAdjust="spacing"
      >
        {hindi ? STRAP.hi : STRAP.en}
      </text>
      {/* the brass crimp that closes the ribbon's end */}
      <rect x="13" y={bottom - 1} width="22" height={L.crimp} rx="2" fill="url(#strap-brass)" stroke="#7a4d06" strokeWidth="0.8" />
      <line x1="19" y1={bottom + 1} x2="19" y2={ring - 2} stroke="#7a4d06" strokeWidth="0.8" opacity="0.7" />
      <line x1="24" y1={bottom + 1} x2="24" y2={ring - 2} stroke="#7a4d06" strokeWidth="0.8" opacity="0.7" />
      <line x1="29" y1={bottom + 1} x2="29" y2={ring - 2} stroke="#7a4d06" strokeWidth="0.8" opacity="0.7" />
      {/* the ring, the swivel and the clasp */}
      <path d={`M17 ${ring} Q17 ${ring + 11} 24 ${ring + 11} Q31 ${ring + 11} 31 ${ring}`} fill="none" stroke="url(#strap-brass)" strokeWidth="2.6" />
      <rect x="21.5" y={ring + 10} width="5" height="7" rx="1.5" fill="url(#strap-brass)" stroke="#7a4d06" strokeWidth="0.6" />
      <path d={`M24 ${ring + 17} C14 ${ring + 19} 14 ${ring + 33} 22 ${ring + 34} M24 ${ring + 17} C32 ${ring + 19} 31 ${ring + 30} 26 ${ring + 33}`} fill="none" stroke="url(#strap-brass)" strokeWidth="2.8" strokeLinecap="round" />
      {/* the clear tab the clasp holds, resting on the card's top edge */}
      <rect x="9" y={L.height - 16} width="30" height="16" rx="4" fill="rgba(255,255,255,0.78)" stroke="#c9962a" strokeWidth="1" />
      <rect x="17" y={L.height - 12} width="14" height="4" rx="2" fill="#8a5a12" opacity="0.75" />
    </svg>
  );
}

/** One card on its lanyard: the lanyard drops in with a little bounce, then the card sways gently, like a thing hanging on a thread. */
function Hung({ children, width, height, hindi, delay = 0 }: { children: React.ReactNode; width: number; height: number; hindi: boolean; delay?: number }) {
  return (
    <div className="hung flex flex-col items-center" style={{ ["--hd" as string]: `${delay}s` }}>
      <Lanyard hindi={hindi} />
      <div style={{ width, height }} className="relative">
        {children}
      </div>
    </div>
  );
}

/** The largest the card is shown, as a share of its drawn size, and the smallest two of them may be side by side. */
const MAX_SCALE = 1;
const PAIR_SCALE = 0.68;
const PAIR_GAP = 36;

/** A card drawn at its natural size and shrunk to fit. */
function Scaled({ scale, children }: { scale: number; children: React.ReactNode }) {
  return (
    <div style={{ width: CARD_W * scale, height: CARD_H * scale }}>
      <div style={{ width: CARD_W, height: CARD_H, transform: `scale(${scale})`, transformOrigin: "top left" }}>{children}</div>
    </div>
  );
}

/**
 * The person's card, hung from a rail by its cords. On a wide screen the front and the back hang side by side. On a phone there is
 * room for one, so the card flips: tap it, or use the two buttons under it, to turn between the front and the back.
 * `locked` fades the QR while the owner's sharing is off, since the link would open nothing yet.
 */
export default function HangingCards({ card, url, locked = false }: { card: MemberCardData; url: string; locked?: boolean }) {
  const qr = useQr(url);
  const { t, hindi } = useCopy(EN, HI);
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [back, setBack] = useState(false);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const measure = () => setWidth(el.clientWidth);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // As large as the screen has room for: both sides together where they stay easy to read, otherwise one.
  const paired = (width - PAIR_GAP - 24) / 2 / CARD_W;
  const wide = paired >= PAIR_SCALE;
  const scale = Math.min(MAX_SCALE, wide ? paired : Math.max(0.5, (width - 8) / CARD_W));
  const w = CARD_W * scale;
  const h = CARD_H * scale;

  return (
    <div ref={box} className="relative w-full">
      {/* the rail */}
      <div aria-hidden className="absolute left-2 right-2 top-[5px] z-0 h-[11px] rounded-full bg-gradient-to-b from-[#f6dc8c] via-[#c9962a] to-[#8a5a12] shadow-[0_6px_14px_rgba(80,40,0,0.35)]" />
      <span aria-hidden className="absolute left-0 top-[1px] z-0 h-[19px] w-[19px] rounded-full bg-gradient-to-br from-[#f6dc8c] to-[#8a5a12] shadow" />
      <span aria-hidden className="absolute right-0 top-[1px] z-0 h-[19px] w-[19px] rounded-full bg-gradient-to-br from-[#f6dc8c] to-[#8a5a12] shadow" />

      {width > 0 && wide && (
        <div className="relative flex justify-center pt-1" style={{ gap: PAIR_GAP }}>
          <Hung width={w} height={h} hindi={hindi}>
            <Scaled scale={scale}>
              <CardFront card={card} qr={qr} locked={locked} />
            </Scaled>
          </Hung>
          <Hung width={w} height={h} hindi={hindi} delay={0.18}>
            <Scaled scale={scale}>
              <CardBack card={card} url={url} qr={qr} locked={locked} />
            </Scaled>
          </Hung>
        </div>
      )}

      {width > 0 && !wide && (
        <div className="relative flex flex-col items-center gap-5 pt-1">
          <Hung width={w} height={h} hindi={hindi}>
            <button type="button" onClick={() => setBack((b) => !b)} aria-label={back ? t.toFront : t.toBack} className="block cursor-pointer text-left" style={{ width: w, height: h }}>
              <div style={{ width: CARD_W, height: CARD_H, transform: `scale(${scale})`, transformOrigin: "top left", perspective: 1600 }}>
                <div style={{ position: "relative", width: CARD_W, height: CARD_H, transformStyle: "preserve-3d", transition: "transform 0.9s cubic-bezier(0.4, 0.2, 0.2, 1)", transform: back ? "rotateY(180deg)" : "rotateY(0deg)" }}>
                  <div style={{ position: "absolute", inset: 0, backfaceVisibility: "hidden", WebkitBackfaceVisibility: "hidden" }}>
                    <CardFront card={card} qr={qr} locked={locked} />
                  </div>
                  <div style={{ position: "absolute", inset: 0, backfaceVisibility: "hidden", WebkitBackfaceVisibility: "hidden", transform: "rotateY(180deg)" }}>
                    <CardBack card={card} url={url} qr={qr} locked={locked} />
                  </div>
                </div>
              </div>
            </button>
          </Hung>
          <div key={`sides-${hindi}`} role="group" aria-label={t.sides} {...asWritten(hindi, "inline-flex items-center rounded-full bg-white p-1 shadow-md")}>
            {[
              { label: t.front, toBack: false },
              { label: t.code, toBack: true },
            ].map((side) => (
              <button key={side.label} type="button" onClick={() => setBack(side.toBack)} aria-pressed={back === side.toBack} className={`rounded-full px-5 py-2 text-sm font-bold transition-all duration-300 ${back === side.toBack ? "bg-[#e47105] text-white shadow" : "text-[#6b1f1f]"}`}>
                {side.label}
              </button>
            ))}
          </div>
          <p key={`tap-${hindi}`} {...asWritten(hindi, "flex items-center gap-1.5 text-xs text-[#8a6a4a]")}>
            <RotateCw className="h-3.5 w-3.5" aria-hidden />
            {t.tap}
          </p>
        </div>
      )}
    </div>
  );
}
