"use client";

import { useEffect } from "react";
import Link from "next/link";
import ContactCard from "@/components/card/ContactCard";
import type { SocialLinks } from "@/lib/api";
import type { TeamMemberCard } from "@/lib/teams";

/**
 * A team member, opened from the directory: their full contact card (the same anyone sees from a place's "Members in"
 * list: photo, verified tick, where they live, since when, what they wrote, their links, their phone number for someone
 * signed in) with their designation and the place they serve first.
 */
export default function MemberProfile({ member, place, onClose }: { member: TeamMemberCard; place: string; onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  const p = member.person ?? null;
  const badges = [member.designation, ...(p?.kind === "Volunteer" ? [p.kind] : []), ...[...(p?.tags ?? []), ...member.tags].slice(0, 2)];
  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center overflow-y-auto bg-black/50 p-4" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={member.name} onClick={(e) => e.stopPropagation()} className="my-auto flex w-full flex-col items-center gap-3">
        <ContactCard
          onClose={onClose}
          card={{
            name: member.name,
            photoUrl: member.photoUrl,
            badges,
            verified: p?.verified ?? false,
            phone: p?.phone ?? null,
            // where they live, unless it is the same place they serve (shown next to it)
            location: p?.city && place.toLowerCase().includes(p.city.toLowerCase()) ? null : (p?.location ?? p?.city ?? null),
            // where they serve: "Himachal Pradesh / Shimla"
            place,
            since: p?.joined ?? member.since,
            // what they wrote for the team card, else what is on their profile
            bio: member.bio ?? p?.about ?? null,
            links: (p?.links ?? undefined) as SocialLinks | undefined,
            referralCode: p?.referralCode ?? null,
            rank: p?.rank ?? null,
          }}
        />
        {p?.cardCode && (
          <Link href={`/card/${p.cardCode}`} className="rounded-full bg-white/95 px-5 py-2 text-sm font-bold text-[#6b1f1f] shadow-lg transition hover:bg-white">
            {"Open their digital card →"}
          </Link>
        )}
      </div>
    </div>
  );
}
