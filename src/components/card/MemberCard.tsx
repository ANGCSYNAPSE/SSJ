"use client";

import { useEffect, useState } from "react";
import { toCanvas, toPng } from "html-to-image";
import QRCode from "qrcode";
import { BadgeCheck } from "lucide-react";
import type { MemberCardData } from "@/lib/api";
import { hindiNumber } from "@/lib/certificate";
import { CONTACT } from "@/lib/constants";
import { useContact } from "@/lib/useContact";
import { displayPersonName, kindName, shortDate, useHindi, useHindiWords } from "@/lib/hindi";
import { canvasToJpeg, fileSlug, makePdf, saveFile, type PdfPicture } from "@/lib/pdf";

/**
 * The card is drawn at this size, the shape of a standard identity card lying on its side (85.6 × 54 mm, like a bank card), and
 * scaled by the page. Saved at three times this size it is sharp enough to print.
 */
export const CARD_W = 560;
export const CARD_H = 353;

const GOLD = "#e8c46a";

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");

const LOGO_SRC = "/images/brand/logo.svg";

const loadImage = (src: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });

/**
 * The card's QR code as a picture, with the Shyam Jagat Foundation logo set in its centre, so it is recognisably ours. The code is made
 * with the highest error correction (a quarter of it can be covered and it still scans), and the logo covers far less than that.
 * If the logo cannot be loaded, the plain code is used.
 */
