import type { Metadata } from "next";
import AdSlot from "@/components/ui/AdSlot";
import DevotionHero from "@/components/darshan/DevotionHero";
import DarshanPair from "@/components/darshan/DarshanPair";
import { DARSHAN_ITEM } from "@/lib/data/devotion";
import { SEASONS, TEMPLE } from "@/lib/data/darshan";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  title: "Shyam Baba Darshan - Aarti timings and aarti darshan",
  description:
    "The daily aarti timings of Shri Shyam Mandir, Khatushyamji, for winter and summer, and the aarti darshan.",
  path: "/aarti/darshan",
});

export default function DarshanPage() {
  return (
    <>
      <DevotionHero
        title={DARSHAN_ITEM.title}
        hindi={DARSHAN_ITEM.hindi}
        intro="The daily aarti timings of Shri Shyam Mandir, with the winter and summer times side by side, and the aarti darshan."
        crumbs={[{ href: "/aarti", label: "All Aarti" }, { label: DARSHAN_ITEM.title }]}
      />

      <section className="bg-maroon px-6 pb-16 text-white lg:px-[108px] lg:pb-24">
        <div className="mx-auto flex max-w-[1440px] flex-col gap-6 lg:gap-8">
          <DarshanPair />
      <AdSlot />
          <div className="rounded-xl border border-white/20 bg-white/5 p-5 text-sm leading-relaxed text-white/85">
            <p className="font-semibold text-white">{"Winter and summer timings"}</p>
            <ul className="mt-2 list-disc space-y-1 pl-5">
              <li>
                {SEASONS.winter.label} ({SEASONS.winter.months}): {"the aartis are later in the morning and earlier in the evening."}
              </li>
              <li>
                {SEASONS.summer.label} ({SEASONS.summer.months}): {"the morning aartis are earlier and the evening aartis later."}
              </li>
              <li>{"The Bhog Aarti is at 12:30 PM in both seasons."}</li>
              <li>
                {"The temple announces the change of season. For the exact date, see "}
                <a href={TEMPLE.website} target="_blank" rel="noopener noreferrer" className="font-semibold text-[#ffd04f] hover:underline">
                  {"shrishyammandir.com"}
                </a>
                {"."}
              </li>
            </ul>
          </div>
        </div>
      </section>

      <AdSlot size="leaderboard" />
    </>
  );
}
