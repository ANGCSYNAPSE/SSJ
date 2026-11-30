"use client";

import { useEffect, useState } from "react";
import { toCanvas, toPng } from "html-to-image";
import QRCode from "qrcode";
import { BadgeCheck } from "lucide-react";
import type { MemberCardData } from "@/lib/api";
import { CONTACT } from "@/lib/constants";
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

const since = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { month: "short", year: "numeric" });

const LOGO_SRC = "/images/brand/logo.svg";

const loadImage = (src: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });

/**
 * The card's QR code as a picture, with the Shyam Jagat logo set in its centre, so it is recognisably ours. The code is made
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
};

/** The slot for the cord at the top of the card. */
function Eyelet() {
  return (
    <span
      aria-hidden
      style={{ position: "absolute", top: 12, left: "50%", width: 18, height: 18, marginLeft: -9, borderRadius: "50%", zIndex: 6, background: "radial-gradient(circle at 50% 50%, #120303 0 36%, #b8860b 38% 60%, #f6dc8c 62% 100%)", boxShadow: "inset 0 1px 3px rgba(0,0,0,.7), 0 1px 2px rgba(0,0,0,.35)" }}
    />
  );
}

/** A rosette of petals, drawn with lines, behind the details. */
function Watermark({ color }: { color: string }) {
  return (
    <svg width={CARD_W} height={CARD_H} viewBox={`0 0 ${CARD_W} ${CARD_H}`} style={{ position: "absolute", left: -1.5, top: -1.5 }} aria-hidden>
      <g transform={`translate(${CARD_W / 2} 300)`} fill="none" stroke={color} strokeWidth="0.8" opacity="0.07">
        {Array.from({ length: 16 }, (_, i) => (
          <path key={i} d="M0 -42 C 24 -66, 24 -96, 0 -120 C -24 -96, -24 -66, 0 -42 Z" transform={`rotate(${i * 22.5})`} />
        ))}
        <circle r="41" />
        <circle r="130" strokeDasharray="1.5 5" />
      </g>
    </svg>
  );
}

/** The Shyam Jagat logo (trimmed of the empty space around it), centred, at the given height. */
function Logo({ top, height }: { top: number; height: number }) {
  return (
    <div style={{ position: "absolute", top, left: 0, right: 0, height, display: "flex", justifyContent: "center" }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/images/brand/logo-mark.png" alt="Shyam Jagat" style={{ height, width: "auto", maxWidth: "none" }} />
    </div>
  );
}

/** The coloured strip that names the card. */
function Stripe({ top, theme, children }: { top: number; theme: { deep: string; main: string }; children: React.ReactNode }) {
  return (
    <div className="notranslate" translate="no" style={{ position: "absolute", top, left: 0, right: 0, height: 24, display: "flex", alignItems: "center", justifyContent: "center", background: `linear-gradient(90deg,${theme.deep},${theme.main},${theme.deep})`, borderTop: `1.5px solid ${GOLD}`, borderBottom: `1.5px solid ${GOLD}`, color: "#ffeec2", fontSize: 10, fontWeight: 700, letterSpacing: 1.6, textTransform: "uppercase", whiteSpace: "nowrap" }}>
      {children}
    </div>
  );
}

function Foot({ theme, children }: { theme: { deep: string; main: string }; children: React.ReactNode }) {
  return (
    <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 44, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 2, background: `linear-gradient(135deg,${theme.main},${theme.deep})`, borderTop: `2.5px solid ${GOLD}`, color: "#fff" }}>
      {children}
    </div>
  );
}

