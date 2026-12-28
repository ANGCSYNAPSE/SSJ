"use client";

import { siteImage } from "@/lib/siteImage";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Award, CalendarDays, Loader2, MapPin, Star } from "lucide-react";
import { ApiError, eventsApi, type MyEvent } from "@/lib/api";
import { eventDate, mediaUrl } from "@/lib/events";
import { cn } from "@/lib/utils";

const ROLE: Record<MyEvent["role"], string> = { attendee: "Attendee", volunteer: "Volunteer", artist: "Artist" };

/** Where the person stands, in a word: the event's phase matters once their place is confirmed. */
function standing(item: MyEvent): { label: string; tone: string } {
  if (item.phase === "cancelled" || item.status === "cancelled") return { label: "Event cancelled", tone: "bg-[#fdf0ef] text-[#8b1d12]" };
  switch (item.registrationStatus) {
    case "pending":
      return { label: "Waiting for confirmation", tone: "bg-amber-100 text-amber-800" };
    case "rejected":
      return { label: "Not confirmed", tone: "bg-[#f1f1f1] text-[#6b6b6b]" };
    case "cancelled":
      return { label: item.cancelledBy === "admin" ? "Cancelled by the team" : "You cancelled", tone: "bg-[#f1f1f1] text-[#6b6b6b]" };
    default:
      if (item.phase === "ended") {
        if (item.attendance === "present") return { label: "Attended", tone: "bg-emerald-100 text-emerald-800" };
        if (item.attendance === "absent") return { label: "Marked absent", tone: "bg-[#f1f1f1] text-[#6b6b6b]" };
        return { label: "Completed", tone: "bg-emerald-100 text-emerald-800" };
      }
      return { label: item.phase === "live" ? "Ongoing" : "Confirmed", tone: "bg-emerald-100 text-emerald-800" };
  }
}

/**
 * "My events": every event the person joined (only those), with their part and status, a review to write once it is over,
 * and a link to each certificate (all certificates are listed under "Card & certificates").
 */
/**
 * The lists of the brief (2.3), each a different view of the same registrations. Only events the person actually
 * registered for are ever shown.
 */
const active = (e: MyEvent) => e.registrationStatus === "pending" || e.registrationStatus === "approved";
const over = (e: MyEvent) => e.phase === "ended";
const eventCancelled = (e: MyEvent) => e.phase === "cancelled" || e.status === "cancelled";
const LISTS = [
  // everything first, then each kind
  { key: "all", label: "All", test: () => true },
  { key: "upcoming", label: "Upcoming", test: (e: MyEvent) => e.phase === "upcoming" && active(e) && !eventCancelled(e) },
  { key: "live", label: "Live now", test: (e: MyEvent) => e.phase === "live" && active(e) && !eventCancelled(e) },
  { key: "registered", label: "Registered", test: (e: MyEvent) => active(e) && !over(e) && !eventCancelled(e) },
  { key: "awaiting", label: "Awaiting approval", test: (e: MyEvent) => e.registrationStatus === "pending" && !over(e) && !eventCancelled(e) },
  { key: "approved", label: "Approved", test: (e: MyEvent) => e.registrationStatus === "approved" && !over(e) && !eventCancelled(e) },
  { key: "cancelled", label: "Cancelled", test: (e: MyEvent) => !active(e) || eventCancelled(e) },
  { key: "completed", label: "Completed", test: (e: MyEvent) => over(e) && e.registrationStatus === "approved" && e.attendance !== "absent" },
  // joined, but the event ended without them taking part: never approved, or marked absent
  { key: "expired", label: "Expired", test: (e: MyEvent) => over(e) && (e.registrationStatus === "pending" || (e.registrationStatus === "approved" && e.attendance === "absent")) },
] as const;
type ListKey = (typeof LISTS)[number]["key"];

