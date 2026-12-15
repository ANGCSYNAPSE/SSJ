import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  title: "Baba Shyam - Story of Barbarik & Khatu Shyam Ji",
  description:
    "The story of Baba Shyam (Barbarik): his birth, three arrows, supreme sacrifice to Shri Krishna, the Khatu Shyam Ji temple and his festivals.",
  path: "/baba-shyam",
});

export default function BabaShyamLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
