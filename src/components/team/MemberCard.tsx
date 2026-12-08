"use client";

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