export default function MyEvents() {
  const [events, setEvents] = useState<MyEvent[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<ListKey>("all");

  const load = useCallback(() => {
    setError(null);
    eventsApi
      .mine()
      .then((mine) => {
        setEvents(mine);
      })
      .catch((err) => setError(err instanceof ApiError ? err.message : "Could not load your events."));
  }, []);

  useEffect(load, [load]);

  if (error) {
    return (
      <section className="flex flex-col items-start gap-3 rounded-2xl border border-pf-d4af37/30 bg-white p-6">
        <p className="text-sm text-[#8b1d12]">{error}</p>
        <button type="button" onClick={load} className="rounded-lg border border-pf-e87722 px-4 py-2 text-sm font-bold text-pf-e87722">
          {"Try again"}
        </button>
      </section>
    );
  }

  if (!events) {
    return (
      <section role="status" className="flex items-center gap-2 rounded-2xl border border-pf-d4af37/30 bg-white p-6 text-sm text-[#8c8c8c]">
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
        {"Loading your events…"}
      </section>
    );
  }

  const list = LISTS.find((l) => l.key === filter) ?? LISTS[LISTS.length - 1];
  const shown = events.filter(list.test);

  return (
    <>
      <section className="flex flex-col gap-5 rounded-2xl border border-pf-d4af37/30 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-serif text-2xl font-bold text-pf-6b1f1f">{"My events"}</h2>
            <p className="text-sm text-[#6b6b6b]">{"The events you joined, and how each went."}</p>
          </div>
          <select aria-label="Filter my events" value={filter} onChange={(event) => setFilter(event.target.value as ListKey)} className="min-h-11 w-full rounded-xl border border-pf-d4af37/40 bg-[#fff8ec] px-3 text-sm font-semibold text-pf-6b1f1f sm:hidden">
            {LISTS.map(({ key, label, test }) => <option key={key} value={key}>{label} ({events.filter(test).length})</option>)}
          </select>
          <div className="hidden flex-wrap gap-1 rounded-2xl bg-pf-fdf6ec p-1 sm:flex">
            {LISTS.map(({ key, label, test }) => {
              const count = events.filter(test).length;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setFilter(key)}
                  aria-pressed={filter === key}
                  className={cn("rounded-full px-3 py-1 text-xs font-bold", filter === key ? "bg-pf-e87722 text-white" : "text-pf-3e1815", !count && filter !== key && "opacity-50")}
                >
                  {label}
                  <span translate="no" className="notranslate ml-1 opacity-80">
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {shown.length === 0 ? (
          <div className="flex flex-col items-start gap-3 rounded-xl bg-pf-fdf6ec p-5">
            <p className="text-sm text-[#595656]">{events.length ? "Nothing here." : "You have not joined any event yet."}</p>
            <Link href="/events" className="text-sm font-bold text-pf-e87722 hover:underline">
              {"See upcoming events"}
            </Link>
          </div>
        ) : (
          <ul className="flex flex-col gap-3">
            {shown.map((item) => {
              const state = standing(item);
              const href = `/events/${item.slug || item.id}`;
              const reviewable =
                item.phase === "ended" && item.reviewsEnabled !== false && item.registrationStatus === "approved" && item.attendance !== "absent" && !item.reviewStatus;
              return (
                <li key={item.registrationId} className="flex gap-4 rounded-xl border border-pf-d4af37/25 p-3 sm:p-4">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.image ? mediaUrl(item.image) : siteImage("/images/events/hero.png")}
                    alt=""
                    className="h-20 w-20 shrink-0 rounded-lg object-cover sm:h-24 sm:w-24"
                  />
                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <Link href={href} className="truncate font-serif text-lg font-bold text-pf-3e1815 hover:text-pf-e87722">
                      {item.title}
                    </Link>
                    <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#6b6b6b]">
                      <span className="flex items-center gap-1">
                        <CalendarDays className="h-3.5 w-3.5" aria-hidden />
                        {eventDate(item.startDate)}
                      </span>
                      <span className="flex min-w-0 items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden />
                        <span className="truncate">{item.location}</span>
                      </span>
                    </p>
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <span className="rounded-full bg-pf-fdf6ec px-2.5 py-0.5 text-[11px] font-bold text-pf-3e1815">{ROLE[item.role]}</span>
                      <span className={cn("rounded-full px-2.5 py-0.5 text-[11px] font-bold", state.tone)}>{state.label}</span>
                      {item.certificateNumber && (
                        <Link
                          href={`/certificates/${item.certificateNumber}`}
                          className="flex items-center gap-1 rounded-full bg-pf-fff4d6 px-2.5 py-0.5 text-[11px] font-bold text-pf-8a6100"
                        >
                          <Award className="h-3 w-3" aria-hidden />
                          {"Certificate"}
                        </Link>
                      )}
                      {reviewable && (
                        <Link href={href} className="flex items-center gap-1 text-[11px] font-bold text-pf-e87722 hover:underline">
                          <Star className="h-3 w-3" aria-hidden />
                          {"Write a review"}
                        </Link>
                      )}
                      {item.reviewStatus === "pending" && <span className="text-[11px] text-[#8c8c8c]">{"Review sent"}</span>}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

    </>
  );
}
