import AdSlot from "@/components/ui/AdSlot";
import ListingBrowser from "@/components/directory/ListingBrowser";
import LatestPosts from "@/components/blog/LatestPosts";
import ListingArt from "@/components/directory/ListingArt";
import { themeFor } from "@/lib/listingThemes";
import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  title: "Dharamshalas near Khatu Shyam Ji",
  description:
    "Find dharamshalas and pilgrim stays near Khatu Shyam Ji temple, with rooms, prices, amenities and distance from the mandir.",
  path: "/dharamshala",
});

export default function DharamshalaDirectoryPage() {
  const theme = themeFor({ id: "dharamshala-directory", kind: "dharamshala", tag: "", deity: null, name: "" });
  return (
    <>
      {/* Hero */}
      <section className="relative isolate overflow-hidden bg-maroon px-6 pb-24 pt-16 lg:px-20 lg:pt-20">
        <ListingArt theme={theme} seed={7} veil className="absolute inset-0 -z-10 h-full w-full" />
        <div className="mx-auto flex w-full max-w-[1280px] flex-col items-start gap-6">
          <p className="text-sm font-semibold tracking-[2px] text-[#d4af37]">
            COMFORTABLE PILGRIM ACCOMMODATIONS
          </p>
          <h1 className="max-w-[900px] font-serif text-4xl font-bold leading-[1.1] text-white sm:text-5xl lg:text-[52px]">
            Dharamshala Directory — Find Pilgrim Stays Across India
          </h1>
          <p className="max-w-[800px] text-base leading-7 text-white/85 sm:text-lg">
            Sustained by devotion, built for service. Discover community
            dharamshalas, ashrams, and guest houses near your favorite temples for a
            peaceful and dignified stay.
          </p>
        </div>
      </section>

      <ListingBrowser
        lift
        kinds={["dharamshala"]}
        words={{
          plural: "Dharamshalas",
          searchPlaceholder: "Search by name or place...",
          emptyTitle: "Pilgrim stays are coming",
          emptyText: "A dharamshala registered on Shyam Jagat Foundation appears here, with its rooms and amenities, once our team has approved the registration.",
          register: { href: "/signup?register=dharamshala", label: "Register Your Dharamshala" },
        }}
      />

      <AdSlot size="leaderboard" />

      <LatestPosts />
    </>
  );
}
