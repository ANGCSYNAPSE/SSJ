import type { Metadata } from "next";

export const metadata: Metadata = { title: "Our Team" };

/** The live team directory. The older placeholder pages sit in (legacy), still behind their "Coming soon" haze. */
export default function TeamLayout({ children }: { children: React.ReactNode }) {
  return children;
}
