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
 * The card is drawn at this size, the shape of a standard identity card (54 × 86 mm, upright), and scaled by the page. Saved at
 * three times this size it is sharp enough to print.
 */
export const CARD_W = 320;
export const CARD_H = 506;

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

/**
 * The card's colours follow what its owner is, so a temple's card and a singer's card look their own. Each theme is a deep
 * band colour, a lighter one it blends from, and an accent for the small headings.
 */
const CARD_THEMES: Record<string, { deep: string; main: string; accent: string }> = {
  Temple: { deep: "#7a2e05", main: "#c2570c", accent: "#a8480a" },
  Artist: { deep: "#4a0d34", main: "#8e1f5f", accent: "#8e1f5f" },
  Dancer: { deep: "#5b0f23", main: "#b0243f", accent: "#a31f39" },
  Musician: { deep: "#161a52", main: "#34409a", accent: "#2f3a8f" },
  Dharamshala: { deep: "#4f2f14", main: "#94602c", accent: "#84521f" },
  Mandal: { deep: "#073c3c", main: "#0f6e68", accent: "#0c625d" },
  Volunteer: { deep: "#0f3d22", main: "#24734a", accent: "#1d6640" },
  Default: { deep: "#4a0e0e", main: "#8a2222", accent: "#8a2222" },
};

const themeOf = (card: MemberCardData) => CARD_THEMES[card.kinds.find((k) => k !== "Member" && CARD_THEMES[k]) ?? "Default"] ?? CARD_THEMES.Default;

const IVORY = "#fffdf8";
const INK = "#2f1510";
const SERIF = '"Noto Serif Devanagari", Georgia, "Times New Roman", serif';

/** Every fixed word on the card, in both languages. A Hindi card carries no English. */
const WORDS = {
  en: {
    title: "",
    memberId: "Member ID",
    city: "City",
    state: "State",
    since: "Member since",
    mobile: "Mobile",
    paid: "Paid member",
    active: "Active member",
    validUpto: "Valid up to",
    ended: "Membership ended",
    verify: "Scan to verify this card",
    off: ["Sharing", "is off"],
    qrAlt: (name: string) => `QR code for ${name}'s card`,
    referral: "Referral code",
    address: "Address",
    contact: "Contact",
    found: "If found, please return to",
    belongs: "Property of Shyam Jagat Foundation · Not transferable",
    motto: "FAITH · SERVICE · HUMANITY",
    verified: "Verified",
  },
  hi: {
    title: "सदस्य पहचान पत्र",
    memberId: "सदस्यता क्रमांक",
    city: "शहर",
    state: "राज्य",
    since: "सदस्य कब से",
    mobile: "मोबाइल",
    paid: "सशुल्क सदस्य",
    active: "सक्रिय सदस्य",
    validUpto: "वैधता",
    ended: "सदस्यता समाप्त",
    verify: "सत्यापन के लिए स्कैन करें",
    off: ["साझा करना", "बंद है"],
    qrAlt: (name: string) => `${name} के कार्ड का क्यूआर कोड`,
    referral: "रेफ़रल कोड",
    address: "पता",
    contact: "संपर्क",
    found: "मिलने पर कृपया यहाँ लौटाएँ",
    belongs: "श्याम जगत फाउंडेशन की संपत्ति · अहस्तांतरणीय",
    motto: "आस्था · सेवा · मानवता",
    verified: "सत्यापित",
  },
};

const frame: React.CSSProperties = {
  width: CARD_W,
  height: CARD_H,
  borderRadius: 18,
  overflow: "hidden",
  position: "relative",
  boxShadow: "0 16px 34px rgba(60,10,10,.28)",
  border: `1.5px solid ${GOLD}`,
  background: IVORY,
  color: INK,
  fontFamily: "inherit",
  boxSizing: "border-box",
  // the same on a page that centres its words (the shared card's page) as on the profile
  textAlign: "left",
};