const oneLine: React.CSSProperties = { overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" };

/** One "label : value" line, with the labels in a column so the values line up, as on an identity card. */
function Row({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "92px 8px minmax(0,1fr)", alignItems: "baseline", height: 21 }}>
      <span style={{ fontSize: 10.5, fontWeight: 700, color, ...oneLine }}>{label}</span>
      <span style={{ fontSize: 10.5, fontWeight: 700, color }}>:</span>
      <span className="notranslate" translate="no" style={{ paddingLeft: 4, fontSize: value.length > 26 ? 10 : 11.5, fontWeight: 700, color: INK, ...oneLine }}>{value}</span>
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

/** The front of the identity card: logo, photo, name, and the basic details in a column. */
export function CardFront({ card }: { card: MemberCardData }) {
  const theme = themeOf(card);
  const { city, state } = placeOf(card);
  const listing = card.listings?.[0];
  const role = card.kinds.slice(0, 3).join("  •  ");
  const rows: [string, string | null | undefined][] = [
    ["Member ID", memberIdOf(card)],
    ["City", city],
    ["State", state],
    ["Member Since", since(card.memberSince)],
    ["Mobile", card.contact?.phone ? `+91 ${card.contact.phone}` : null],
    [listing?.label ?? "", listing ? (listing.name ?? listing.detail) : null],
  ];
  // An identity card is printed and shown as it is, so it is kept out of the automatic translation.
  return (
    <div style={frame} className="notranslate" translate="no">
      <Watermark color={theme.main} />
      <Eyelet />
      <Logo top={36} height={62} />
      <Stripe top={104} theme={theme}>Membership Identity Card</Stripe>

      <div style={{ position: "absolute", top: 138, left: "50%", width: 98, height: 116, marginLeft: -49, borderRadius: 12, padding: 3, boxSizing: "border-box", background: `linear-gradient(135deg,#f9e29c,${GOLD} 45%,#a8740c)`, boxShadow: "0 6px 14px rgba(60,10,10,.22)" }}>
        {card.photoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={card.photoUrl} alt={card.name} crossOrigin="anonymous" style={{ width: "100%", height: "100%", borderRadius: 9, objectFit: "cover", objectPosition: "center 20%", display: "block" }} />
        ) : (
          <div style={{ width: "100%", height: "100%", borderRadius: 9, background: "#fdf0d5", color: theme.deep, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "Georgia, serif", fontSize: 34, fontWeight: 700 }}>{initials(card.name)}</div>
        )}
      </div>

      <div style={{ position: "absolute", top: 261, left: 16, right: 16, textAlign: "center" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 5 }}>
          <p className="notranslate" translate="no" style={{ margin: 0, fontFamily: "Georgia, serif", fontSize: card.name.length > 22 ? 16 : 19, fontWeight: 700, lineHeight: 1.35, color: theme.deep, ...oneLine }}>{card.name}</p>
          {card.verified && <BadgeCheck size={16} color="#b8860b" style={{ flexShrink: 0 }} aria-label="Verified" />}
        </div>
        <p className="notranslate" translate="no" style={{ margin: "1px 0 0", fontSize: 10, fontWeight: 800, letterSpacing: 1.4, textTransform: "uppercase", color: theme.accent, ...oneLine }}>{role}</p>
      </div>

      <div style={{ position: "absolute", top: 310, left: 26, right: 20, borderTop: `1px solid rgba(184,134,11,.45)`, paddingTop: 6 }}>
        {rows.filter((r): r is [string, string] => Boolean(r[1])).slice(0, 6).map(([label, value]) => (
          <Row key={label} label={label} value={value} color={theme.accent} />
        ))}
      </div>

      <Foot theme={theme}>
        <p className="notranslate" translate="no" style={{ margin: 0, fontSize: 11.5, fontWeight: 700, color: "#ffe08f" }}>|| जय श्री श्याम ||</p>
        <p className="notranslate" translate="no" style={{ margin: 0, fontSize: 9, letterSpacing: 1.2, color: "#fff1cf" }}>{CONTACT.website}</p>
      </Foot>
    </div>
  );
}

function Block({ title, color, children }: { title: string; color: string; children: React.ReactNode }) {
  return (
    <div style={{ borderTop: "1px solid rgba(184,134,11,.45)", paddingTop: 5 }}>
      <p style={{ margin: 0, fontSize: 8.5, fontWeight: 800, letterSpacing: 1.2, textTransform: "uppercase", color }}>{title}</p>
      {children}
    </div>
  );
}

