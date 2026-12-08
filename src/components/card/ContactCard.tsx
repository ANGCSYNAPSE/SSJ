"use client";

import { useState } from "react";
import Link from "next/link";
import { BadgeCheck, CalendarDays, Check, Copy, CreditCard, Mail, MapPin, MessageCircle, Phone, UserPlus, X } from "lucide-react";
import { Avatar } from "@/components/team/MemberCard";
import { filledLinks, handleOf } from "@/components/profile/socialLinks";
import type { SocialLinks } from "@/lib/api";
import { referralStore } from "@/lib/referral";
import { metalOf, type Rank } from "@/lib/ranks";
import RankMedal, { RankChip, rankRing } from "@/components/ranks/RankMedal";
import { cn } from "@/lib/utils";
import { useAuth } from "@/components/auth/AuthProvider";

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
  /** Their referral rank: the card takes on its metal (frame, photo ring) and wears its medal. */
  rank?: Rank | null;
}

const sinceText = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { month: "long", year: "numeric" });
const digits = (phone: string) => phone.replace(/\D/g, "");
const india = (phone: string) => (digits(phone).length === 10 ? `91${digits(phone)}` : digits(phone));
/** The registration page, with their code filled in. */
export const joinPath = (code: string) => `/signup?register=user&ref=${encodeURIComponent(code)}`;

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
 * phone and email when they chose to show them, their links, and a button to join with their referral code filled in. `onClose` makes it a dialog's content; `cardUrl` is their shared card, for "save contact".
 */
export default function ContactCard({ card, onClose, cardUrl, className }: { card: ContactCardData; onClose?: () => void; cardUrl?: string; className?: string }) {
  const links = filledLinks(card.links);
  const [copied, setCopied] = useState(false);
  const metal = metalOf(card.rank?.tier);
  const ring = rankRing(card.rank);
  // someone already signed in is already with us: no invitation to join
  const { user, loading } = useAuth();
  const invite = !loading && !user;

  return (
    <div
      className={cn("relative flex w-full max-w-[400px] flex-col items-center overflow-hidden rounded-[28px] bg-white text-center shadow-2xl", className)}
      // a ranked card wears its metal as a frame
      style={metal ? { boxShadow: `0 0 0 3px ${metal.mid}, 0 0 0 5px ${metal.hi}66, 0 25px 50px -12px rgba(0,0,0,0.3)` } : undefined}
    >
      {/* the band: maroon with a fine gold pattern, and the logo alone in its middle */}
      <div className="relative flex h-[158px] w-full justify-center bg-gradient-to-br from-[#5a1414] via-[#7d2412] to-[#b5470d] pt-2">
        <span aria-hidden className="absolute inset-0 opacity-[0.14] [background-image:radial-gradient(circle_at_1px_1px,#ffd66b_1px,transparent_0)] [background-size:16px_16px]" />
        <span aria-hidden className="absolute inset-x-10 bottom-0 h-px bg-gradient-to-r from-transparent via-[#ffd66b]/60 to-transparent" style={metal ? { backgroundImage: `linear-gradient(to right, transparent, ${metal.hi}, transparent)` } : undefined} />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/brand/logo-footer.svg" alt="Shyam Jagat Foundation" className="relative h-[92px] w-auto object-contain drop-shadow-[0_2px_6px_rgba(0,0,0,0.25)]" />
        {onClose && (
          <button type="button" onClick={onClose} aria-label="Close" className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full bg-white/15 text-white transition hover:bg-white/25">
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      <div className="-mt-12 flex w-full flex-col items-center gap-3 px-6 pb-6">
        <span className="relative rounded-full bg-white p-1 shadow-[0_10px_24px_rgba(62,24,21,0.18)]" style={ring ? { background: ring, padding: 5 } : undefined}>
          <span className="block rounded-full bg-white">
            <Avatar name={card.name} photoUrl={card.photoUrl} size={96} />
          </span>
          {/* the rank's medal, pinned to the photo */}
          {card.rank && (
            <span className="absolute -bottom-4 -left-4" title={card.rank.name}>
              <RankMedal rank={card.rank} size={40} />
            </span>
          )}
        </span>
        <h2 className="flex items-center justify-center gap-1.5 font-serif text-[26px] font-bold leading-tight text-[#3e1815]">
          <span translate="no" className="notranslate">
            {card.name}
          </span>
          {card.verified && <VerifiedTick className="h-[22px] w-[22px]" />}
        </h2>
        {(card.badges.length > 0 || card.rank) && (
          <div className="flex flex-wrap items-center justify-center gap-1.5">
            {card.rank && <RankChip rank={card.rank} className="py-1" />}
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

        {/* join with their code: the registration opens with it filled in */}
        {card.referralCode && invite && (
          <div className="flex w-full flex-col gap-3 rounded-2xl border border-[#f0dcc0] bg-gradient-to-br from-[#fffaf2] to-[#fff1dc] p-4">
            <div className="flex items-center justify-between gap-3">
              <span className="text-left">
                <span className="block text-[11px] font-bold uppercase tracking-[0.14em] text-[#9a7a52]">{"Referral code"}</span>
                <span className="block text-xs text-[#6b6b6b]">{`Join with ${card.name.split(/\s+/)[0]}'s code`}</span>
              </span>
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
                className="flex shrink-0 items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 font-mono text-sm font-bold tracking-[0.12em] text-[#6b1f1f] ring-1 ring-[#e8d7bf] transition hover:ring-primary"
                title="Copy code"
              >
                <span translate="no" className="notranslate">{card.referralCode}</span>
                {copied ? <Check className="h-3.5 w-3.5 text-[#1e7b3a]" aria-hidden /> : <Copy className="h-3.5 w-3.5" aria-hidden />}
              </button>
            </div>
            <Link
              href={joinPath(card.referralCode)}
              onClick={() => referralStore.set(card.referralCode!)}
              className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#e47105] to-[#f08a1c] py-3 text-sm font-bold text-white shadow-[0_8px_18px_rgba(228,113,5,0.3)] transition hover:brightness-105"
            >
              <UserPlus className="h-4 w-4" aria-hidden />
              {"Join Shyam Jagat Foundation"}
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}

/** The small green tick after a verified person's name. */
export function VerifiedTick({ className }: { className?: string }) {
  return (
    <span title="Verified profile" className={cn("inline-flex shrink-0 text-[#1e9e55]", className)}>
      <BadgeCheck className="h-full w-full fill-[#1e9e55] text-white" aria-label="Verified profile" />
    </span>
  );
}
