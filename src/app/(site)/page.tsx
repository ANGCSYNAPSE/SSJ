import type { Metadata } from "next";
import HomeView from "@/components/home/HomeView";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = {
  ...pageMeta({
    title: "Shyam Jagat Foundation — सहयोग, सेवा और समर्पण",
    description:
      "Shyam Jagat Foundation brings devotees of Baba Shyam (Khatu Shyam Ji) together for seva, bhajan, aarti, temples, events and community work across India.",
    path: "/",
  }),
  // the home page shows the site's name on its own, without the "| Shyam Jagat Foundation" ending
  title: { absolute: "Shyam Jagat Foundation — सहयोग, सेवा और समर्पण" },
};

/** The page is drawn in the browser (HomeView); this file gives it its title, description and address for search engines. */
export default function HomePage() {
  return <HomeView />;
}
