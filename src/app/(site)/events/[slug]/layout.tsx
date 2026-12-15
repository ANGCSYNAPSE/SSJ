import type { Metadata } from "next";
import JsonLd from "@/components/seo/JsonLd";
import { PUBLIC_URL, absoluteMedia, breadcrumbSchema, clip, pageMeta } from "@/lib/seo";
import { publicEvents } from "@/lib/seoData";
import { getObservanceBySlug } from "@/lib/data/observances";

async function findEvent(slug: string) {
  return (await publicEvents()).find((e) => e.slug === slug || e.id === slug) ?? null;
}

/** The event is drawn in the browser; its title, description, share picture and schema.org data come from here. */
export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const event = await findEvent(params.slug);
  if (event) {
    const where = [event.location, event.city].filter(Boolean).join(", ");
    return pageMeta({
      title: event.title,
      description: clip(event.description ?? "") || `${event.title}${where ? ` at ${where}` : ""}, from Shyam Jagat Foundation.`,
      path: `/events/${event.slug || event.id}`,
      image: absoluteMedia(event.image),
    });
  }
  const observance = getObservanceBySlug(params.slug);
  if (observance) {
    return pageMeta({
      title: observance.title,
      description: clip(observance.about.join(" ")) || `${observance.title} at ${observance.location}.`,
      path: `/events/${observance.slug}`,
      image: absoluteMedia(observance.heroImage ?? observance.image),
    });
  }
  return { title: "Event", robots: { index: false, follow: true } };
}

export default async function EventLayout({ children, params }: { children: React.ReactNode; params: { slug: string } }) {
  const event = await findEvent(params.slug);
  const observance = event ? null : getObservanceBySlug(params.slug);
  const title = event?.title ?? observance?.title;
  const path = `/events/${event ? event.slug || event.id : params.slug}`;
  const place = event ? [event.venueAddress ?? event.location, event.city, event.state].filter(Boolean).join(", ") : "";
  return (
    <>
      {event && (
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "Event",
            name: event.title,
            description: clip(event.description ?? "", 500) || undefined,
            startDate: event.startDate,
            endDate: event.endDate ?? undefined,
            eventStatus: event.status === "cancelled" ? "https://schema.org/EventCancelled" : "https://schema.org/EventScheduled",
            eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
            image: absoluteMedia(event.image) ?? undefined,
            location: { "@type": "Place", name: event.location || place, address: { "@type": "PostalAddress", streetAddress: place || undefined, addressRegion: event.state ?? undefined, addressCountry: "IN" } },
            organizer: event.organizerName ? { "@type": "Organization", name: event.organizerName } : { "@id": `${PUBLIC_URL}/#organization` },
            url: `${PUBLIC_URL}${path}`,
          }}
        />
      )}
      {title && <JsonLd data={breadcrumbSchema([{ name: "Events", path: "/events" }, { name: title, path }])} />}
      {children}
    </>
  );
}
