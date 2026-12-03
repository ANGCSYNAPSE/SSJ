"use client";

import { Star } from "lucide-react";
import type { PublishedReview } from "@/lib/api";
import { asWritten, eventDate, mediaUrl, type SiteEvent } from "@/lib/events";

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-[rgba(212,175,55,0.25)] bg-[#fffdf8] p-6">
      <h2 className="font-serif text-2xl font-bold text-maroon">{title}</h2>
      {children}
    </div>
  );
}

/** What else the team wrote about the event (instructions, who may join, details), its pictures, and published reviews. */
export default function EventExtras({ event, reviews }: { event: SiteEvent; reviews: PublishedReview[] }) {
  const fields = (event.customFields ?? []).filter((f) => f.label && f.value);
  const gallery = event.gallery ?? [];
  const average = reviews.length ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length : 0;

  return (
    <>
      {event.instructions && (
        <Block title="Instructions">
          <p translate={asWritten(event.instructions).translate} className={`${asWritten(event.instructions).className} whitespace-pre-line text-[15px] leading-[1.7] text-[#595656]`}>
            {event.instructions}
          </p>
        </Block>
      )}

      {event.eligibility && (
        <Block title="Who can join">
          <p className={`${asWritten(event.eligibility).className} whitespace-pre-line text-[15px] leading-[1.7] text-[#595656]`} translate={asWritten(event.eligibility).translate}>
            {event.eligibility}
          </p>
        </Block>
      )}

      {fields.length > 0 && (
        <Block title="Details">
          <dl className="grid gap-3 sm:grid-cols-2">
            {fields.map((field) => (
              <div key={field.label} className="flex flex-col gap-0.5">
                <dt className="text-[11px] font-bold uppercase text-[#8c8c8c]">{field.label}</dt>
                <dd translate={asWritten(field.value).translate} className={`${asWritten(field.value).className} text-[15px] text-[#3e1815]`}>
                  {field.value}
                </dd>
              </div>
            ))}
          </dl>
        </Block>
      )}

      {gallery.length > 0 && (
        <Block title="Gallery">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {gallery.map((src) => (
              <a key={src} href={mediaUrl(src)} target="_blank" rel="noreferrer" className="block overflow-hidden rounded-xl">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={mediaUrl(src)} alt="" loading="lazy" className="aspect-square w-full object-cover transition hover:scale-105" />
              </a>
            ))}
          </div>
        </Block>
      )}

      {reviews.length > 0 && (
        <Block title="Reviews">
          <p className="flex items-center gap-2 text-[14px] text-[#595656]">
            <span className="flex text-primary">
              {[1, 2, 3, 4, 5].map((n) => (
                <Star key={n} className="h-4 w-4" fill={n <= Math.round(average) ? "currentColor" : "none"} aria-hidden />
              ))}
            </span>
            {`${average.toFixed(1)} from ${reviews.length} ${reviews.length === 1 ? "review" : "reviews"}`}
          </p>
          <ul className="flex flex-col gap-4">
            {reviews.map((review) => (
              <li key={review.id} className="flex flex-col gap-1 border-t border-[rgba(212,175,55,0.2)] pt-4">
                <p className="flex items-center gap-2 text-[14px] font-bold text-[#3e1815]">
                  <span translate="no" className="notranslate">{review.name}</span>
                  <span className="flex text-primary">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Star key={n} className="h-3.5 w-3.5" fill={n <= review.rating ? "currentColor" : "none"} aria-hidden />
                    ))}
                  </span>
                  <span className="text-xs font-normal text-[#8c8c8c]">{eventDate(review.createdAt)}</span>
                </p>
                {review.body && (
                  <p translate={asWritten(review.body).translate} className={`${asWritten(review.body).className} text-[15px] text-[#595656]`}>
                    {review.body}
                  </p>
                )}
              </li>
            ))}
          </ul>
        </Block>
      )}
    </>
  );
}
