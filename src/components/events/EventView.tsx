"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { Calendar, MapPin, Share2, ShieldCheck, Tag } from "lucide-react";
import AdSlot from "@/components/ui/AdSlot";
import EventCard from "@/components/events/EventCard";
import EventExtras from "@/components/events/EventExtras";
import EventJoinCard from "@/components/events/EventJoinCard";
import { useEventDetail } from "@/lib/eventDetail";
import BackButton from "@/components/ui/BackButton";
import { telHref } from "@/lib/constants";
import { useContact } from "@/lib/useContact";
import { sanitizeHtml } from "@/lib/sanitizeHtml";
import {
  EVENT_STATUS_LABEL,
  asWritten,
  eventDateRange,
  eventImage,
  eventStatus,
  splitEvents,
  type SiteEvent,
} from "@/lib/events";

const descriptionClass =
  "flex min-w-0 flex-col gap-4 break-words text-[15px] leading-[1.7] text-[#595656] " +
  "[&_h1]:font-serif [&_h1]:text-2xl [&_h1]:font-bold [&_h1]:text-maroon " +
  "[&_h2]:font-serif [&_h2]:text-2xl [&_h2]:font-bold [&_h2]:text-maroon " +
  "[&_h3]:font-serif [&_h3]:text-xl [&_h3]:font-bold [&_h3]:text-maroon " +
  "[&_blockquote]:border-l-4 [&_blockquote]:border-primary [&_blockquote]:bg-[#fffbf3] [&_blockquote]:py-3 [&_blockquote]:pl-5 [&_blockquote]:italic " +
  "[&_a]:text-primary [&_a]:underline [&_strong]:font-semibold [&_em]:italic " +
  "[&_ul]:list-disc [&_ul]:pl-6 [&_ol]:list-decimal [&_ol]:pl-6 [&_img]:h-auto [&_img]:max-w-full [&_img]:rounded-2xl";

function InfoItem({ icon: Icon, label, value }: { icon: typeof Calendar; label: string; value: string }) {
  return (
    <div className="flex min-w-0 items-center gap-4">
      <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-cream">
        <Icon className="h-5 w-5 text-primary" aria-hidden />
      </span>
      <div className="flex min-w-0 flex-col gap-1">
        <p className="text-[11px] font-bold uppercase text-[#8c8c8c]">{label}</p>
        <p translate={asWritten(value).translate} className={`${asWritten(value).className} break-words text-[15px] font-semibold text-[#3e1815]`}>{value}</p>
      </div>
    </div>
  );
}

/** The contact field may hold several numbers: "7053700200, 7053700300". */
const phoneNumbers = (value?: string | null) =>
  (value ?? "")
    .split(/[,/|;]+/)
    .map((n) => n.trim())
    .filter(Boolean);

