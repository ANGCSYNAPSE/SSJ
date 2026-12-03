"use client";

import { useEffect } from "react";
import { X } from "lucide-react";
import { asWritten } from "@/lib/events";
import type { TeamMemberCard } from "@/lib/teams";

const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("");

export function Avatar({ name, photoUrl, size = 76 }: { name: string; photoUrl: string | null; size?: number }) {
  return photoUrl ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={photoUrl} alt="" style={{ width: size, height: size }} className="shrink-0 rounded-full object-cover ring-2 ring-[#f3dfc6]" />
  ) : (
    <span
      style={{ width: size, height: size, fontSize: size / 3 }}
      className="notranslate flex shrink-0 items-center justify-center rounded-full bg-[#f3dfc6] font-serif font-bold text-primary"
      translate="no"
    >
      {initials(name)}
    </span>
  );
}

/** One published member: name, photo, designation, place and tags. Never a phone number or email. */
export default function MemberCard({ member, place, onOpen }: { member: TeamMemberCard; place: string; onOpen: () => void }) {
  return (
    <article className="flex h-full flex-col items-start gap-3 rounded-2xl border border-[rgba(212,175,55,0.3)] bg-white p-5 shadow-[0_8px_20px_rgba(139,0,0,0.05)]">
      <Avatar name={member.name} photoUrl={member.photoUrl} />
      <h3 translate="no" className="notranslate font-serif text-lg font-bold leading-snug text-[#3e1815]">
        {member.name}
      </h3>
      <span className="rounded-full bg-primary px-3 py-1 text-xs font-bold text-white">{member.designation}</span>
      <p translate={asWritten(place).translate} className={`${asWritten(place).className} text-sm text-[#6b6b6b]`}>
        {place}
      </p>
      <div className="flex flex-wrap gap-1.5">
        <span className="rounded-full border border-[#e8d7bf] px-2.5 py-0.5 text-[11px] text-[#6b4f4f]">{`${member.bodyType} body`}</span>
        {member.tags.slice(0, 3).map((t) => (
          <span key={t} className="rounded-full border border-[#e8d7bf] px-2.5 py-0.5 text-[11px] text-[#6b4f4f]">
            {t}
          </span>
        ))}
      </div>
      <button
        type="button"
        onClick={onOpen}
        className="mt-auto w-full rounded-lg border border-primary py-2.5 text-sm font-bold text-primary transition hover:bg-cream"
      >
        {"View profile →"}
      </button>
    </article>
  );
}

/** The member's card, larger, with what they wrote about themselves. */
export function MemberProfile({ member, place, onClose }: { member: TeamMemberCard; place: string; onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={member.name}
        onClick={(e) => e.stopPropagation()}
        className="relative flex w-full max-w-md flex-col items-center gap-3 rounded-3xl bg-white p-7 text-center shadow-2xl"
      >
        <button type="button" onClick={onClose} aria-label="Close" className="absolute right-4 top-4 text-[#6b6b6b]">
          <X className="h-5 w-5" />
        </button>
        <Avatar name={member.name} photoUrl={member.photoUrl} size={110} />
        <h2 translate="no" className="notranslate font-serif text-2xl font-bold text-[#3e1815]">
          {member.name}
        </h2>
        <span className="rounded-full bg-primary px-3 py-1 text-xs font-bold text-white">{member.designation}</span>
        <p translate={asWritten(place).translate} className={`${asWritten(place).className} text-sm text-[#6b6b6b]`}>
          {place}
        </p>
        {member.bio && (
          <p translate={asWritten(member.bio).translate} className={`${asWritten(member.bio).className} text-[15px] leading-relaxed text-[#595656]`}>
            {member.bio}
          </p>
        )}
        {member.tags.length > 0 && (
          <div className="flex flex-wrap justify-center gap-1.5">
            {member.tags.map((t) => (
              <span key={t} className="rounded-full border border-[#e8d7bf] px-2.5 py-0.5 text-[11px] text-[#6b4f4f]">
                {t}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
