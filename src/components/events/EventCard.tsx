import Image from "next/image";
import Link from "next/link";
import { Clock, MapPin, ShieldCheck } from "lucide-react";
import {
  EVENT_STATUS_LABEL,
  asWritten,
  eventDateRange,
  eventDay,
  eventHref,
  eventImage,
  eventMonth,
  eventStatus,
  type SiteEvent,
} from "@/lib/events";

/** One event from the admin panel, as a card. */
export default function EventCard({ event }: { event: SiteEvent }) {
  return (
    <Link
      href={eventHref(event)}
      className="flex min-w-0 flex-col justify-between overflow-hidden rounded-[20px] border border-[rgba(212,175,55,0.25)] bg-cream-light shadow-[0px_12px_32px_rgba(139,0,0,0.05)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_18px_34px_rgba(107,31,31,0.12)]"
    >
      <div>
        <div className="relative h-44 w-full sm:h-[220px]">
          <Image
            src={eventImage(event)}
            alt={event.title}
            fill
            className="object-cover"
            sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
          />
          <div className="absolute left-4 top-4 flex min-w-16 flex-col items-center justify-center rounded-xl border border-[#d4af37] bg-white px-3 py-2.5">
            <p className="text-lg font-bold leading-none text-primary">{eventDay(event.startDate)}</p>
            <p className="mt-1 text-[10px] font-semibold uppercase text-[#595656]">{eventMonth(event.startDate)}</p>
          </div>
          <span className="absolute right-4 top-4 max-w-[55%] truncate rounded-full bg-[#7b2d2d] px-3 py-1.5 text-[11px] font-bold uppercase text-white">
            {event.type}
          </span>
        </div>
        <div className="flex flex-col gap-3 p-4 sm:gap-4 sm:p-6">
          <h3 translate={asWritten(event.title).translate} className={`${asWritten(event.title).className} line-clamp-2 break-words font-serif text-2xl font-bold leading-[1.25] text-[#3e1815]`}>{event.title}</h3>
          <div className="flex flex-col gap-2.5">
            {event.organizerName && (
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#595656]" aria-hidden />
                <p translate={asWritten(event.organizerName).translate} className={`${asWritten(event.organizerName).className} truncate text-[13px] text-[#595656]`}>{event.organizerName}</p>
              </div>
            )}
            <div className="flex items-center gap-2">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-[#595656]" aria-hidden />
              <p className="truncate text-[13px] text-[#595656]">{event.location}</p>
            </div>
            <div className="flex items-start gap-2">
              <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#595656]" aria-hidden />
              <p className="text-[13px] text-[#595656]">{eventDateRange(event)}</p>
            </div>
          </div>
        </div>
      </div>
      <div className="flex items-center justify-between gap-3 border-t border-[#e5e7eb] p-4 sm:p-5">
        <p className="text-sm font-semibold text-primary">{EVENT_STATUS_LABEL[eventStatus(event)]}</p>
        <span className="rounded-md bg-primary px-4 py-2 text-[13px] font-bold text-white">{"Know more"}</span>
      </div>
    </Link>
  );
}
