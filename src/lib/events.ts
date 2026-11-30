/**
 * Events published from the admin panel (GET /api/v1/events returns only published ones to the public).
 */
import { useEffect, useState } from "react";
import { API_URL } from "@/lib/api";

export type SiteEvent = {
  id: string;
  slug?: string | null;
  title: string;
  /** Rich text from the admin's editor (HTML). */
  description: string;
  image?: string | null;
  location: string;
  venueAddress?: string | null;
  startDate: string;
  endDate?: string | null;
  type: string;
  organizerName?: string | null;
  contactNumber?: string | null;
};

export type EventStatus = "upcoming" | "live" | "completed";

export const EVENT_STATUS_LABEL: Record<EventStatus, string> = {
  upcoming: "Upcoming",
  live: "Happening now",
  completed: "Completed",
};

/** Event times are shown in Indian time, whatever the visitor's own clock says. */
const TIME_ZONE = "Asia/Kolkata";
const FALLBACK_IMAGE = "/images/events/hero.png";

const part = (iso: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("en-IN", { timeZone: TIME_ZONE, ...options }).format(new Date(iso));

export const eventDay = (iso: string) => part(iso, { day: "numeric" });
export const eventMonth = (iso: string) => `${part(iso, { month: "short" })} ${part(iso, { year: "numeric" })}`;
export const eventDate = (iso: string) => part(iso, { day: "numeric", month: "short", year: "numeric" });
export const eventTime = (iso: string) => part(iso, { hour: "numeric", minute: "2-digit", hour12: true }).toUpperCase();

export function eventDateRange(event: SiteEvent): string {
  const start = `${eventDate(event.startDate)}, ${eventTime(event.startDate)}`;
  if (!event.endDate) return start;
  if (eventDate(event.startDate) === eventDate(event.endDate)) return `${start} to ${eventTime(event.endDate)}`;
  return `${start} to ${eventDate(event.endDate)}, ${eventTime(event.endDate)}`;
}

export function eventStatus(event: SiteEvent, now = Date.now()): EventStatus {
  if (now < new Date(event.startDate).getTime()) return "upcoming";
  if (event.endDate && now > new Date(event.endDate).getTime()) return "completed";
  return "live";
}

export const eventHref = (event: SiteEvent) => `/events/${event.slug || event.id}`;

export function eventImage(event: SiteEvent): string {
  if (!event.image) return FALLBACK_IMAGE;
  return event.image.startsWith("http") ? event.image : `${API_URL}${event.image}`;
}

/**
 * Props for text the admin typed in Hindi: the page translator reads the site as English and garbles Devanagari, so such text
 * is left as written.
 */
export function asWritten(text?: string | null): { translate?: "no"; className: string } {
  return /[\u0900-\u097F]/.test(text ?? "") ? { translate: "no", className: "notranslate" } : { className: "" };
}

/** The town the event is in: the first part of "Gurugram, Haryana". */
export const eventCity = (event: SiteEvent) => event.location.split(",")[0].trim();

/** Live and coming events first (soonest first); finished ones after (latest first). */
export function splitEvents(events: SiteEvent[]) {
  const time = (e: SiteEvent) => new Date(e.startDate).getTime();
  return {
    upcoming: events.filter((e) => eventStatus(e) !== "completed").sort((a, b) => time(a) - time(b)),
    past: events.filter((e) => eventStatus(e) === "completed").sort((a, b) => time(b) - time(a)),
  };
}

export async function fetchEvents(): Promise<SiteEvent[]> {
  const res = await fetch("/api/v1/events", { cache: "no-store" });
  if (!res.ok) throw new Error(`Events request failed (${res.status})`);
  const payload = await res.json();
  return Array.isArray(payload?.data) ? (payload.data as SiteEvent[]) : [];
}

export function useEvents() {
  const [events, setEvents] = useState<SiteEvent[]>([]);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setState("loading");
    fetchEvents()
      .then((items) => {
        if (cancelled) return;
        setEvents(items);
        setState("ready");
      })
      .catch(() => {
        if (!cancelled) setState("error");
      });
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  return { events, state, retry: () => setAttempt((n) => n + 1) };
}