/** The slot for the cord at the top of the card. */
function Eyelet() {
  return (
    <span
      aria-hidden
      style={{ position: "absolute", top: 10, left: "50%", width: 18, height: 18, marginLeft: -9, borderRadius: "50%", zIndex: 6, background: "radial-gradient(circle at 50% 50%, #120303 0 36%, #b8860b 38% 60%, #f6dc8c 62% 100%)", boxShadow: "inset 0 1px 3px rgba(0,0,0,.7), 0 1px 2px rgba(0,0,0,.35)" }}
    />
  );
}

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

/** A faint rosette behind the details. */
function Watermark({ y, color }: { y: number; color: string }) {
  return (
    <svg width={CARD_W} height={CARD_H} viewBox={`0 0 ${CARD_W} ${CARD_H}`} style={{ position: "absolute", left: -1.5, top: -1.5 }} aria-hidden>
      <Rosette x={CARD_W / 2} y={y} radius={150} color={color} opacity={0.07} />
    </svg>
  );
}

/**
 * The coloured head of the card: the theme's colour down to a curved golden edge, with rosettes in its corners. `height` is
 * about where the curve reaches lowest. Drawn as one picture so that it is saved with the card exactly as it looks.
 */
function Head({ height, theme, id }: { height: number; theme: { deep: string; main: string }; id: string }) {
  const edge = height - 24;
  const curve = `M0 ${edge} Q ${CARD_W / 2} ${height + 24} ${CARD_W} ${edge}`;
  return (
    <svg width={CARD_W} height={height + 8} viewBox={`0 0 ${CARD_W} ${height + 8}`} style={{ position: "absolute", left: -1.5, top: -1.5 }} aria-hidden>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={theme.main} />
          <stop offset="1" stopColor={theme.deep} />
        </linearGradient>
      </defs>
      <path d={`M0 0 H${CARD_W} V${edge} Q ${CARD_W / 2} ${height + 24} 0 ${edge} Z`} fill={`url(#${id})`} />
      <Rosette x={0} y={4} radius={86} color="#f6dc8c" opacity={0.28} />
      <Rosette x={CARD_W} y={4} radius={86} color="#f6dc8c" opacity={0.28} />
      <path d={curve} fill="none" stroke={GOLD} strokeWidth="3.5" />
      <path d={curve} fill="none" stroke={GOLD} strokeWidth="1" opacity="0.7" transform="translate(0 5)" />
    </svg>
  );
}

