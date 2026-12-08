"use client";

import { useEffect, useState } from "react";
import { BadgeCheck, CalendarDays, Loader2, MapPin, Search, X } from "lucide-react";
import { Avatar } from "@/components/team/MemberCard";
import { asWritten } from "@/lib/events";
import { teamsApi, type PlacePerson, type TeamBody } from "@/lib/teams";

const PAGE = 60;
const since = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { month: "long", year: "numeric" });

/** A small card: photo, name, town, and member or volunteer. Opens the short profile. */
function PersonChip({ person, onOpen }: { person: PlacePerson; onOpen: () => void }) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className="group flex min-w-0 items-center gap-3 rounded-2xl border border-[rgba(212,175,55,0.3)] bg-white p-3 text-left shadow-[0_6px_16px_rgba(107,31,31,0.04)] transition hover:-translate-y-0.5 hover:border-primary hover:shadow-[0_10px_22px_rgba(107,31,31,0.1)]"
    >
      <Avatar name={person.name} photoUrl={person.photoUrl} size={44} />
      <span className="min-w-0 flex-1">
        <span translate="no" className="notranslate block truncate text-sm font-bold text-[#3e1815] group-hover:text-primary">
          {person.name}
        </span>
        <span className="block truncate text-xs text-[#8c8c8c]">{person.city ?? person.place ?? ""}</span>
        <span
          className={`mt-1 inline-block rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${person.isMember ? "bg-[#fff1dc] text-[#c2570c]" : "bg-[#eef6ef] text-[#1e7b3a]"}`}
        >
          {person.isMember ? "Member" : "Volunteer"}
        </span>
      </span>
    </button>
  );
}

/** The short profile: only what anyone may see (no address, phone or email). */
function PersonCard({ person, onClose }: { person: PlacePerson; onClose: () => void }) {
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
        aria-label={person.name}
        onClick={(e) => e.stopPropagation()}
        className="relative flex w-full max-w-sm flex-col items-center gap-3 overflow-hidden rounded-3xl bg-white px-7 pb-7 pt-10 text-center shadow-2xl"
      >
        <span aria-hidden className="absolute inset-x-0 top-0 h-20 bg-gradient-to-br from-[#6b1f1f] to-[#a8410d]" />
        <button type="button" onClick={onClose} aria-label="Close" className="absolute right-4 top-4 z-10 text-white/80 hover:text-white">
          <X className="h-5 w-5" />
        </button>
        <span className="relative rounded-full bg-white p-1">
          <Avatar name={person.name} photoUrl={person.photoUrl} size={96} />
        </span>
        <h2 translate="no" className="notranslate font-serif text-2xl font-bold text-[#3e1815]">
          {person.name}
        </h2>
        <span className={`flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold ${person.isMember ? "bg-primary text-white" : "bg-[#1e7b3a] text-white"}`}>
          <BadgeCheck className="h-3.5 w-3.5" aria-hidden />
          {person.isMember ? "Member" : "Volunteer"}
        </span>
        <div className="flex w-full flex-col gap-2 rounded-2xl bg-cream/70 px-4 py-3 text-left text-sm text-[#595656]">
          {(person.city || person.place) && (
            <p className="flex items-start gap-2">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#c2570c]" aria-hidden />
              <span translate="no" className="notranslate">
                {[person.city, person.place].filter(Boolean).join(" · ")}
              </span>
            </p>
          )}
          <p className="flex items-start gap-2">
            <CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-[#c2570c]" aria-hidden />
            {`With us since ${since(person.since)}`}
          </p>
        </div>
        {person.bio && (
          <p translate={asWritten(person.bio).translate} className={`${asWritten(person.bio).className} text-[15px] leading-relaxed text-[#595656]`}>
            {person.bio}
          </p>
        )}
      </div>
    </div>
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
          {"Members in "}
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