export function useQr(url: string | null) {
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => {
    if (!url) return;
    let cancelled = false;
    (async () => {
      try {
        const canvas = document.createElement("canvas");
        await QRCode.toCanvas(canvas, url, { margin: 1, width: 560, errorCorrectionLevel: "H", color: { dark: "#4a0e0e", light: "#ffffff" } });
        const ctx = canvas.getContext("2d");
        if (ctx) {
          try {
            const logo = await loadImage(LOGO_SRC);
            const size = canvas.width;
            const badge = size * 0.25; // the logo's width
            const mid = size / 2;
            // a white disc with a gold ring, so the logo sits cleanly on the pattern
            ctx.beginPath();
            ctx.arc(mid, mid, badge / 2 + size * 0.028, 0, Math.PI * 2);
            ctx.fillStyle = "#ffffff";
            ctx.fill();
            ctx.lineWidth = size * 0.01;
            ctx.strokeStyle = GOLD;
            ctx.stroke();
            ctx.save();
            ctx.beginPath();
            ctx.arc(mid, mid, badge / 2, 0, Math.PI * 2);
            ctx.clip();
            const h = badge * (logo.naturalHeight && logo.naturalWidth ? logo.naturalHeight / logo.naturalWidth : 1);
            ctx.drawImage(logo, mid - badge / 2, mid - h / 2, badge, h);
            ctx.restore();
          } catch {
            /* the plain code is still a good code */
          }
        }
        if (!cancelled) setSrc(canvas.toDataURL("image/png"));
      } catch {
        if (!cancelled) setSrc(null);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [url]);
  return src;
}

/** The card's colours: a sunrise behind the temple, in the foundation's saffron and maroon. Every member's card has them. */
const MAROON = "#7a1414";
const LABEL = "#b04a08";
const CREAM = "#fff3cf";
const IVORY = "#fffdf8";
const INK = "#2f1510";
const SERIF = '"Noto Serif Devanagari", Georgia, "Times New Roman", serif';

/** Every fixed word on the card, in both languages. A Hindi card carries no English. */
const WORDS = {
  en: {
    title: "",
    org: ["SHYAM JAGAT", "FOUNDATION"],
    memberId: "Devotee ID",
    city: "City",
    state: "State",
    since: "Devotee since",
    mobile: "Mobile",
    paid: "Paid devotee",
    active: "Active devotee",
    validUpto: "Valid up to",
    ended: "Membership ended",
    verify: "Scan to verify this card",
    off: ["Sharing", "is off"],
    qrAlt: (name: string) => `QR code for ${name}'s card`,
    referral: "Referral code",
    address: "Address",
    contact: "Contact",
    found: "If found, please return to",
    verified: "Verified",
    tagline: "Sahyog, Seva and Samarpan",
  },
  hi: {
    title: "भक्त पहचान पत्र",
    org: ["श्याम जगत", "फाउंडेशन"],
    memberId: "भक्त क्रमांक",
    city: "शहर",
    state: "राज्य",
    since: "भक्त कब से",
    mobile: "मोबाइल",
    paid: "सशुल्क भक्त",
    active: "सक्रिय भक्त",
    validUpto: "वैधता",
    ended: "सदस्यता समाप्त",
    verify: "सत्यापन के लिए स्कैन करें",
    off: ["साझा करना", "बंद है"],
    qrAlt: (name: string) => `${name} के कार्ड का क्यूआर कोड`,
    referral: "रेफ़रल कोड",
    address: "पता",
    contact: "संपर्क",
    found: "मिलने पर कृपया यहाँ लौटाएँ",
    verified: "सत्यापित",
    tagline: "सहयोग, सेवा और समर्पण",
  },
};

const frame: React.CSSProperties = {
  width: CARD_W,
  height: CARD_H,
  borderRadius: 24,
  overflow: "hidden",
  position: "relative",
  boxShadow: "0 16px 34px rgba(60,10,10,.28)",
  background: IVORY,
  color: INK,
  fontFamily: "inherit",
  boxSizing: "border-box",
  // the same on a page that centres its words (the shared card's page) as on the profile
  textAlign: "left",
};

/** A rosette of petals, drawn with lines, centred on (x, y). */
function Rosette({ x, y, radius, color, opacity }: { x: number; y: number; radius: number; color: string; opacity: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${radius / 120})`} fill="none" stroke={color} strokeWidth="1" opacity={opacity}>
      {Array.from({ length: 16 }, (_, i) => (
        <path key={i} d="M0 -42 C 24 -66, 24 -96, 0 -120 C -24 -96, -24 -66, 0 -42 Z" transform={`rotate(${i * 22.5})`} />
      ))}
      <circle r="41" />
      <circle r="30" />
    </g>
  );
}

/** The foundation's tagline, the same everywhere (see the home page). */
const TAGLINE = "सहयोग, सेवा और समर्पण";
/** The foundation's name on one line ("श्याम जगत फाउंडेशन" / "SHYAM JAGAT FOUNDATION"): as large as fits beside the logo. */
const HINDI_ORG_SIZE = 48;
const ENGLISH_ORG_SIZE = 28;

/** How tall the sunrise half of the front is. */
const SKY = 172;

/** One temple spire (shikhara) with its smaller ones, pot and flag; its base is centred on (x, y). */
function Spire({ x, y, w, h }: { x: number; y: number; w: number; h: number }) {
  const top = y - h;
  const body = (cx: number, bw: number, bh: number) =>
    `M${cx - bw / 2} ${y}C${cx - bw * 0.5} ${y - bh * 0.45} ${cx - bw * 0.3} ${y - bh * 0.82} ${cx - bw * 0.13} ${y - bh}H${cx + bw * 0.13}C${cx + bw * 0.3} ${y - bh * 0.82} ${cx + bw * 0.5} ${y - bh * 0.45} ${cx + bw / 2} ${y}Z`;
  return (
    <g fill={MAROON}>
      <path d={body(x, w, h)} />
      <path d={body(x - w * 0.42, w * 0.5, h * 0.56)} />
      <path d={body(x + w * 0.42, w * 0.5, h * 0.56)} />
      <ellipse cx={x} cy={top - 1} rx={w * 0.22} ry="2.2" />
      <circle cx={x} cy={top - 4.4} r="2" />
      <rect x={x - 0.6} y={top - 17} width="1.2" height="13" />
      <path d={`M${x} ${top - 17}l9 3.3l-9 3.3Z`} />
      <g stroke="#ffd98a" strokeWidth="0.7" opacity="0.45">
        {[0.2, 0.36, 0.52, 0.68, 0.84].map((k) => {
          const half = w * 0.43 * Math.pow(1 - k, 0.62);
          return <path key={k} d={`M${x - half} ${y - h * k}H${x + half}`} />;
        })}
      </g>
    </g>
  );
}

/** A row of temples along the line y, each [where, how wide, how tall]. */
function Skyline({ y, spires }: { y: number; spires: [number, number, number][] }) {
  return (
    <>
      {spires.map(([x, w, h]) => (
        <Spire key={x} x={x} y={y - 6} w={w} h={h} />
      ))}
      <rect x="0" y={y - 8} width={CARD_W} height="10" fill={MAROON} />
    </>
  );
}

const FRONT_SPIRES: [number, number, number][] = [[34, 24, 26], [78, 32, 37], [122, 24, 26], [196, 22, 22], [236, 28, 29], [276, 22, 22], [350, 40, 58], [522, 28, 44]];
const BACK_SPIRES: [number, number, number][] = [[34, 24, 26], [78, 34, 42], [124, 24, 26], [178, 28, 32]];

/** The logo, straight on the coloured part (its light version, made for dark backgrounds). `size` is the whole square. */
function Logo({ size, style }: { size: number; style?: React.CSSProperties }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src="/images/brand/logo-footer.svg" alt="" style={{ width: size, height: size, maxWidth: "none", display: "block", filter: "drop-shadow(0 2px 5px rgba(0,0,0,.35))", ...style }} />
  );
}

/** The card's QR code in its white box; faded under a lock while the owner's sharing is off. */
function QrBox({ qr, size, words, name, locked }: { qr: string | null; size: number; words: (typeof WORDS)["en"]; name: string; locked: boolean }) {
  return (
    <div style={{ position: "relative", flexShrink: 0, width: size, height: size, background: "#fff", borderRadius: 10, padding: 3, boxSizing: "border-box", border: `2px solid ${GOLD}`, overflow: "hidden" }}>
      {qr ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={qr} alt={words.qrAlt(name)} style={{ width: "100%", height: "100%", display: "block", filter: locked ? "blur(4px) grayscale(.7) opacity(.5)" : undefined }} />
      ) : (
        <div style={{ width: "100%", height: "100%", background: "#f3f3f3", borderRadius: 6 }} />
      )}
      {locked && (
        <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", textAlign: "center", color: "#4a0e0e", fontSize: 11, fontWeight: 800, lineHeight: 1.4 }}>
          {words.off[0]}
          <br />
          {words.off[1]}
        </div>
      )}
    </div>
  );
}

const oneLine: React.CSSProperties = { overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" };

/** One detail on one line, as on an identity card: "Member ID : SJ-0042". */
function Detail({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div style={{ display: "flex", alignItems: "baseline", minWidth: 0, lineHeight: "22px" }}>
      <span style={{ flexShrink: 0, width: 80, fontSize: 10.5, fontWeight: 700, color, ...oneLine }}>{label}</span>
      <span style={{ flexShrink: 0, width: 8, fontSize: 12, fontWeight: 700, color }}>:</span>
      <span style={{ minWidth: 0, fontSize: value.length > 13 ? 12 : 13, fontWeight: 700, color: INK, ...oneLine }}>{value}</span>
    </div>
  );
}

/** The membership number, from the server, or the card's own code on an older server. */
export const memberIdOf = (card: MemberCardData) => card.devoteeId ?? `SJ-${card.code}`;

/** City and state, from the server's own fields or from the one-line location of an older server. */
function placeOf(card: MemberCardData) {
  if (card.city || card.state) return { city: card.city ?? null, state: card.state ?? null };
  const parts = (card.location ?? "").split(",").map((p) => p.trim()).filter(Boolean);
  return { city: parts.length > 1 ? parts.slice(0, -1).join(", ") : (parts[0] ?? null), state: parts.length > 1 ? parts[parts.length - 1] : null };
}

/** What the card needs to write itself in the reader's language. */
function useCardWords(card: MemberCardData) {
  const { name: org, office, phone } = useContact();
  const hindi = useHindi();
  const listing = card.listings?.[0];
  const { city, state } = placeOf(card);
  const say = useHindiWords([city, state, card.address, listing?.name, listing?.detail, org, office], hindi);
  return { hindi, say, words: hindi ? WORDS.hi : WORDS.en, city, state, listing, org, office, phone };
}

/**
 * The front of the identity card: a sunrise over temples with the logo and the foundation's name large across it, the member's
 * round photo over its edge, and below it their name and details (the QR code is on the back), with how long a paid membership is valid along the
 * foot.
 */
// The QR code is on the back only; `qr` and `locked` are still taken so the two sides are called alike.
export function CardFront({ card }: { card: MemberCardData; qr?: string | null; locked?: boolean }) {
  const { hindi, say, words, city, state, listing } = useCardWords(card);
  const role = card.kinds.slice(0, 3).map((k) => kindName(k, hindi)).join("  •  ");
  const name = displayPersonName(card.name, hindi);
  const specialty = listing ? (listing.name ?? listing.detail) : null;
  const month = new Date(card.devoteeSince).toLocaleDateString(hindi ? "hi-IN" : "en-IN", { month: "long", year: "numeric" });
  const details: [string, string | null | undefined][] = [
    [words.memberId, hindi ? hindiNumber(memberIdOf(card)) : memberIdOf(card)],
    [words.since, month],
    [words.city, city && say(city)],
    [words.state, state && say(state)],
    [words.mobile, card.contact?.phone ? `+91 ${card.contact.phone}` : null],
    [listing ? kindName(listing.label, hindi) : "", specialty && say(specialty)],
  ];
  // the paid year or the term of their post, whichever runs longer; with neither on record, a devotee's year from the day they
  // joined (a volunteer-only account, free and without a referral code, has no year to show)
  const joinedYear = card.referralCode && card.devoteeSince ? new Date(new Date(card.devoteeSince).setFullYear(new Date(card.devoteeSince).getFullYear() + 1)).toISOString() : null;
  const until = [card.membership?.validUntil, card.postUntil].filter((d): d is string => Boolean(d)).sort((a, b) => new Date(b).getTime() - new Date(a).getTime())[0] ?? joinedYear ?? undefined;
  const ended = Boolean(until && new Date(until).getTime() < Date.now());
  // An identity card is printed and shown as it is, so it is kept out of the automatic translation. It is made afresh when
  // its words change, so an older word never stays on it.
  return (
    <div key={`${hindi}-${name}`} style={frame} className="notranslate" translate="no">
      <svg width={CARD_W} height={CARD_H} viewBox={`0 0 ${CARD_W} ${CARD_H}`} style={{ position: "absolute", left: 0, top: 0 }} aria-hidden>
        <Rosette x={230} y={280} radius={92} color={LABEL} opacity={0.12} />
      </svg>

      <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: SKY + 4, background: "linear-gradient(180deg,#b5300c 0%,#ee7a14 55%,#ffc65c 98%)", borderBottom: `4px solid ${GOLD}`, boxSizing: "border-box", overflow: "hidden" }}>
        <svg width={CARD_W} height={SKY} viewBox={`0 0 ${CARD_W} ${SKY}`} style={{ position: "absolute", left: 0, top: 0 }} aria-hidden>
          {Array.from({ length: 24 }, (_, i) => (
            <path key={i} transform={`rotate(${i * 15} 459 155)`} d="M459 155 L442 -260 H476Z" fill="#fff2c4" opacity="0.2" />
          ))}
          <Skyline y={SKY} spires={FRONT_SPIRES} />
        </svg>
        <Logo size={108} style={{ position: "absolute", left: 14, top: 2 }} />
      </div>

      {/* The foundation's whole name on one line, as large as fits beside the logo, centred in the space beside it, with the
          tagline under it starting where the name starts. */}
      <div style={{ position: "absolute", left: 126, right: 24, top: 28, display: "flex", justifyContent: "center", color: "#fff", whiteSpace: "nowrap", textShadow: "0 2px 5px rgba(90,20,0,.35)" }}>
        <div style={{ textAlign: "left" }}>
          <p style={{ margin: 0, fontFamily: hindi ? SERIF : undefined, fontSize: hindi ? HINDI_ORG_SIZE : ENGLISH_ORG_SIZE, fontWeight: 800, lineHeight: "52px", letterSpacing: hindi ? 0 : 0.3 }}>
            {words.org[0]} {words.org[1]}
          </p>
          {/* the foundation's tagline, as on the home page */}
          <p style={{ margin: "2px 0 0", fontSize: 18, fontWeight: 700, lineHeight: "24px", color: CREAM }}>{TAGLINE}</p>
        </div>
      </div>

      <div style={{ position: "absolute", top: 80, right: 26, width: 150, height: 150, borderRadius: "50%", padding: 5, boxSizing: "border-box", background: `linear-gradient(135deg,#f9e29c,${GOLD} 45%,#c98a1c)`, boxShadow: "0 8px 18px rgba(60,10,10,.32)" }}>
        <div style={{ width: "100%", height: "100%", borderRadius: "50%", overflow: "hidden", border: "3px solid #fff", boxSizing: "border-box", background: "#fdf0d5" }}>
          {card.photoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={card.photoUrl} alt={name} crossOrigin="anonymous" style={{ width: "100%", height: "100%", borderRadius: "50%", objectFit: "cover", objectPosition: "center 20%", display: "block" }} />
          ) : (
            <div style={{ width: "100%", height: "100%", color: MAROON, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: SERIF, fontSize: 48, fontWeight: 700 }}>{initials(name)}</div>
          )}
        </div>
      </div>

      <div style={{ position: "absolute", top: SKY + 9, left: 24, width: 354 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <p style={{ margin: 0, minWidth: 0, fontFamily: SERIF, fontSize: name.length > 32 ? 15 : name.length > 22 ? 18 : 25, fontWeight: 700, lineHeight: "38px", color: MAROON, ...oneLine }}>{name}</p>
          {/* raised a little: the line box is centred, but the letters sit high in it (Devanagari more so), so a centred tick looked low */}
          {card.verified && <BadgeCheck size={20} color="#b8860b" style={{ flexShrink: 0, position: "relative", top: hindi ? -5 : -3 }} aria-label={words.verified} />}
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          {role && <p style={{ margin: 0, minWidth: 0, padding: "0 13px", borderRadius: 999, background: MAROON, color: "#ffe9b0", fontSize: 11.5, fontWeight: 700, lineHeight: "21px", ...oneLine }}>{role}</p>}
          {words.title && <p style={{ margin: 0, flexShrink: 0, fontSize: 12, fontWeight: 700, lineHeight: "21px", color: LABEL }}>{words.title}</p>}
        </div>
      </div>

      <div style={{ position: "absolute", top: 247, left: 24, right: 24, display: "grid", gridTemplateColumns: "236px minmax(0,1fr)", columnGap: 12 }}>
        {details.filter((d): d is [string, string] => Boolean(d[0] && d[1])).slice(0, 6).map(([label, value]) => (
          <Detail key={label} label={label} value={value} color={LABEL} />
        ))}
      </div>

      <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 34, display: "flex", alignItems: "center", justifyContent: until ? "space-between" : "center", gap: 8, padding: "0 24px", boxSizing: "border-box", background: ended ? "#b91c1c" : MAROON, borderTop: `2.5px solid ${GOLD}`, color: "#fff" }}>
        {/* how long the card is good for, bottom left; the foundation's tagline in the card's language (the website is on the back) */}
        {until && <span style={{ fontSize: 12.5, fontWeight: 800, whiteSpace: "nowrap", color: ended ? "#fff" : "#ffe9b0" }}>{ended ? `${words.ended}: ${shortDate(until, hindi)}` : `${words.validUpto}: ${shortDate(until, hindi)}`}</span>}
        <span style={{ fontFamily: hindi ? SERIF : undefined, fontSize: hindi ? 14 : 13, fontWeight: 700, letterSpacing: hindi ? 0 : 0.6, ...oneLine }}>{words.tagline}</span>
      </div>
    </div>
  );
}

function Block({ title, color, children }: { title: string; color: string; children: React.ReactNode }) {
  return (
    <div style={{ borderTop: "1px solid rgba(184,134,11,.4)", paddingTop: 3 }}>
      <p style={{ margin: 0, fontSize: 10.5, fontWeight: 800, lineHeight: "15px", color }}>{title}</p>
      {children}
    </div>
  );
}

const small: React.CSSProperties = { margin: 0, fontSize: 12.5, lineHeight: "17px", color: INK, fontWeight: 600 };
const clampTwo: React.CSSProperties = { display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" };

/**
 * The back: the logo and the foundation's name large on colour, and beside them a light panel with the QR code that opens this
 * card's page, the owner's referral code, their address and contacts, and where to return a lost card. While the owner's
 * sharing is off (`locked`), the code is shown faded under a lock, because the link would open nothing for anyone else; it
 * comes alive when sharing is switched on.
 */
export function CardBack({ card, qr, locked = false }: { card: MemberCardData; url: string; qr: string | null; locked?: boolean }) {
  const { hindi, say, words, city, state, org, office, phone } = useCardWords(card);
  // The city and state are added only where the typed address does not already name them.
  const named = (part: string | null) => Boolean(part && card.address?.toLowerCase().includes(part.toLowerCase()));
  const address = [card.address, named(city) ? null : city, named(state) ? null : state].filter((p): p is string => Boolean(p)).map(say).join(", ");
  const contact = [card.contact?.phone && `+91 ${card.contact.phone}`, card.contact?.email].filter(Boolean) as string[];
  return (
    <div key={`${hindi}-${address}-${org}-${office}-${phone}`} style={{ ...frame, background: "linear-gradient(180deg,#a82a0c,#ee7a14 75%,#ffb43c)" }} className="notranslate" translate="no">
      <svg width={CARD_W} height={CARD_H} viewBox={`0 0 ${CARD_W} ${CARD_H}`} style={{ position: "absolute", left: 0, top: 0 }} aria-hidden>
        <Skyline y={CARD_H - 28} spires={BACK_SPIRES} />
      </svg>

      <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 216, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center", color: "#fff", paddingBottom: 58, boxSizing: "border-box" }}>
        <Logo size={196} style={{ marginTop: -14 }} />
        <p style={{ margin: "-10px 0 0", fontFamily: hindi ? SERIF : undefined, fontSize: hindi ? 29 : 25, fontWeight: 800, lineHeight: hindi ? "40px" : "30px", whiteSpace: "nowrap", textShadow: "0 2px 4px rgba(0,0,0,.3)" }}>{words.org[0]}</p>
        <p style={{ margin: 0, fontFamily: hindi ? SERIF : undefined, fontSize: hindi ? 17 : 13, fontWeight: 700, lineHeight: "22px", letterSpacing: hindi ? 0 : 4, whiteSpace: "nowrap", color: CREAM }}>{words.org[1]}</p>
        <p style={{ margin: "7px 0 0", fontSize: 14.5, fontWeight: 700, lineHeight: "22px", color: CREAM }}>|| जय श्री श्याम ||</p>
      </div>

      {/* the website along the foot, as the front has its own foot */}
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 30, display: "flex", alignItems: "center", justifyContent: "center", background: MAROON, borderTop: `2.5px solid ${GOLD}`, color: "#fff", fontSize: 13, fontWeight: 700, letterSpacing: 1.5, boxSizing: "border-box" }}>
        {CONTACT.website}
      </div>

      <div style={{ position: "absolute", left: 216, right: 14, top: 12, bottom: 40, background: IVORY, borderRadius: 18, padding: "12px 14px", boxSizing: "border-box", boxShadow: "0 6px 18px rgba(40,5,5,.28)", display: "flex", flexDirection: "column", gap: 6 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <QrBox qr={qr} size={100} words={words} name={displayPersonName(card.name, hindi)} locked={locked} />
          <div style={{ minWidth: 0, flex: 1 }}>
            <p style={{ margin: 0, fontSize: 12.5, fontWeight: 700, lineHeight: "18px", color: MAROON }}>{words.verify}</p>
            {card.referralCode && (
              <div style={{ marginTop: 8, padding: "5px 10px 6px", borderRadius: 12, border: `1.5px dashed ${LABEL}`, background: "#fff" }}>
                <p style={{ margin: 0, fontSize: 10.5, fontWeight: 800, lineHeight: "15px", color: LABEL }}>{words.referral}</p>
                <p style={{ margin: 0, fontSize: card.referralCode.length > 15 ? 12 : card.referralCode.length > 11 ? 14 : 18, fontWeight: 800, letterSpacing: card.referralCode.length > 11 ? 0 : 1.5, lineHeight: "23px", color: MAROON, ...oneLine }}>{card.referralCode}</p>
              </div>
            )}
          </div>
        </div>
        {address && (
          <Block title={words.address} color={LABEL}>
            <p style={{ ...small, ...clampTwo }}>{address}</p>
          </Block>
        )}
        {contact.length > 0 && (
          <Block title={words.contact} color={LABEL}>
            <p style={{ ...small, ...clampTwo, overflowWrap: "anywhere" }}>{contact.join("  ·  ")}</p>
          </Block>
        )}
        <Block title={words.found} color={LABEL}>
          <p style={{ ...small, ...clampTwo, WebkitLineClamp: 3 }}>{`${say(org)}, ${say(office)}\u00a0· ${phone.replace(/ /g, "\u00a0")}`}</p>
        </Block>
      </div>
    </div>
  );
}

/** Both sides, the front above the back on a soft background with a margin, ready to be saved as one picture. */
export function CardPair({ card, url }: { card: MemberCardData; url: string }) {
  const qr = useQr(url);
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 34, padding: 44, background: "linear-gradient(160deg,#fdf8f0,#f3e6d2)", width: "max-content" }}>
      <div data-card-side="front" style={{ width: CARD_W, height: CARD_H }}>
        <CardFront card={card} qr={qr} />
      </div>
      <div data-card-side="back" style={{ width: CARD_W, height: CARD_H }}>
        <CardBack card={card} url={url} qr={qr} />
      </div>
    </div>
  );
}