/** The Shyam Jagat Foundation logo, straight on the coloured head (its light version, made for dark backgrounds). */
function LogoPlate({ top, height }: { top: number; height: number }) {
  // the drawing fills about the middle three quarters of its square, so it is drawn larger and lifted to fill the same space
  // the plate used to take (from `top`, about `height` + 8 tall)
  const size = Math.round((height + 8) / 0.74);
  return (
    <div style={{ position: "absolute", top: top - Math.round(size * 0.13), left: 0, right: 0, display: "flex", justifyContent: "center" }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/images/brand/logo-footer.svg" alt="" style={{ height: size, width: size, maxWidth: "none", filter: "drop-shadow(0 2px 4px rgba(0,0,0,.3))" }} />
    </div>
  );
}

function Foot({ theme, children }: { theme: { deep: string; main: string }; children: React.ReactNode }) {
  return (
    <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 42, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", background: `linear-gradient(135deg,${theme.main},${theme.deep})`, borderTop: `2.5px solid ${GOLD}`, color: "#fff" }}>
      {children}
    </div>
  );
}

const oneLine: React.CSSProperties = { overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" };

/** One detail: its name small above it, as on an identity card. */
function Detail({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div style={{ minWidth: 0 }}>
      <p style={{ margin: 0, fontSize: 8.5, fontWeight: 700, lineHeight: 1.3, color, ...oneLine }}>{label}</p>
      <p style={{ margin: 0, fontSize: value.length > 18 ? 10 : 11.5, fontWeight: 700, lineHeight: 1.45, color: INK, ...oneLine }}>{value}</p>
    </div>
  );
}

/** The membership number, from the server, or the card's own code on an older server. */
export const memberIdOf = (card: MemberCardData) => card.memberId ?? `SJ-${card.code}`;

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

/** The front of the identity card: logo, photo, name, the basic details, and how long a paid membership is valid. */
export function CardFront({ card }: { card: MemberCardData }) {
  const theme = themeOf(card);
  const { hindi, say, words, city, state, listing } = useCardWords(card);
  const role = card.kinds.slice(0, 3).map((k) => kindName(k, hindi)).join("  •  ");
  const name = displayPersonName(card.name, hindi);
  const specialty = listing ? (listing.name ?? listing.detail) : null;
  const month = new Date(card.memberSince).toLocaleDateString(hindi ? "hi-IN" : "en-IN", { month: "short", year: "numeric" });
  const details: [string, string | null | undefined][] = [
    [words.memberId, hindi ? hindiNumber(memberIdOf(card)) : memberIdOf(card)],
    [words.since, month],
    [words.city, city && say(city)],
    [words.state, state && say(state)],
    [words.mobile, card.contact?.phone ? `+91 ${card.contact.phone}` : null],
    [listing ? kindName(listing.label, hindi) : "", specialty && say(specialty)],
  ];
  // the paid year or the term of their post, whichever runs longer
  const until = [card.membership?.validUntil, card.postUntil].filter((d): d is string => Boolean(d)).sort((a, b) => new Date(b).getTime() - new Date(a).getTime())[0];
  const ended = Boolean(until && new Date(until).getTime() < Date.now());
  // An identity card is printed and shown as it is, so it is kept out of the automatic translation. It is made afresh when
  // its words change, so an older word never stays on it.
  return (
    <div key={`${hindi}-${name}`} style={frame} className="notranslate" translate="no">
      <Watermark y={352} color={theme.main} />
      <Head height={168} theme={theme} id={`head-front-${card.code}`} />
      <Eyelet />
      <LogoPlate top={36} height={44} />
      <p style={{ position: "absolute", top: 93, left: 0, right: 0, margin: 0, textAlign: "center", fontFamily: SERIF, fontSize: hindi ? 15 : 11.5, fontWeight: 700, lineHeight: "22px", letterSpacing: hindi ? 0 : 1.3, textTransform: "uppercase", color: "#ffe9b0" }}>{words.title}</p>

      <div style={{ position: "absolute", top: 120, left: "50%", width: 110, height: 110, marginLeft: -55, borderRadius: "50%", padding: 4, boxSizing: "border-box", background: `linear-gradient(135deg,#f9e29c,${GOLD} 45%,#a8740c)`, boxShadow: "0 8px 18px rgba(60,10,10,.3)" }}>
        {card.photoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={card.photoUrl} alt={name} crossOrigin="anonymous" style={{ width: "100%", height: "100%", borderRadius: "50%", objectFit: "cover", objectPosition: "center 20%", display: "block", border: `2px solid ${IVORY}`, boxSizing: "border-box" }} />
        ) : (
          <div style={{ width: "100%", height: "100%", borderRadius: "50%", background: "#fdf0d5", color: theme.deep, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: SERIF, fontSize: 34, fontWeight: 700 }}>{initials(name)}</div>
        )}
      </div>

      <div style={{ position: "absolute", top: 235, left: 14, right: 14, display: "flex", flexDirection: "column", alignItems: "center", gap: 3 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 5, maxWidth: "100%" }}>
          <p style={{ margin: 0, fontFamily: SERIF, fontSize: name.length > 22 ? 16 : 20, fontWeight: 700, lineHeight: "30px", color: theme.deep, ...oneLine }}>{name}</p>
          {card.verified && <BadgeCheck size={16} color="#b8860b" style={{ flexShrink: 0 }} aria-label={words.verified} />}
        </div>
        <p style={{ margin: 0, maxWidth: "100%", padding: "0 12px", borderRadius: 999, background: theme.main, color: "#fff3d0", fontSize: 10, fontWeight: 700, lineHeight: "18px", boxSizing: "border-box", ...oneLine }}>{role}</p>
      </div>

      <div style={{ position: "absolute", top: 296, left: 22, right: 18, display: "grid", gridTemplateColumns: "minmax(0,1fr) minmax(0,1fr)", columnGap: 14, rowGap: 4 }}>
        {details.filter((d): d is [string, string] => Boolean(d[1])).slice(0, 6).map(([label, value]) => (
          <Detail key={label} label={label} value={value} color={theme.accent} />
        ))}
      </div>

      {until && (
        <div style={{ position: "absolute", bottom: 49, left: 16, right: 16, height: 32, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, padding: "0 11px", borderRadius: 10, boxSizing: "border-box", background: ended ? "#fdecec" : "linear-gradient(90deg,#fff1c4,#ffe39a,#fff1c4)", border: `1.5px solid ${ended ? "#c53030" : "#b8860b"}`, color: ended ? "#9b1c1c" : "#4a2a00" }}>
          <span style={{ fontSize: 10, fontWeight: 800, ...oneLine }}>{ended ? words.ended : `★ ${card.membership ? words.paid : words.active}`}</span>
          <span style={{ fontSize: 10.5, fontWeight: 800, whiteSpace: "nowrap" }}>{`${words.validUpto}: ${shortDate(until, hindi)}`}</span>
        </div>
      )}

      {/* the foundation's tagline, as on the home page */}
      <Foot theme={theme}>
        <p style={{ margin: 0, fontSize: 13, fontWeight: 800, lineHeight: 1.4, color: "#ffe08f" }}>सहयोग, सेवा और समर्पण</p>
      </Foot>
    </div>
  );
}

function Block({ title, color, children }: { title: string; color: string; children: React.ReactNode }) {
  return (
    <div style={{ borderTop: "1px solid rgba(184,134,11,.4)", paddingTop: 3 }}>
      <p style={{ margin: 0, fontSize: 8.5, fontWeight: 800, lineHeight: 1.4, color }}>{title}</p>
      {children}
    </div>
  );
}

const small: React.CSSProperties = { margin: 0, fontSize: 9.5, lineHeight: "13.5px", color: INK, fontWeight: 600 };
const clampTwo: React.CSSProperties = { display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" };

/**
 * The back: the QR code that opens this card's page, the owner's referral code, their address and contacts, and where to
 * return a lost card. While the owner's sharing is off (`locked`), the code is shown faded under a lock, because the link
 * would open nothing for anyone else; it comes alive when sharing is switched on.
 */
export function CardBack({ card, qr, locked = false }: { card: MemberCardData; url: string; qr: string | null; locked?: boolean }) {
  const theme = themeOf(card);
  const { hindi, say, words, city, state, org, office, phone } = useCardWords(card);
  // The city and state are added only where the typed address does not already name them.
  const named = (part: string | null) => Boolean(part && card.address?.toLowerCase().includes(part.toLowerCase()));
  const address = [card.address, named(city) ? null : city, named(state) ? null : state].filter((p): p is string => Boolean(p)).map(say).join(", ");
  const contact = [card.contact?.phone && `+91 ${card.contact.phone}`, card.contact?.email].filter(Boolean) as string[];
  return (
    <div key={`${hindi}-${address}-${org}-${office}-${phone}`} style={frame} className="notranslate" translate="no">
      <Watermark y={372} color={theme.main} />
      <Head height={108} theme={theme} id={`head-back-${card.code}`} />
      <Eyelet />
      <LogoPlate top={34} height={34} />

      <div style={{ position: "absolute", top: 86, left: "50%", width: 122, height: 122, marginLeft: -61, background: "#fff", borderRadius: 14, padding: 6, boxSizing: "border-box", border: `2px solid ${GOLD}`, boxShadow: "0 6px 14px rgba(60,10,10,.2)" }}>
        {qr ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={qr} alt={words.qrAlt(displayPersonName(card.name, hindi))} style={{ width: "100%", height: "100%", display: "block", filter: locked ? "blur(4px) grayscale(.7) opacity(.5)" : undefined }} />
        ) : (
          <div style={{ width: "100%", height: "100%", background: "#f3f3f3", borderRadius: 6 }} />
        )}
        {locked && (
          <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", textAlign: "center", color: "#4a0e0e", fontSize: 11.5, fontWeight: 800, lineHeight: 1.5 }}>
            {words.off[0]}
            <br />
            {words.off[1]}
          </div>
        )}
      </div>
      <p style={{ position: "absolute", top: 211, left: 0, right: 0, margin: 0, textAlign: "center", fontSize: 9.5, fontWeight: 700, lineHeight: "15px", color: theme.deep }}>{words.verify}</p>

      <div style={{ position: "absolute", top: 231, left: 18, right: 18, display: "flex", flexDirection: "column", gap: 5 }}>
        {card.referralCode && (
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "3px 12px", borderRadius: 10, border: `1.5px dashed ${theme.main}`, background: "#fff" }}>
            <span style={{ fontSize: 9.5, fontWeight: 800, color: theme.accent }}>{words.referral}</span>
            <span style={{ fontSize: 15, fontWeight: 800, letterSpacing: 2.5, color: theme.deep }}>{card.referralCode}</span>
          </div>
        )}
        {address && (
          <Block title={words.address} color={theme.accent}>
            <p style={{ ...small, ...clampTwo }}>{address}</p>
          </Block>
        )}
        {contact.length > 0 && (
          <Block title={words.contact} color={theme.accent}>
            {contact.map((line) => (
              <p key={line} style={{ ...small, ...oneLine }}>{line}</p>
            ))}
          </Block>
        )}
        <Block title={words.found} color={theme.accent}>
          <p style={{ ...small, ...clampTwo, WebkitLineClamp: 3 }}>{`${say(org)}, ${say(office)}`}</p>
          <p style={small}>{phone}</p>
        </Block>
      </div>

      <Foot theme={theme}>
        <p style={{ margin: 0, fontSize: 11.5, fontWeight: 700, lineHeight: 1.4, color: "#ffe08f" }}>|| जय श्री श्याम ||</p>
        <p style={{ margin: 0, fontSize: 8.5, letterSpacing: 1.2, color: "#fff1cf" }}>{CONTACT.website}</p>
      </Foot>
    </div>
  );
}

