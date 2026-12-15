import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  title: "Bhajan Artists, Dancers & Musicians",
  description:
    "Find Shyam bhajan singers, devotional dancers and musicians for your jagran, bhajan sandhya or event, listed by Shyam Jagat Foundation.",
  path: "/artists",
});

export default function ArtistsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
