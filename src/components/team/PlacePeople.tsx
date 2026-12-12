"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { ArrowRightLeft, Loader2, Search } from "lucide-react";
import ContactCard, { VerifiedTick } from "@/components/card/ContactCard";
import RankMedal from "@/components/ranks/RankMedal";
import { Avatar } from "@/components/team/MemberCard";
import { asWritten } from "@/lib/events";
import type { SocialLinks } from "@/lib/api";
import { teamsApi, type PlacePerson, type TeamBody } from "@/lib/teams";

const PAGE = 60;

/** Everyone is a Devotee, so only a Volunteer gets a badge. */
const kindOf = (p: PlacePerson) => p.kind ?? (p.isVolunteer ? "Volunteer" : "Devotee");
const KIND_STYLE: Record<string, string> = {
  Volunteer: "bg-[#eef6ef] text-[#1e7b3a]",
  Devotee: "bg-[#f6ece0] text-[#8a5a2b]",
};

/** A small card: photo, name, town, and devotee or volunteer. Opens the short profile. */
function PersonChip({ person, onOpen }: { person: PlacePerson; onOpen: () => void }) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className="group flex min-w-0 items-center gap-3 rounded-2xl border border-[rgba(212,175,55,0.3)] bg-white p-3 text-left shadow-[0_6px_16px_rgba(107,31,31,0.04)] transition hover:-translate-y-0.5 hover:border-primary hover:shadow-[0_10px_22px_rgba(107,31,31,0.1)]"
    >
      <span className="relative shrink-0">
        <Avatar name={person.name} photoUrl={person.photoUrl} size={44} />
        {person.rank && (
          <span className="absolute -bottom-1.5 -right-1.5" title={person.rank.name}>
            <RankMedal rank={person.rank} size={20} ribbons={false} />
          </span>
        )}
        {/* moved to serve in another place: a small transfer mark */}
        {person.movedTo && (
          <span className="absolute -left-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-[#1d6fb8] text-white ring-2 ring-white" title={`Now serving: ${person.movedTo}`}>
            <ArrowRightLeft className="h-3 w-3" strokeWidth={2.75} aria-hidden />
          </span>
        )}
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex min-w-0 items-center gap-1">
          <span translate="no" className="notranslate truncate text-sm font-bold text-[#3e1815] group-hover:text-primary">
            {person.name}
          </span>
          {person.verified && <VerifiedTick className="h-4 w-4" />}
        </span>
        <span className="block truncate text-xs text-[#8c8c8c]">{person.city ?? person.place ?? ""}</span>
        {person.movedTo && <span className="block truncate text-[11px] font-semibold text-[#1d6fb8]">{`Now serving: ${person.movedTo}`}</span>}
        {(kindOf(person) === "Volunteer" || Boolean(person.tags?.length)) && (
          <span className="mt-1 flex flex-wrap gap-1">
            {kindOf(person) === "Volunteer" && (
              <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${KIND_STYLE.Volunteer}`}>{"Volunteer"}</span>
            )}
            {person.tags?.map((t) => (
              <span key={t} className="rounded-full bg-[#fdf1dc] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#b45309]">
                {t}
              </span>
            ))}
          </span>
        )}
      </span>
    </button>
  );
}

/** The short profile, as a dialog: only what anyone may see (no address or email; a phone number only if they chose to show it), their links and their QR code. */
export function PersonCard({ person, onClose }: { person: PlacePerson; onClose: () => void }) {
  // the whole card always fits the screen: on a short screen it is drawn a little smaller, never scrolled
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const fit = () => setScale(Math.min(1, (window.innerHeight - 24) / el.offsetHeight, (window.innerWidth - 16) / el.offsetWidth));
    fit();
    const watch = new ResizeObserver(fit);
    watch.observe(el);
    window.addEventListener("resize", fit);
    return () => {
      watch.disconnect();
      window.removeEventListener("resize", fit);
    };
  }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    // the page behind stays still while the card is open
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [onClose]);
  if (typeof document === "undefined") return null;
  // drawn on the page itself, not inside the box that opened it (a box with a transform or blur would clip it)
  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-hidden bg-black/55 backdrop-blur-sm" onClick={onClose}>
      <div ref={box} role="dialog" aria-modal="true" aria-label={person.name} onClick={(e) => e.stopPropagation()} style={{ transform: `scale(${scale})` }} className="flex w-full max-w-[100vw] shrink-0 flex-col items-center gap-3 px-4">
        <ContactCard
          onClose={onClose}
          card={{
            name: person.name,
            photoUrl: person.photoUrl,
            badges: [...(kindOf(person) === "Volunteer" ? ["Volunteer"] : []), ...(person.tags ?? [])],
            verified: person.verified,
            phone: person.phone ?? null,
            location: person.city,
            place: person.place,
            since: person.since,
            bio: person.bio,
            links: person.links as SocialLinks | undefined,
            referralCode: person.referralCode ?? null,
            rank: person.rank ?? null,
          }}
        />
        {person.cardCode && (
          <Link href={`/card/${person.cardCode}`} className="rounded-full bg-white/95 px-5 py-2 text-sm font-bold text-[#6b1f1f] shadow-lg transition hover:bg-white">
            {"Open their digital card →"}
          </Link>
        )}
      </div>
    </div>,
    document.body,
  );
}

/**
 * Everyone who lives in this place or anywhere below it, from the address in their profile: small cards, each opening a short
 * profile. Shown only when the server can say (an older one has no such list) and only in the National Team.
 */
export default function PlacePeople({ body, total }: { body: TeamBody; total: number }) {
  const [people, setPeople] = useState<PlacePerson[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState("");
  const [more, setMore] = useState(false);
  const [open, setOpen] = useState<PlacePerson | null>(null);

  useEffect(() => {
    let cancelled = false;
    setPeople(null);
    const wait = setTimeout(
      () =>
        teamsApi
          .people(body.id, { q: query.trim() })
          .then((rows) => {
            if (cancelled) return;
            setPeople(rows);
            setMore(rows.length === PAGE);
            setFailed(false);
          })
          .catch(() => !cancelled && setFailed(true)),
      query ? 300 : 0,
    );
    return () => {
      cancelled = true;
      clearTimeout(wait);
    };
  }, [body.id, query]);

  if (failed || body.team !== "national") return null;
  const name = asWritten(body.name);

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h2 className="font-serif text-2xl font-bold text-[#3e1815]">
          {"Devotees in "}
          <span translate={name.translate} className={name.className}>
            {body.name}
          </span>
        </h2>
        <p className="text-xs text-[#8c8c8c]">
          {total === 1 ? "1 person lives here" : `${total.toLocaleString("en-IN")} people live here`}
          {" · from the address in their profile"}
        </p>
      </div>
      {total > 8 && (
        <label className="flex items-center gap-2 rounded-xl border border-[#e8d7bf] bg-white px-4 py-2.5">
          <Search className="h-4 w-4 text-[#9a7a52]" aria-hidden />
          <input value={query} onChange={(e) => setQuery(e.target.value.slice(0, 80))} placeholder="Search name or town" className="w-full bg-transparent text-sm focus:outline-none" />
        </label>
      )}
      {!people ? (
        <p className="flex items-center gap-2 text-sm text-[#8c8c8c]">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> {"Loading…"}
        </p>
      ) : people.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#d4af37]/50 bg-white px-6 py-8 text-center">
          <p className="text-sm text-[#6b6b6b]">{query ? "Nobody matches this search." : "Nobody from here has joined yet."}</p>
        </div>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {people.map((p) => (
              <PersonChip key={p.id} person={p} onOpen={() => setOpen(p)} />
            ))}
          </div>
          {more && (
            <button
              type="button"
              onClick={() =>
                teamsApi.people(body.id, { q: query.trim(), offset: people.length }).then((rows) => {
                  setPeople((prev) => [...(prev ?? []), ...rows]);
                  setMore(rows.length === PAGE);
                })
              }
              className="w-fit rounded-lg border border-primary px-5 py-2.5 text-sm font-bold text-primary"
            >
              {"Show more"}
            </button>
          )}
        </>
      )}
      {open && <PersonCard person={open} onClose={() => setOpen(null)} />}
    </div>
  );
}
