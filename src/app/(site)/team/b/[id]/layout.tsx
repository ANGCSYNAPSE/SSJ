import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
export function generateMetadata({ params }: { params: { id: string } }): Metadata {
  return pageMeta({
    title: "Our Team",
    description: "The Shyam Jagat Foundation team in this area: the members who lead our seva, and how to reach them.",
    path: `/team/b/${params.id}`,
  });
}

export default function TeamPlaceLayout({ children }: { children: React.ReactNode }) {
  return children;
}
