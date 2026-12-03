"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import EventView from "@/components/events/EventView";
import ObservanceView from "@/components/events/ObservanceView";
import { useEvents, type SiteEvent } from "@/lib/events";
import { eventsApi } from "@/lib/api";
import { getObservanceBySlug } from "@/lib/data/observances";

/** An event published from the admin panel, or one of the year-round observances. */
export default function EventDetailPage({ params }: { params: { slug: string } }) {
  const { events, state, retry } = useEvents();
  const listed = events.find((e) => e.slug === params.slug || e.id === params.slug);
  // not in the list: a cancelled event keeps its page for those who joined it
  const [direct, setDirect] = useState<SiteEvent | null | undefined>(undefined);
  useEffect(() => {
    if (state !== "ready" || listed || getObservanceBySlug(params.slug)) return;
    let cancelled = false;
    eventsApi
      .detail<SiteEvent>(params.slug)
      .then((found) => !cancelled && setDirect(found.event))
      .catch(() => !cancelled && setDirect(null));
    return () => {
      cancelled = true;
    };
  }, [state, listed, params.slug]);
  const event = listed ?? direct;
  if (event) return <EventView event={event} others={events.filter((e) => e.id !== event.id)} />;

  const observance = getObservanceBySlug(params.slug);
  if (observance && state !== "loading") return <ObservanceView event={observance} />;

  if (state === "loading" || (state === "ready" && direct === undefined && !observance)) {
    return (
      <div role="status" className="flex h-[400px] items-center justify-center text-[#8c8c8c]">
        Loading event…
      </div>
    );
  }

  return (
    <div className="flex min-h-[400px] flex-col items-center justify-center gap-5 px-6 text-center">
      <h1 className="font-serif text-3xl font-bold text-[#3e1815]">
        {state === "error" ? "The event could not be loaded" : "This event was not found"}
      </h1>
      <p className="max-w-[480px] text-sm text-[#595656]">
        {state === "error" ? "Please check your connection and try again." : "It may have been removed, or the link may be wrong."}
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        {state === "error" && (
          <button type="button" onClick={retry} className="rounded-lg bg-primary px-6 py-3 text-sm font-bold text-white">
            Try again
          </button>
        )}
        <Link href="/events" className="rounded-lg border border-primary px-6 py-3 text-sm font-bold text-primary">
          See all events
        </Link>
      </div>
    </div>
  );
}
