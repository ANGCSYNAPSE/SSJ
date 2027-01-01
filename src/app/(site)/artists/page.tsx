import Link from "next/link";
import AdSlot from "@/components/ui/AdSlot";
import ArtistDirectory from "@/components/artists/ArtistDirectory";
import LatestPosts from "@/components/blog/LatestPosts";

export default function ArtistsPage() {
  return (
    <>
      {/* the stage, the roles, coming events, the artists and their videos */}
      <ArtistDirectory />

      <AdSlot size="leaderboard" />

      <LatestPosts />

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
