import Image from "next/image";
import Link from "next/link";
import AdSlot from "@/components/ui/AdSlot";
import ListingBrowser from "@/components/directory/ListingBrowser";

export default function ArtistsPage() {
  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden px-6 pb-24 pt-16 lg:px-20">
        <div aria-hidden className="absolute inset-0">
          <Image
            src="/images/artists/hero.png"
            alt=""
            fill
            className="object-cover"
            sizes="100vw"
            priority
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[rgba(107,31,31,0.8)] via-[rgba(107,31,31,0.25)] via-[55%] to-[rgba(107,31,31,0.85)]" />
        </div>

        <div className="relative mx-auto flex max-w-[1280px] flex-col items-center gap-4 text-center">
          <p className="text-sm font-semibold uppercase text-[#d4af37]">
            || जय श्री श्याम ||
          </p>
          <h1 className="font-serif text-4xl font-bold text-white sm:text-5xl lg:text-[56px]">
            Our Artists Directory
          </h1>
          <p className="max-w-[800px] text-base leading-relaxed text-cream-light sm:text-lg">
            Discover talented devotional artists, musicians and dancers who bring the
            spirit of Baba Shyam to life through their art.
          </p>
        </div>
      </section>

      <ListingBrowser
        lift
        kinds={["artist", "dancer", "musician"]}
        words={{
          plural: "Artists",
          searchPlaceholder: "Search by name, art or city...",
          emptyTitle: "Our first artists are on their way",
          emptyText: "Every artist, dancer and musician who registers on Shyam Jagat Foundation appears here once our team has approved the registration.",
          register: { href: "/signup?register=artist", label: "Register as Artist" },
        }}
      />

      <AdSlot size="leaderboard" />

      <AdSlot size="banner" />

      {/* Become an Artist CTA */}
      <section className="flex flex-col items-center gap-8 border-y border-[rgba(212,175,55,0.25)] bg-cream px-6 py-16 lg:px-20 lg:py-20">
        <div className="flex max-w-[800px] flex-col items-center gap-4 text-center">
          <p className="text-sm font-semibold uppercase text-primary">
            Join our spiritual ecosystem
          </p>
          <h2 className="font-serif text-3xl font-bold text-[#3e1815] sm:text-4xl">
            Are You an Artist?
          </h2>
          <p className="text-base leading-relaxed text-[#444]">
            Join our growing community of devotional artists. Register today and
            showcase your talent at spiritual events, kirtans, and yatras across
            India.
          </p>
        </div>
        <div className="flex flex-col items-center gap-4 sm:flex-row">
          <Link
            href="/signup?register=artist"
            className="rounded-lg bg-primary px-7 py-3.5 text-base font-semibold text-white transition hover:bg-primary-dark"
          >
            Register as Artist
          </Link>
          <Link
            href="/about"
            className="rounded-lg border-[1.5px] border-maroon px-7 py-3.5 text-base font-semibold text-maroon transition hover:bg-maroon hover:text-white"
          >
            Learn More
          </Link>
        </div>
      </section>
    </>
  );
}
