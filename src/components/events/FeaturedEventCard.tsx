import Image from "next/image";
import Link from "next/link";
import { ArrowRight, CalendarDays, MapPin, ShieldCheck } from "lucide-react";
import { asWritten, eventDateRange, eventHref, eventImage, type SiteEvent } from "@/lib/events";
import { cn } from "@/lib/utils";

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** How long until the event starts, as days, hours and minutes. */
function countdown(startIso: string, now: number) {
  const left = Math.max(0, new Date(startIso).getTime() - now);
  return { days: Math.floor(left / DAY), hours: Math.floor((left % DAY) / HOUR), minutes: Math.floor((left % HOUR) / MINUTE) };
}

/**
 * An upcoming event, large: its picture on one side, and on the other its name, when and where, and how long is left until it
 * starts. `flip` puts the picture on the right, so a list of them alternates.
 */
export default function FeaturedEventCard({ event, now, flip = false }: { event: SiteEvent; now: number; flip?: boolean }) {
  const left = countdown(event.startDate, now);
  const title = asWritten(event.title);
  const soon = left.days === 0;
  return (
    <Link
      href={eventHref(event)}
      className="group grid overflow-hidden rounded-[28px] border border-[rgba(212,175,55,0.35)] bg-white shadow-[0_18px_44px_rgba(107,31,31,0.08)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_26px_54px_rgba(107,31,31,0.14)] lg:grid-cols-[1.15fr_1fr]"
    >
      <div className={cn("relative h-60 overflow-hidden sm:h-80 lg:h-full lg:min-h-[380px]", flip && "lg:order-2")}>
        <Image src={eventImage(event)} alt={event.title} fill className="object-cover transition-transform duration-700 group-hover:scale-[1.04]" sizes="(min-width: 1024px) 55vw, 100vw" />
        <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/45 via-black/0 to-black/0" />
        <span className="absolute left-5 top-5 max-w-[70%] truncate rounded-full bg-white/90 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-wide text-[#7b2d2d] backdrop-blur">{event.type}</span>
      </div>

      <div className="relative flex flex-col justify-center gap-5 p-6 sm:p-9">
        <span aria-hidden className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#e47105] via-[#ffd04f] to-[#e47105] lg:hidden" />
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#c2570c]">{soon ? "Starting soon" : "Coming up"}</p>
        <h3 translate={title.translate} className={`${title.className} line-clamp-3 break-words font-serif text-3xl font-bold leading-tight text-[#3e1815] sm:text-4xl`}>
          {event.title}
        </h3>

        {/* the countdown */}
        <div className="flex gap-2.5" aria-label={`Starts in ${left.days} days, ${left.hours} hours and ${left.minutes} minutes`}>
          {[
            [left.days, left.days === 1 ? "Day" : "Days"],
            [left.hours, left.hours === 1 ? "Hour" : "Hours"],
            [left.minutes, "Min"],
          ].map(([value, label]) => (
            <span key={label as string} className="flex min-w-[68px] flex-col items-center rounded-2xl bg-[#fff6e8] px-3 py-2.5">
              <span className="font-serif text-2xl font-bold leading-none text-[#6b1f1f] sm:text-3xl">{value}</span>
              <span className="mt-1 text-[10px] font-bold uppercase tracking-wider text-[#a08b76]">{label}</span>
            </span>
          ))}
        </div>

        <div className="flex flex-col gap-2.5 text-sm text-[#595656]">
          <p className="flex items-start gap-2.5">
            <CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-[#c2570c]" aria-hidden />
            {eventDateRange(event)}
          </p>
          <p className="flex items-start gap-2.5">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#c2570c]" aria-hidden />
            {event.location}
          </p>
          {event.organizerName && (
            <p className="flex items-start gap-2.5">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#c2570c]" aria-hidden />
              <span translate={asWritten(event.organizerName).translate} className={asWritten(event.organizerName).className}>
                {event.organizerName}
              </span>
            </p>
          )}
        </div>

        <span className="mt-1 inline-flex w-fit items-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-bold text-white transition-colors group-hover:bg-primary-dark">
          {"Know more"}
          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden />
        </span>
      </div>
    </Link>
  );
}