const small: React.CSSProperties = { margin: "1px 0 0", fontSize: 9.5, lineHeight: 1.4, color: INK, fontWeight: 600 };
const clampTwo: React.CSSProperties = { display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" };

/**
 * The back: the QR code that opens this card's page, the owner's referral code, their address and contacts, and where to
 * return a lost card. While the owner's sharing is off (`locked`), the code is shown faded under a lock, because the link
 * would open nothing for anyone else; it comes alive when sharing is switched on.
 */
export function CardBack({ card, url, qr, locked = false }: { card: MemberCardData; url: string; qr: string | null; locked?: boolean }) {
  const theme = themeOf(card);
  const { city, state } = placeOf(card);
  // The city and state are added only where the typed address does not already name them.
  const named = (part: string | null) => Boolean(part && card.address?.toLowerCase().includes(part.toLowerCase()));
  const address = [card.address, named(city) ? null : city, named(state) ? null : state].filter(Boolean).join(", ");
  const contact = [card.contact?.phone && `+91 ${card.contact.phone}`, card.contact?.email].filter(Boolean) as string[];
  // An identity card is printed and shown as it is, so it is kept out of the automatic translation.
  return (
    <div style={frame} className="notranslate" translate="no">
      <Watermark color={theme.main} />
      <Eyelet />
      <Logo top={34} height={40} />

      <div style={{ position: "absolute", top: 82, left: 18, right: 18, display: "flex", gap: 12, alignItems: "center" }}>
        <div style={{ position: "relative", width: 108, height: 108, flexShrink: 0, background: "#fff", borderRadius: 10, padding: 5, boxSizing: "border-box", border: `1.5px solid ${GOLD}` }}>
          {qr ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={qr} alt={`QR code for ${card.name}'s card`} style={{ width: "100%", height: "100%", display: "block", filter: locked ? "blur(4px) grayscale(.7) opacity(.5)" : undefined }} />
          ) : (
            <div style={{ width: "100%", height: "100%", background: "#f3f3f3", borderRadius: 6 }} />
          )}
          {locked && (
            <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", textAlign: "center", color: "#4a0e0e", fontSize: 10.5, fontWeight: 800, lineHeight: 1.3 }}>
              Sharing
              <br />
              is off
            </div>
          )}
        </div>
        <div style={{ minWidth: 0, flex: 1 }}>
          <p style={{ margin: 0, fontSize: 10.5, fontWeight: 700, lineHeight: 1.35, color: theme.deep }}>Scan to verify this card</p>
          {card.referralCode && (
            <div style={{ marginTop: 8, padding: "5px 6px 6px", borderRadius: 8, border: `1.5px dashed ${theme.main}`, background: "#fff", textAlign: "center" }}>
              <p style={{ margin: 0, fontSize: 8, fontWeight: 800, letterSpacing: 1, textTransform: "uppercase", color: "#8a6a3a" }}>Referral Code</p>
              <p className="notranslate" translate="no" style={{ margin: "1px 0 0", fontSize: 15, fontWeight: 800, letterSpacing: 2.5, color: theme.deep }}>{card.referralCode}</p>
            </div>
          )}
          <p className="notranslate" translate="no" style={{ margin: "6px 0 0", fontSize: 9.5, fontWeight: 700, color: theme.accent, textAlign: "center", ...oneLine }}>{memberIdOf(card)}</p>
        </div>
      </div>

      <div style={{ position: "absolute", top: 202, left: 18, right: 18, display: "flex", flexDirection: "column", gap: 8 }}>
        {address && (
          <Block title="Address" color={theme.accent}>
            <p className="notranslate" translate="no" style={{ ...small, ...clampTwo }}>{address}</p>
          </Block>
        )}
        {contact.length > 0 && (
          <Block title="Contact" color={theme.accent}>
            {contact.map((line) => (
              <p key={line} className="notranslate" translate="no" style={{ ...small, ...oneLine }}>{line}</p>
            ))}
          </Block>
        )}
        <Block title="If found, please return to" color={theme.accent}>
          <p className="notranslate" translate="no" style={small}>{CONTACT.office}</p>
          <p className="notranslate" translate="no" style={small}>{CONTACT.phone}</p>
        </Block>
        <p style={{ ...small, fontSize: 8.5, fontWeight: 500, color: "#7a6250" }}>This card belongs to Shree Shyam Jagat and is not transferable.</p>
      </div>

      <div style={{ position: "absolute", bottom: 52, right: 18, width: 108, textAlign: "center", borderTop: `1px solid ${INK}`, paddingTop: 2 }}>
        <p style={{ margin: 0, fontSize: 8.5, fontWeight: 700, color: INK }}>Authorised Signatory</p>
      </div>

      <Foot theme={theme}>
        <p style={{ margin: 0, fontSize: 10, letterSpacing: 2, color: "#ffe08f", fontWeight: 700 }}>FAITH · SERVICE · HUMANITY</p>
        <p className="notranslate" translate="no" style={{ margin: 0, fontSize: 8, color: "#fff1cf", maxWidth: "92%", ...oneLine }}>{url.replace(/^https?:\/\//, "")}</p>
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
      await navigator.share({ title: `${name} on Shyam Jagat`, text: `${name} on Shyam Jagat`, url });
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
