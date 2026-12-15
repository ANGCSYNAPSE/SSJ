import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  title: "Our Team",
  description:
    "Meet the Shyam Jagat Foundation team across India: national, state and district members who lead our seva.",
  path: "/team",
});

/** The live team directory. The older placeholder pages sit in (legacy), still behind their "Coming soon" haze. */
export default function TeamLayout({ children }: { children: React.ReactNode }) {
  return children;
}
