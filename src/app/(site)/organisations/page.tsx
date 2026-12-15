import { siteImage } from "@/lib/siteImage";
import Image from "next/image";
import Link from "next/link";
import AdSlot from "@/components/ui/AdSlot";
import ListingBrowser from "@/components/directory/ListingBrowser";
import LatestPosts from "@/components/blog/LatestPosts";
import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  title: "Shyam Mandals & Seva Organisations",
  description:
    "Find Shyam mandals and seva organisations near you: bhajan mandals, kirtan groups and trusts listed by Shyam Jagat Foundation.",
  path: "/organisations",
});

export default function OrganisationDirectoryPage() {
  return (
    <>
      {/* Hero */}
      <section className="relative flex h-[500px] items-center overflow-hidden bg-maroon px-6 lg:px-20">
        <div aria-hidden className="absolute inset-0">
          <Image
            src={siteImage("/images/organisation-directory/hero-background.png")}
            alt=""
            fill
            priority
            className="object-cover"
            sizes="100vw"
          />
          <div className="absolute inset-0 bg-[rgba(61,16,16,0.65)]" />
        </div>
        <div className="relative mx-auto flex w-full max-w-[1280px] flex-col items-start gap-6">
          <div className="flex flex-col items-start gap-3">
            <h1 className="font-serif text-4xl font-bold leading-[1.15] text-[#f2c75c] sm:text-5xl lg:text-[56px]">
              Organisations &amp; Mandals
            </h1>
            <p className="font-serif text-2xl font-semibold text-white sm:text-[32px]">
              Unite in Devotion &amp; Seva
            </p>
          </div>
          <p className="max-w-[800px] text-base leading-[1.6] text-cream">
            Connect with verified bhajan mandals, charity trusts, and community groups
            across India. Together, under the grace of Baba Shyam, we amplify our
            collective impact.
          </p>
          <Link
            href="/signup?register=mandal"
            className="rounded-full border-2 border-white px-8 py-3.5 text-[15px] font-semibold text-white transition hover:bg-white hover:text-maroon"
          >
            Register Group
          </Link>
        </div>
      </section>

      <ListingBrowser
        kinds={["mandal"]}
        words={{
          plural: "Groups",
          searchPlaceholder: "Search organisations by name or city...",
          emptyTitle: "Bring your mandal here first",
          emptyText: "A mandal or samiti registered on Shyam Jagat Foundation appears here, with its seva and events, once our team has approved the registration.",
          register: { href: "/signup?register=mandal", label: "Register Group" },
        }}
      />

      <AdSlot size="leaderboard" />

      <LatestPosts />

      {/* CTA */}
      <AdSlot />

      <section className="flex flex-col items-center gap-6 bg-maroon px-6 py-20 text-center lg:px-20">
        <p className="text-sm font-semibold uppercase text-[#f2c75c]">
          Join Our Spiritual Ecosystem
        </p>
        <h2 className="font-serif text-[32px] font-bold text-white sm:text-[40px]">
          Register Your Mandal or Samiti Today
        </h2>
        <p className="max-w-[800px] text-base leading-[1.6] text-white/80">
          Get verified, showcase your devotional services, coordinate yatras and invite
          devotees to join you.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-4 pt-3">
          <Link
            href="/signup?register=mandal"
            className="rounded-lg bg-primary px-8 py-3.5 text-[15px] font-semibold text-white transition hover:bg-primary-dark"
          >
            Register Group Now
          </Link>
          <Link
            href="/about"
            className="rounded-lg border-[1.5px] border-[#f2c75c] px-8 py-3.5 text-[15px] font-semibold text-[#f2c75c] transition hover:bg-[#f2c75c] hover:text-maroon"
          >
            Learn Benefits
          </Link>
        </div>
      </section>

    </>
  );
}