const cardPicture = (node: HTMLElement) => toPng(node, { pixelRatio: 3, cacheBust: true, backgroundColor: "#fdf6ec" });

/** Saves the card as a picture: both sides, turned into a PNG and downloaded. */
export async function downloadCardPicture(node: HTMLElement, name: string) {
  const dataUrl = await cardPicture(node);
  const link = document.createElement("a");
  link.download = `shyam-jagat-card-${fileSlug(name)}.png`;
  link.href = dataUrl;
  link.click();
}

/**
 * The card as a PDF: one page holding the front above the back, at the true size of an identity card (85.6 × 54 mm) with a
 * small margin. `node` holds the two sides, each marked data-card-side.
 */
export async function cardPdf(node: HTMLElement, name: string): Promise<File> {
  const sides = Array.from(node.querySelectorAll<HTMLElement>("[data-card-side]"));
  const width = 85.6;
  const height = (width * CARD_H) / CARD_W;
  const margin = 4;
  const pictures: PdfPicture[] = [];
  for (const [i, side] of sides.entries()) {
    const canvas = await toCanvas(side, { pixelRatio: 4, cacheBust: true, backgroundColor: "#ffffff" });
    pictures.push({ jpeg: await canvasToJpeg(canvas), pixelWidth: canvas.width, pixelHeight: canvas.height, x: margin, y: margin + i * (height + margin), width, height });
  }
  const blob = makePdf(width + margin * 2, margin + sides.length * (height + margin), pictures);
  return new File([blob], `shyam-jagat-card-${fileSlug(name)}.pdf`, { type: "application/pdf" });
}

