"use client";

import { useState } from "react";
import Link from "next/link";
import { BadgeCheck, CalendarDays, Check, Copy, CreditCard, Mail, MapPin, MessageCircle, Phone, ShieldCheck, UserPlus, X } from "lucide-react";
import { Avatar } from "@/components/team/MemberCard";
import { useQr } from "@/components/card/MemberCard";
import { filledLinks, handleOf } from "@/components/profile/socialLinks";
import type { SocialLinks } from "@/lib/api";
import { siteOrigin } from "@/lib/constants";
import { cn } from "@/lib/utils";

/** What a contact card shows: only what is safe to share (never a postal address, birthday or family). */
export interface ContactCardData {
  name: string;
  photoUrl: string | null;
  /** Member, Volunteer, Artist... */
  badges: string[];
  verified?: boolean;
  /** Town and state ("Gurugram, Haryana"). */
  location?: string | null;
  /** Where in the team tree ("Haryana / Gurugram"). */
  place?: string | null;
  memberId?: string | null;
  /** When they joined (ISO). */
  since?: string | null;
  bio?: string | null;
  links?: SocialLinks | null;
  /** Phone and email: only when the person chose to show them. */
  contact?: { phone: string; email: string } | null;
  referralCode?: string | null;
}

const sinceText = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { month: "long", year: "numeric" });
const digits = (phone: string) => phone.replace(/\D/g, "");
const india = (phone: string) => (digits(phone).length === 10 ? `91${digits(phone)}` : digits(phone));
/** The link the QR code opens: the registration page with their code already filled in. */
export const joinLink = (code: string) => `${siteOrigin()}/signup?ref=${encodeURIComponent(code)}`;