/** Both sides, side by side. `forExport` lays them out in a row with a margin, ready to be saved as one picture. */
export function CardPair({ card, url, forExport = false }: { card: MemberCardData; url: string; forExport?: boolean }) {
  const qr = useQr(url);
  return (
    <div style={forExport ? { display: "flex", gap: 36, padding: 36, background: "#fdf6ec", width: "max-content" } : undefined} className={forExport ? undefined : "flex flex-wrap items-start justify-center gap-8"}>
      <div data-card-side="front" style={{ width: CARD_W, height: CARD_H }}>
        <CardFront card={card} />
      </div>
      <div data-card-side="back" style={{ width: CARD_W, height: CARD_H }}>
        <CardBack card={card} url={url} qr={qr} />
      </div>
    </div>
  );
}

/** Saves the card as a picture: both sides, turned into a PNG and downloaded. */
export async function downloadCardPicture(node: HTMLElement, name: string) {
  const dataUrl = await toPng(node, { pixelRatio: 3, cacheBust: true, backgroundColor: "#fdf6ec" });
  const link = document.createElement("a");
  link.download = `shyam-jagat-card-${fileSlug(name)}.png`;
  link.href = dataUrl;
  link.click();
}

/**
 * Saves the card for printing: an A4 page with the front and the back side by side at the true size of an identity card
 * (54 × 85.4 mm), with small marks to cut along. `node` holds the two sides, each marked data-card-side.
 */
export async function downloadCardPrint(node: HTMLElement, name: string) {
  const sides = Array.from(node.querySelectorAll<HTMLElement>("[data-card-side]"));
  const width = 54;
  const height = (width * CARD_H) / CARD_W;
  const pictures: PdfPicture[] = [];
  const marks: [number, number, number, number][] = [];
  for (const [i, side] of sides.entries()) {
    const canvas = await toCanvas(side, { pixelRatio: 4, cacheBust: true, backgroundColor: "#ffffff" });
    const x = 45 + i * (width + 12);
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