/**
 * Shares the card as a PDF of its two sides, and nothing else (no link, no words). Where the device cannot hand a file to
 * another app (most computers), the PDF is saved instead.
 */
export async function shareCard(node: HTMLElement | null, name: string): Promise<"shared" | "saved" | "failed"> {
  if (!node) return "failed";
  let pdf: File;
  try {
    pdf = await cardPdf(node, name);
  } catch {
    return "failed";
  }
  if (navigator.canShare?.({ files: [pdf] })) {
    try {
      await navigator.share({ files: [pdf] });
      return "shared";
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return "shared"; // the person closed the sheet
      // the browser would not open the sheet (making the PDF took too long after the tap): it is saved instead
    }
  }
  saveFile(pdf, pdf.name);
  return "saved";
}

/**
 * Saves the card for printing: an A4 page with the front and the back side by side at the true size of an identity card
 * (85.6 × 54 mm), with small marks to cut along. `node` holds the two sides, each marked data-card-side.
 */
export async function downloadCardPrint(node: HTMLElement, name: string) {
  const sides = Array.from(node.querySelectorAll<HTMLElement>("[data-card-side]"));
  const width = 85.6;
  const height = (width * CARD_H) / CARD_W;
  const pictures: PdfPicture[] = [];
  const marks: [number, number, number, number][] = [];
  for (const [i, side] of sides.entries()) {
    const canvas = await toCanvas(side, { pixelRatio: 4, cacheBust: true, backgroundColor: "#ffffff" });
    const x = 13 + i * (width + 12);
    const y = 30;
    pictures.push({ jpeg: await canvasToJpeg(canvas), pixelWidth: canvas.width, pixelHeight: canvas.height, x, y, width, height });
    for (const cx of [x, x + width]) marks.push([cx, y - 6, cx, y - 1.5], [cx, y + height + 1.5, cx, y + height + 6]);
    for (const cy of [y, y + height]) marks.push([x - 5, cy, x - 1.5, cy], [x + width + 1.5, cy, x + width + 5, cy]);
  }
  saveFile(makePdf(210, 297, pictures, marks), `shyam-jagat-card-print-${fileSlug(name)}.pdf`);
}

/** Opens the phone's share sheet when there is one; otherwise copies the link. Returns what happened. */
export async function shareCardLink(url: string, name: string): Promise<"shared" | "copied" | "failed"> {
  try {
    if (navigator.share) {
      await navigator.share({ title: `${name} on Shyam Jagat Foundation`, text: `${name} on Shyam Jagat Foundation`, url });
      return "shared";
    }
    await navigator.clipboard.writeText(url);
    return "copied";
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") return "shared"; // the person closed the sheet
    try {
      await navigator.clipboard.writeText(url);
      return "copied";
    } catch {
      return "failed";
    }
  }
}
