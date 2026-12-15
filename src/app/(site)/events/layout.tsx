import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  title: "Shyam Events & Celebrations",
  description:
    "Upcoming Shyam bhajan sandhya, jagran, Falgun mela, Ekadashi and festival events from Shyam Jagat Foundation. Join, volunteer or perform.",
  path: "/events",
});

export default function EventsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