/** The page of an event published from the admin panel. */
export default function EventView({ event: listed, others }: { event: SiteEvent; others: SiteEvent[] }) {
  const contact = useContact();
  const slug = listed.slug || listed.id;
  const { detail, reload, signedIn } = useEventDetail(slug);
  // the event as its own page knows it (newest), else as the list had it
  const event = detail?.event ?? listed;
  // Cleaned after the page is in the browser, where the HTML can be parsed.
  const [html, setHtml] = useState("");
  const [copied, setCopied] = useState(false);
  useEffect(() => setHtml(sanitizeHtml(event.description)), [event.description]);

  const related = splitEvents(others).upcoming.slice(0, 3);
  const place = [event.venueAddress, event.location].filter(Boolean).join(", ");
  const phones = phoneNumbers(event.contactNumber);

  async function share() {
    const url = window.location.href;
    try {
      if (navigator.share) return await navigator.share({ title: event.title, url });
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* the visitor closed the share sheet, or copying is not allowed */
    }
  }

  return (
    <>
      {/* Hero */}
      <section className="relative flex min-h-[320px] flex-col items-center justify-center overflow-hidden px-6 py-14 text-center lg:min-h-[440px] lg:px-20">
        <div aria-hidden className="absolute inset-0">
          <Image src={eventImage(event)} alt="" fill priority className="object-cover" sizes="100vw" />
          <div className="absolute inset-0 bg-[rgba(62,24,21,0.78)]" />
        </div>
        <BackButton href="/events" label="Back to events" className="absolute left-4 top-4 z-10 lg:left-20 lg:top-6" />
        <div className="relative flex w-full flex-col items-center gap-5">
          <span className="rounded-full border border-[#d4af37] px-4 py-1.5 text-xs font-bold uppercase text-[#f6dc8c]">
            {EVENT_STATUS_LABEL[eventStatus(event)]}
          </span>
          <h1 translate={asWritten(event.title).translate} className={`${asWritten(event.title).className} max-w-[1000px] break-words font-serif text-3xl font-bold leading-[1.3] text-white sm:text-5xl lg:text-[56px]`}>
            {event.title}
          </h1>
        </div>
      </section>

      {/* Quick info bar */}
      <section className="grid gap-6 border-b border-[rgba(212,175,55,0.25)] bg-white px-6 py-6 sm:grid-cols-2 lg:grid-cols-4 lg:px-20">
        <InfoItem icon={Calendar} label="Date" value={eventDateRange(event)} />
        <InfoItem icon={MapPin} label="Location" value={event.location} />
        {event.organizerName && <InfoItem icon={ShieldCheck} label="Organizer" value={event.organizerName} />}
        <InfoItem icon={Tag} label="Event type" value={event.type} />
      </section>

      <AdSlot size="leaderboard" />

      <section className="px-6 py-12 lg:px-20 lg:py-16">
        <div className="mx-auto flex max-w-[1280px] flex-col gap-12 lg:flex-row lg:items-start">
          <div className="flex min-w-0 flex-1 flex-col gap-6">
            {event.status === "cancelled" && (
              <div className="rounded-2xl border border-[#f2c4bf] bg-[#fdf0ef] p-5 text-[15px] text-[#8b1d12]">
                <p className="font-bold">{"This event has been cancelled."}</p>
                {event.cancelReason && <p translate={asWritten(event.cancelReason).translate} className={asWritten(event.cancelReason).className}>{event.cancelReason}</p>}
              </div>
            )}
            {/* The whole poster, uncropped. */}
            {event.image && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={eventImage(event)} alt={event.title} className="h-auto w-full rounded-2xl border border-[rgba(212,175,55,0.25)]" />
            )}
            <div translate={asWritten(event.description).translate} className={`${asWritten(event.description).className} ${descriptionClass}`} dangerouslySetInnerHTML={{ __html: html }} />
            <EventExtras event={event} reviews={detail?.reviews ?? []} />
          </div>

          <div className="flex w-full shrink-0 flex-col gap-6 lg:sticky lg:top-32 lg:w-[400px]">
          {detail && <EventJoinCard key={`${detail.mine?.status ?? "none"}:${signedIn}`} slug={slug} detail={detail} signedIn={signedIn} onChange={reload} />}

          {/* Plan your visit */}
          <div className="w-full shrink-0 rounded-[20px] border border-[rgba(212,175,55,0.35)] bg-white p-6 shadow-[0px_12px_16px_rgba(139,0,0,0.08)] sm:p-8">
            <div className="flex flex-col gap-5">
              <h2 className="font-serif text-[28px] font-bold text-[#3e1815]">{"Plan your visit"}</h2>
              <div className="flex flex-col gap-1">
                <p className="text-[11px] font-bold uppercase text-[#8c8c8c]">{"Venue"}</p>
                {event.venueAddress && (
                  <p translate={asWritten(event.venueAddress).translate} className={`${asWritten(event.venueAddress).className} break-words text-[15px] text-[#3e1815]`}>{event.venueAddress}</p>
                )}
                <p className="text-[15px] text-[#595656]">{event.location}</p>
              </div>
              {phones.length > 0 && (
                <div className="flex flex-col gap-1">
                  <p className="text-[11px] font-bold uppercase text-[#8c8c8c]">{"Contact"}</p>
                  {phones.map((phone) => (
                    <a key={phone} href={telHref(phone)} className="w-fit text-[15px] font-bold text-primary hover:underline">
                      {phone}
                    </a>
                  ))}
                </div>
              )}
              <div className="flex flex-col gap-3">
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-lg bg-primary py-3.5 text-center text-[15px] font-bold text-white transition hover:bg-primary-dark"
                >
                  {"Get directions"}
                </a>
                <button type="button" onClick={share} className="flex items-center justify-center gap-2 rounded-lg border border-primary py-3 text-[15px] font-bold text-primary transition hover:bg-cream">
                  <Share2 className="h-4 w-4" aria-hidden />
                  <span key={String(copied)}>{copied ? "Link copied" : "Share this event"}</span>
                </button>
              </div>
              <p className="text-xs leading-[1.5] text-[#6b6b6b]">
                {"Questions about Shyam Jagat Foundation? Call us on "}
                <a href={telHref(contact.phone)} className="font-bold text-primary">{contact.phone}</a>
                {"."}
              </p>
            </div>
          </div>
          </div>
        </div>
      </section>

      <AdSlot size="rectangle" />

      {related.length > 0 && (
        <section className="bg-cream px-6 py-16 lg:px-20 lg:py-20">
          <div className="mx-auto flex max-w-[1280px] flex-col items-center gap-10">
            <h2 className="text-center font-serif text-3xl font-semibold text-[#3e1815] sm:text-4xl">{"More upcoming events"}</h2>
            <div className="grid w-full gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((item) => (
                <EventCard key={item.id} event={item} />
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
