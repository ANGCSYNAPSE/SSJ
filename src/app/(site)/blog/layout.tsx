import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  title: "Blog - Shyam Bhakti Stories & News",
  description:
    "Stories of Shyam bhakti, festival guides, seva updates and news from Shyam Jagat Foundation.",
  path: "/blog",
});

export default function BlogLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