/** A file a phone can add to its contacts: name, phone, email and their card. */
function saveContact(card: ContactCardData, cardUrl?: string) {
  const lines = [
    "BEGIN:VCARD",
    "VERSION:3.0",
    `FN:${card.name}`,
    "ORG:Shyam Jagat Foundation",
    card.contact?.phone && `TEL;TYPE=CELL:+${india(card.contact.phone)}`,
    card.contact?.email && `EMAIL:${card.contact.email}`,
    card.location && `ADR;TYPE=HOME:;;;${card.location};;;`,
    cardUrl && `URL:${cardUrl}`,
    "END:VCARD",
  ].filter(Boolean);
  const blob = new Blob([lines.join("\r\n")], { type: "text/vcard" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `${card.name.replace(/[^\w]+/g, "-")}.vcf`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

/** One row of details: an icon and a line of text, optionally a link. */
function Row({ icon: Icon, children, href }: { icon: typeof MapPin; children: React.ReactNode; href?: string }) {
  const body = (
    <>
      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-[#c2570c]" aria-hidden />
      <span className="min-w-0 break-words">{children}</span>
    </>
  );
  return href ? (
    <a href={href} className="flex items-start gap-2.5 hover:text-primary">
      {body}
    </a>
  ) : (
    <p className="flex items-start gap-2.5">{body}</p>
  );
}

/**
 * A person's card, as anyone may see it: the logo on the maroon band, their photo, name and badges, where they are, their
 * phone and email when they chose to show them, their links, and a QR code that opens the registration page with their
 * referral code filled in. `onClose` makes it a dialog's content; `cardUrl` is their shared card, for "save contact".
 */
export default function ContactCard({ card, onClose, cardUrl, className }: { card: ContactCardData; onClose?: () => void; cardUrl?: string; className?: string }) {
  const links = filledLinks(card.links);
  const join = card.referralCode ? joinLink(card.referralCode) : null;
  const qr = useQr(join);
  const [copied, setCopied] = useState(false);

  return (
    <div className={cn("relative flex w-full max-w-[400px] flex-col items-center overflow-hidden rounded-[28px] bg-white text-center shadow-2xl", className)}>
      {/* the band: maroon, with the logo */}
      <div className="relative flex h-[104px] w-full items-start justify-between bg-gradient-to-br from-[#6b1f1f] via-[#8a2a14] to-[#b5470d] px-5 pt-4">
        <span aria-hidden className="absolute inset-0 opacity-[0.15] [background-image:radial-gradient(circle_at_1px_1px,#ffd66b_1px,transparent_0)] [background-size:16px_16px]" />
        <span className="relative flex items-center gap-2 rounded-full bg-white/95 py-1 pl-1 pr-3 shadow">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/brand/logo.svg" alt="Shyam Jagat Foundation" className="h-8 w-8 object-contain" />
          <span className="text-[11px] font-bold uppercase tracking-wide text-[#6b1f1f]">{"Shyam Jagat"}</span>
        </span>
        {onClose && (
          <button type="button" onClick={onClose} aria-label="Close" className="relative flex h-8 w-8 items-center justify-center rounded-full bg-white/15 text-white transition hover:bg-white/25">
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      <div className="-mt-14 flex w-full flex-col items-center gap-3 px-6 pb-6">
        <span className="relative rounded-full bg-white p-1 shadow-[0_10px_24px_rgba(62,24,21,0.18)]">
          <Avatar name={card.name} photoUrl={card.photoUrl} size={104} />
          {card.verified && (
            <span title="Verified" className="absolute bottom-1 right-1 flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-[#1e7b3a] text-white">
              <ShieldCheck className="h-4 w-4" aria-hidden />
            </span>
          )}
        </span>
        <h2 translate="no" className="notranslate font-serif text-[26px] font-bold leading-tight text-[#3e1815]">
          {card.name}
        </h2>
        {card.badges.length > 0 && (
          <div className="flex flex-wrap justify-center gap-1.5">
            {card.badges.map((b, i) => (
              <span key={b} className={cn("flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold text-white", i === 0 ? (/volunteer/i.test(b) ? "bg-[#1e7b3a]" : "bg-primary") : "bg-[#9a7a52]")}>
                {i === 0 && <BadgeCheck className="h-3.5 w-3.5" aria-hidden />}
                {b}
              </span>
            ))}
          </div>
        )}
        {card.bio && <p className="text-[14px] italic leading-relaxed text-[#595656]">&ldquo;{card.bio}&rdquo;</p>}

        {/* the details */}
        <div className="flex w-full flex-col gap-2 rounded-2xl bg-cream/70 px-4 py-3.5 text-left text-sm text-[#4b3b36]">
          {(card.location || card.place) && (
            <Row icon={MapPin}>
              <span translate="no" className="notranslate">
                {[card.location, card.place].filter(Boolean).join(" · ")}
              </span>
            </Row>
          )}
          {card.contact?.phone && (
            <Row icon={Phone} href={`tel:+${india(card.contact.phone)}`}>
              <span translate="no" className="notranslate">{`+91 ${digits(card.contact.phone).slice(-10).replace(/(\d{5})(\d{5})/, "$1 $2")}`}</span>
            </Row>
          )}
          {card.contact?.email && (
            <Row icon={Mail} href={`mailto:${card.contact.email}`}>
              <span translate="no" className="notranslate">{card.contact.email}</span>
            </Row>
          )}
          {card.memberId && (
            <Row icon={CreditCard}>
              <span translate="no" className="notranslate">{card.memberId}</span>
            </Row>
          )}
          {card.since && <Row icon={CalendarDays}>{`With us since ${sinceText(card.since)}`}</Row>}
        </div>

        {/* ways to reach them */}
        {card.contact && (
          <div className="grid w-full grid-cols-3 gap-2">
            <a href={`tel:+${india(card.contact.phone)}`} className="flex flex-col items-center gap-1 rounded-xl border border-[#e8d7bf] py-2.5 text-[11px] font-bold text-[#6b1f1f] transition hover:border-primary">
              <Phone className="h-4 w-4" aria-hidden /> {"Call"}
            </a>
            <a href={`https://wa.me/${india(card.contact.phone)}`} target="_blank" rel="noopener noreferrer" className="flex flex-col items-center gap-1 rounded-xl border border-[#e8d7bf] py-2.5 text-[11px] font-bold text-[#1e7b3a] transition hover:border-[#1e7b3a]">
              <MessageCircle className="h-4 w-4" aria-hidden /> {"WhatsApp"}
            </a>
            <button type="button" onClick={() => saveContact(card, cardUrl)} className="flex flex-col items-center gap-1 rounded-xl border border-[#e8d7bf] py-2.5 text-[11px] font-bold text-[#6b1f1f] transition hover:border-primary">
              <UserPlus className="h-4 w-4" aria-hidden /> {"Save contact"}
            </button>
          </div>
        )}

        {/* their links */}
        {links.length > 0 && (
          <div className="flex w-full flex-wrap justify-center gap-2">
            {links.map((p) => (
              <a
                key={p.key}
                href={p.href}
                target="_blank"
                rel="noopener noreferrer nofollow"
                title={p.label}
                className="flex items-center gap-2 rounded-full border border-[#e8d7bf] py-1 pl-1 pr-3 text-xs font-semibold text-[#3e1815] transition hover:border-primary"
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-full text-white" style={{ background: p.colour }}>
                  <p.icon size={14} />
                </span>
                <span translate="no" className="notranslate max-w-[110px] truncate">
                  {handleOf(p, p.href) || p.label}
                </span>
              </a>
            ))}
          </div>
        )}

        {/* the QR code: scanning it opens the registration with their code filled in */}
        {join && (
          <div className="flex w-full items-center gap-4 rounded-2xl border border-[#f0e3cc] bg-[#fffaf2] p-3 text-left">
            {qr ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={qr} alt={`QR code to join with ${card.name}'s code`} className="h-24 w-24 shrink-0 rounded-xl border border-[#f0e3cc] bg-white p-1" />
            ) : (
              <span className="h-24 w-24 shrink-0 animate-pulse rounded-xl bg-[#f4ece2]" />
            )}
            <span className="flex min-w-0 flex-col gap-1.5">
              <span className="text-sm font-bold text-[#3e1815]">{"Scan to join with my code"}</span>
              <button
                type="button"
                onClick={() =>
                  navigator.clipboard
                    ?.writeText(card.referralCode!)
                    .then(() => {
                      setCopied(true);
                      setTimeout(() => setCopied(false), 1800);
                    })
                    .catch(() => undefined)
                }
                className="flex w-fit items-center gap-1.5 rounded-lg bg-white px-2.5 py-1 font-mono text-sm font-bold tracking-[0.14em] text-[#6b1f1f] ring-1 ring-[#e8d7bf] hover:ring-primary"
                title="Copy code"
              >
                <span translate="no" className="notranslate">{card.referralCode}</span>
                {copied ? <Check className="h-3.5 w-3.5 text-[#1e7b3a]" aria-hidden /> : <Copy className="h-3.5 w-3.5" aria-hidden />}
              </button>
              <Link href={`/signup?ref=${encodeURIComponent(card.referralCode!)}`} className="text-xs font-bold text-primary hover:underline">
                {"Join Shyam Jagat Foundation →"}
              </Link>
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
