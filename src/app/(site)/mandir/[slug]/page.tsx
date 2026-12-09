import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarHeart, Clock, ExternalLink, Landmark, MapPin, Navigation, Sparkles, Train } from "lucide-react";
import MandirCard, { MandirArt } from "@/components/mandir/MandirCard";
import { MANDIRS, mandirBySlug, mapsUrl } from "@/lib/mandirs";

export function generateStaticParams() {
  return MANDIRS.map((m) => ({ slug: m.slug }));
}

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const m = mandirBySlug(params.slug);
  return m ? { title: m.name, description: m.tagline } : { title: "Mandir" };
}

function Section({ icon: Icon, title, children }: { icon: typeof Clock; title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-2xl border border-[rgba(212,175,55,0.3)] bg-white p-6 shadow-[0_6px_18px_rgba(62,24,21,0.05)]">
      <h2 className="flex items-center gap-2.5 font-serif text-xl font-bold text-maroon">
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#fff1dc] text-[#c2570c]">
          <Icon className="h-[18px] w-[18px]" aria-hidden />
        </span>
        {title}
      </h2>
      {children}
    </section>
  );
}

const Points = ({ items }: { items: string[] }) => (
  <ul className="flex flex-col gap-2">
    {items.map((t) => (
      <li key={t} className="flex gap-2.5 text-[15px] leading-relaxed text-[#444]">
        <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#d48a12]" aria-hidden />
        {t}
      </li>
    ))}
  </ul>
);

/** One mandir: its picture and name, the story, what to see, festivals, darshan and aarti, how to reach, and the map. */
export default function MandirDetailPage({ params }: { params: { slug: string } }) {
  const m = mandirBySlug(params.slug);
  if (!m) notFound();
  const others = MANDIRS.filter((x) => x.slug !== m.slug).slice(0, 3);

  return (
    <>
      {/* the top: the mandir's picture with its name over it */}
      <section className="relative -mt-[112px] overflow-hidden pt-[112px]">
        <MandirArt mandir={m} sizes="large" fill />
        <div className="absolute inset-0 bg-gradient-to-b from-black/30 via-black/45 to-black/75" />
        <div className="relative mx-auto flex min-h-[420px] max-w-[1200px] flex-col justify-end gap-3 px-6 pb-12 pt-16 lg:px-10">
          <Link href="/mandir" className="flex w-fit items-center gap-1.5 rounded-full bg-white/15 px-3.5 py-1.5 text-sm font-semibold text-white backdrop-blur-sm transition hover:bg-white/25">
            <ArrowLeft className="h-4 w-4" aria-hidden /> {"All mandirs"}
          </Link>
          <p className="text-sm font-bold uppercase tracking-[0.2em] text-[#ffd98a]">{`${m.district} · ${m.state}`}</p>
          <h1 className="font-serif text-4xl font-bold text-white drop-shadow sm:text-6xl">{m.name}</h1>
          <p className="text-xl font-semibold text-[#ffe9b0]">{m.hindi}</p>
          <p className="max-w-[720px] text-base text-white/90">{m.tagline}</p>
        </div>
      </section>

      <section className="bg-cream px-6 py-12 lg:px-10 lg:py-16">
        <div className="mx-auto grid max-w-[1200px] gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div className="flex min-w-0 flex-col gap-6">
            <Section icon={Landmark} title="About the mandir">
              <p className="text-[15px] leading-relaxed text-[#444]">{m.about}</p>
              <p className="text-sm text-[#6b4a4a]">
                <span className="font-bold text-[#3e1815]">{"Deity: "}</span>
                {m.deity}
              </p>
            </Section>
            <Section icon={Sparkles} title="History and legend">
              <Points items={m.history} />
            </Section>
            <Section icon={MapPin} title="What to see">
              <Points items={m.highlights} />
            </Section>
            <Section icon={CalendarHeart} title="Festivals">
              <div className="flex flex-wrap gap-2">
                {m.festivals.map((f) => (
                  <span key={f} className="rounded-full bg-[#fff1dc] px-3.5 py-1.5 text-sm font-semibold text-[#8a4a12]">
                    {f}
                  </span>
                ))}
              </div>
            </Section>
          </div>

          <aside className="flex flex-col gap-6 lg:sticky lg:top-28 lg:self-start">
            <Section icon={Clock} title="Darshan and aarti">
              {m.timings.length > 0 && (
                <dl className="flex flex-col divide-y divide-[#f1e4cf]">
                  {m.timings.map((t) => (
                    <div key={t.label} className="flex flex-col gap-0.5 py-2.5 first:pt-0">
                      <dt className="text-xs font-bold uppercase tracking-wide text-[#9a7a52]">{t.label}</dt>
                      <dd className="text-sm font-semibold text-[#3e1815]">{t.value}</dd>
                    </div>
                  ))}
                </dl>
              )}
              <p className="rounded-lg bg-[#fff7e6] px-3 py-2 text-xs leading-relaxed text-[#8a5a00]">{m.timingsNote}</p>
            </Section>

            <Section icon={Navigation} title="Location">
              {m.address && <p className="text-sm leading-relaxed text-[#444]">{m.address}</p>}
              <a
                href={mapsUrl(m)}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-[#6b1f1f] to-[#c2570c] px-4 py-3 text-sm font-bold text-white shadow-[0_8px_20px_rgba(107,31,31,0.22)] transition hover:opacity-95"
              >
                <MapPin className="h-4 w-4" aria-hidden /> {"Open in Google Maps"}
              </a>
              {m.website && (
                <a href={m.website} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-2 rounded-lg border border-primary px-4 py-2.5 text-sm font-bold text-primary transition hover:bg-primary hover:text-white">
                  <ExternalLink className="h-4 w-4" aria-hidden /> {"Official website"}
                </a>
              )}
            </Section>

            <Section icon={Train} title="How to reach">
              <Points items={m.reach} />
            </Section>
          </aside>
        </div>
      </section>

      {/* more mandirs */}
      <section className="bg-white px-6 py-14 lg:px-10">
        <div className="mx-auto flex max-w-[1200px] flex-col gap-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h2 className="font-serif text-3xl font-bold text-maroon">{"More Baba Shyam mandirs"}</h2>
            <Link href="/mandir" className="text-sm font-bold text-primary hover:underline">
              {"See all mandirs →"}
            </Link>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {others.map((o) => (
              <MandirCard key={o.slug} mandir={o} />
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
