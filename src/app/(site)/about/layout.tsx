import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  title: "About Us",
  description:
    "The story of Shyam Jagat Foundation: who we are, our mission of sahyog, seva and samarpan, and the work we do for devotees of Baba Shyam.",
  path: "/about",
});

export default function AboutLayout({ children }: { children: React.ReactNode }) {
  return children;
}
